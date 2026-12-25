import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater, type BundleInfo } from '@capgo/capacitor-updater';

export const OTA_REPO_OWNER = 'schlayer1';
export const OTA_REPO_NAME = 'glueckshof';
export const OTA_MANIFEST_URL = `https://raw.githubusercontent.com/${OTA_REPO_OWNER}/${OTA_REPO_NAME}/ota/version.json`;

export interface OtaManifest {
  version: string;
  url: string;
  notes?: string;
  publishedAt?: string;
}

export type OtaPhase = 'idle' | 'checking' | 'downloading' | 'ready' | 'up_to_date' | 'offline' | 'error' | 'web';

export interface OtaStatus {
  phase: OtaPhase;
  currentVersion: string;
  availableVersion: string | null;
  notes: string | null;
  readyBundleId: string | null;
  error?: string | null;
}

type OtaListener = (status: OtaStatus) => void;

export function getBuiltinAppVersion(): string {
  try {
    return typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '0.1.0';
  } catch {
    return '0.1.0';
  }
}

export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

const listeners = new Set<OtaListener>();

let status: OtaStatus = {
  phase: 'idle',
  currentVersion: getBuiltinAppVersion(),
  availableVersion: null,
  notes: null,
  readyBundleId: null,
  error: null,
};

let initialized = false;
let checkInFlight: Promise<OtaStatus> | null = null;

function setStatus(patch: Partial<OtaStatus>): OtaStatus {
  status = { ...status, ...patch };
  for (const cb of listeners) {
    try {
      cb(status);
    } catch {
      // ignore listener errors
    }
  }
  return status;
}

export function getOtaStatus(): OtaStatus {
  return status;
}

export function subscribeOtaStatus(cb: OtaListener): () => void {
  listeners.add(cb);
  cb(status);
  return () => listeners.delete(cb);
}

function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function initOtaUpdater(): Promise<void> {
  if (initialized) return;
  initialized = true;

  if (!isNativeApp()) {
    setStatus({ phase: 'web', currentVersion: getBuiltinAppVersion() });
    return;
  }

  // Must always be called quickly so CapacitorUpdater does not roll back a newly applied OTA bundle
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // ignore outside native
  }

  try {
    const cur = await CapacitorUpdater.current();
    const activeVer =
      cur?.bundle?.id && cur.bundle.id !== 'builtin' && cur.bundle.version
        ? cur.bundle.version
        : getBuiltinAppVersion();
    setStatus({ currentVersion: activeVer });
  } catch {
    setStatus({ currentVersion: getBuiltinAppVersion() });
  }

  // Quiet background check — offline devices ignore errors seamlessly
  void checkForOtaUpdate();
}

export async function fetchOtaManifest(): Promise<OtaManifest | null> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl && typeof window !== 'undefined'
    ? window.setTimeout(() => ctrl.abort(), 6500)
    : null;
  try {
    const res = await fetch(`${OTA_MANIFEST_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: ctrl?.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<OtaManifest>;
    if (typeof data?.version !== 'string' || typeof data?.url !== 'string') return null;
    return {
      version: data.version.replace(/^v/i, ''),
      url: data.url,
      notes: typeof data.notes === 'string' ? data.notes : undefined,
      publishedAt: typeof data.publishedAt === 'string' ? data.publishedAt : undefined,
    };
  } catch {
    return null;
  } finally {
    if (timer !== null && typeof window !== 'undefined') {
      window.clearTimeout(timer);
    }
  }
}

export async function checkForOtaUpdate(): Promise<OtaStatus> {
  if (checkInFlight) return checkInFlight;

  checkInFlight = (async () => {
    const native = isNativeApp();
    setStatus({ phase: 'checking', error: null });
    const manifest = await fetchOtaManifest();
    if (!manifest) {
      return setStatus({ phase: native ? 'offline' : 'web' });
    }

    if (compareSemver(manifest.version, status.currentVersion) <= 0) {
      return setStatus({
        phase: 'up_to_date',
        availableVersion: null,
        notes: null,
      });
    }

    if (!native) {
      // In web preview we can report availability without native downloading
      return setStatus({
        phase: 'up_to_date',
        availableVersion: manifest.version,
        notes: manifest.notes ?? null,
      });
    }

    try {
      setStatus({
        phase: 'downloading',
        availableVersion: manifest.version,
        notes: manifest.notes ?? null,
      });

      const listRes = await CapacitorUpdater.list();
      const existing = listRes.bundles.find(
        (b: BundleInfo) => b.version === manifest.version && b.status === 'success',
      );
      const bundle =
        existing ??
        (await CapacitorUpdater.download({
          url: manifest.url,
          version: manifest.version,
        }));

      await CapacitorUpdater.next({ id: bundle.id });
      return setStatus({
        phase: 'ready',
        availableVersion: manifest.version,
        notes: manifest.notes ?? null,
        readyBundleId: bundle.id,
        error: null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return setStatus({ phase: 'error', error: msg });
    }
  })().finally(() => {
    checkInFlight = null;
  });

  return checkInFlight;
}

export async function applyReadyOtaUpdateNow(): Promise<boolean> {
  if (!isNativeApp() || !status.readyBundleId) return false;
  try {
    await CapacitorUpdater.set({ id: status.readyBundleId });
    return true;
  } catch {
    return false;
  }
}
