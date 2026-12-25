import { getIconUrl } from '../art/cozyAssetLoader';
import { audioManager } from '../core/audioManager';
import type { GameState } from '../core/gameState';
import {
  applyReadyOtaUpdateNow,
  checkForOtaUpdate,
  getOtaStatus,
} from '../core/otaUpdater';
import {
  deleteSaveSlot,
  exportBackupToNativeDevice,
  exportSlotJson,
  getActiveSaveSlot,
  importSlotJson,
  isNativeAndroidApp,
  listSaveSlots,
  loadSlotSync,
  saveGameNow,
  type SaveSlotId,
} from '../core/saveStorage';

export interface SaveLoadCallbacks {
  mode: 'title' | 'ingame';
  currentState?: GameState;
  onStartOrLoad: (slot: SaveSlotId, state: GameState | null) => void;
  onSaved?: (slot: SaveSlotId) => void;
  onClose?: () => void;
}

function formatSavedTime(ts: number): string {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}.${mm}. ${hh}:${min}`;
  } catch {
    return '';
  }
}

export class SaveLoadOverlay {
  private root: HTMLElement;
  private el: HTMLElement | null = null;
  private confirmDeleteSlot: SaveSlotId | null = null;
  private confirmOverwriteSlot: SaveSlotId | null = null;
  private statusNote = '';

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.el !== null;
  }

  public close(): void {
    this.el?.remove();
    this.el = null;
    this.confirmDeleteSlot = null;
    this.confirmOverwriteSlot = null;
  }

  public show(cbs: SaveLoadCallbacks): void {
    this.close();
    this.statusNote = '';
    this.render(cbs);
  }

  private render(cbs: SaveLoadCallbacks): void {
    this.el?.remove();
    const activeSlot = getActiveSaveSlot();
    const slots = listSaveSlots();
    const ota = getOtaStatus();
    const nativeBadge = isNativeAndroidApp()
      ? `📱 App-Speicher auf diesem Tablet aktiv · v${ota.currentVersion}`
      : `💾 Browser-/Offline-Speicher + Datei-Backup · v${ota.currentVersion}`;
    const otaBtnHtml =
      ota.phase === 'ready' && ota.availableVersion
        ? `<button class="wood-btn green" data-apply-ota style="padding:7px 12px; font-size:13px;">✨ Update v${ota.availableVersion} starten</button>`
        : `<button class="wood-btn" data-check-ota style="padding:7px 12px; font-size:13px;">${
            ota.phase === 'checking' || ota.phase === 'downloading' ? '⏳ Prüfe Updates...' : '🔄 Updates prüfen'
          }</button>`;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.style.zIndex = '48';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const slotCards = slots
      .map((s) => {
        const isActive = s.slot === activeSlot;
        const delConfirm = this.confirmDeleteSlot === s.slot;
        const overConfirm = this.confirmOverwriteSlot === s.slot;

        const infoHtml = s.empty
          ? `<div style="font-size:14px; color:#6b523b; margin-top:4px;">Noch leer – bereit für einen neuen Hof!</div>`
          : `
            <div style="font-size:14px; font-weight:800; color:#4f3524; margin-top:3px;">
              ${s.seasonEmoji} ${s.seasonName}, Tag ${s.dayInSeason}/7 (Gesamt-Tag ${s.dayNumber}) · Kap. ${s.chapter}
            </div>
            <div style="font-size:13px; color:#6b523b; display:flex; gap:10px; flex-wrap:wrap; margin-top:2px;">
              <span>🪙 ${s.gold} Gold</span>
              <span>📍 ${s.locationName}</span>
              ${s.savedAt ? `<span>🕒 ${formatSavedTime(s.savedAt)}</span>` : ''}
            </div>
          `;

        const actionButtons =
          cbs.mode === 'ingame'
            ? `
              <button class="wood-btn green" data-save-slot="${s.slot}" style="padding:7px 12px; font-size:14px; min-width:118px;">
                ${overConfirm ? '⚠️ Überschreiben?' : '💾 Hier speichern'}
              </button>
              ${
                !s.empty
                  ? `<button class="wood-btn" data-load-slot="${s.slot}" style="padding:7px 12px; font-size:14px;">▶️ Laden</button>`
                  : ''
              }
              ${
                !s.empty
                  ? `<button class="wood-btn" data-del-slot="${s.slot}" style="padding:7px 10px; font-size:14px; ${
                      delConfirm ? 'background:#e55e69; color:#fff;' : ''
                    }">${delConfirm ? 'Wirklich löschen?' : '🗑️'}</button>`
                  : ''
              }
            `
            : `
              <button class="wood-btn green" data-play-slot="${s.slot}" style="padding:8px 14px; font-size:15px;">
                ${s.empty ? '🌱 Neu starten' : '▶️ Weiterspielen'}
              </button>
              ${
                !s.empty
                  ? `<button class="wood-btn" data-del-slot="${s.slot}" style="padding:8px 11px; font-size:14px; ${
                      delConfirm ? 'background:#e55e69; color:#fff;' : ''
                    }">${delConfirm ? 'Wirklich löschen?' : '🗑️'}</button>`
                  : ''
              }
            `;

        return `
          <div style="
            background:${isActive ? '#fff8df' : '#fffdf6'};
            border:3px solid ${isActive ? '#5a9436' : 'var(--outline)'};
            border-radius:14px;
            padding:10px 14px;
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:12px;
            flex-wrap:wrap;
          ">
            <div style="min-width:210px; flex:1;">
              <div style="display:flex; align-items:center; gap:8px; font-size:17px; font-weight:900;">
                <span>🏡 Spielstand ${s.slot}</span>
                ${
                  isActive
                    ? `<span style="background:#74b84b; color:#fff; font-size:11px; padding:2px 8px; border-radius:99px;">Aktiv</span>`
                    : ''
                }
              </div>
              ${infoHtml}
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              ${actionButtons}
            </div>
          </div>
        `;
      })
      .join('');

    const quickSaveBanner =
      cbs.mode === 'ingame' && cbs.currentState
        ? `
          <button class="wood-btn green" data-quick-save style="width:100%; padding:11px 16px; font-size:17px; display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:10px;">
            <img class="px-icon" src="${getIconUrl('save_floppy')}" width="24" height="24" alt="" />
            <span>Jetzt speichern (Spielstand ${activeSlot})</span>
          </button>
        `
        : '';

    backdrop.innerHTML = `
      <div class="modal-card wood-panel" style="max-width:720px; width:94%;">
        <div class="modal-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="px-icon" src="${getIconUrl('save_floppy')}" width="34" height="34" alt="Speichern" />
            <div>
              <div class="modal-title">Spielstände & Speichern</div>
              <div style="font-size:12px; font-weight:800; color:#6b523b;">${nativeBadge}</div>
            </div>
          </div>
          <button class="wood-btn" data-close style="padding:6px 14px; font-size:18px;">✕</button>
        </div>

        ${quickSaveBanner}

        ${
          this.statusNote
            ? `<div style="background:#dcf7cf; border:2px solid #528f34; border-radius:10px; padding:7px 12px; margin-bottom:10px; font-weight:800; font-size:14px; text-align:center;">${this.statusNote}</div>`
            : ''
        }

        <div style="display:flex; flex-direction:column; gap:10px;">
          ${slotCards}
        </div>

        <div style="margin-top:12px; padding-top:10px; border-top:2px dashed rgba(90,55,34,0.25); display:flex; gap:10px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="wood-btn" data-export-json style="padding:7px 12px; font-size:13px;">📤 Sicherung als Datei</button>
            <button class="wood-btn" data-import-json style="padding:7px 12px; font-size:13px;">📥 Sicherung laden</button>
            ${otaBtnHtml}
            <input type="file" accept=".json,application/json" data-import-file style="display:none;" />
          </div>
          <div style="font-size:12px; color:#6b523b; font-weight:700;">
            Speichert auch automatisch beim Schlafen & Beenden
          </div>
        </div>
      </div>
    `;

    backdrop.querySelectorAll('button').forEach((b) => {
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
    });

    backdrop.querySelector('[data-close]')?.addEventListener('click', () => {
      audioManager.playSfx('menu_close');
      this.close();
      cbs.onClose?.();
    });

    backdrop.querySelector('[data-apply-ota]')?.addEventListener('click', async () => {
      if (cbs.currentState) {
        await saveGameNow(cbs.currentState, getActiveSaveSlot());
      }
      audioManager.playSfx('ui_confirm');
      await applyReadyOtaUpdateNow();
    });

    backdrop.querySelector('[data-check-ota]')?.addEventListener('click', async () => {
      audioManager.playSfx('ui_click');
      this.statusNote = '🔍 Suche nach Updates auf GitHub...';
      this.render(cbs);
      const next = await checkForOtaUpdate();
      if (next.phase === 'ready' && next.availableVersion) {
        audioManager.playSfx('jingle_level_up');
        this.statusNote = `✨ Update v${next.availableVersion} geladen! Tippe auf "Update starten" oder starte die App neu.`;
      } else if (next.availableVersion && next.phase === 'up_to_date') {
        audioManager.playSfx('notification');
        this.statusNote = `✨ Version v${next.availableVersion} ist auf GitHub verfügbar (im Tablet-Modus per OTA installierbar).`;
      } else if (next.phase === 'error') {
        audioManager.playSfx('ui_error');
        this.statusNote = `⚠️ Update fehlgeschlagen${next.error ? `: ${next.error}` : '!'}`;
      } else if (next.phase === 'offline') {
        audioManager.playSfx('ui_error');
        this.statusNote = '📡 Kein WLAN/Internet oder noch kein Release online – lokal alles spielbereit!';
      } else {
        audioManager.playSfx('ui_confirm');
        this.statusNote = `✅ Du spielst bereits die neueste Version (v${next.currentVersion})!`;
      }
      this.render(cbs);
    });

    backdrop.querySelector('[data-quick-save]')?.addEventListener('click', async () => {
      if (!cbs.currentState) return;
      const ok = await saveGameNow(cbs.currentState, getActiveSaveSlot());
      audioManager.playSfx(ok ? 'ui_confirm' : 'ui_error');
      this.confirmOverwriteSlot = null;
      this.confirmDeleteSlot = null;
      this.statusNote = ok
        ? `✅ Spielstand ${getActiveSaveSlot()} fest gespeichert!`
        : '⚠️ Speichern fehlgeschlagen.';
      cbs.onSaved?.(getActiveSaveSlot());
      this.render(cbs);
    });

    backdrop.querySelectorAll<HTMLElement>('[data-save-slot]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!cbs.currentState) return;
        const slot = Number(btn.dataset.saveSlot) as SaveSlotId;
        const summary = slots.find((item) => item.slot === slot);
        const needsOverwriteConfirm =
          slot !== activeSlot && summary && !summary.empty && this.confirmOverwriteSlot !== slot;
        if (needsOverwriteConfirm) {
          this.confirmOverwriteSlot = slot;
          this.confirmDeleteSlot = null;
          audioManager.playSfx('ui_click');
          this.render(cbs);
          return;
        }
        await saveGameNow(cbs.currentState, slot);
        this.confirmOverwriteSlot = null;
        this.confirmDeleteSlot = null;
        audioManager.playSfx('ui_confirm');
        this.statusNote = `✅ Hof in Spielstand ${slot} gespeichert!`;
        cbs.onSaved?.(slot);
        this.render(cbs);
      });
    });

    backdrop.querySelectorAll<HTMLElement>('[data-load-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.loadSlot) as SaveSlotId;
        const loaded = loadSlotSync(slot);
        audioManager.playSfx('ui_confirm');
        this.close();
        cbs.onStartOrLoad(slot, loaded);
      });
    });

    backdrop.querySelectorAll<HTMLElement>('[data-play-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.playSlot) as SaveSlotId;
        const summary = slots.find((item) => item.slot === slot);
        const state = summary && !summary.empty ? loadSlotSync(slot) : null;
        audioManager.playSfx('ui_confirm');
        this.close();
        cbs.onStartOrLoad(slot, state);
      });
    });

    backdrop.querySelectorAll<HTMLElement>('[data-del-slot]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const slot = Number(btn.dataset.delSlot) as SaveSlotId;
        if (this.confirmDeleteSlot !== slot) {
          this.confirmDeleteSlot = slot;
          this.confirmOverwriteSlot = null;
          audioManager.playSfx('ui_click');
          this.render(cbs);
          return;
        }
        await deleteSaveSlot(slot);
        this.confirmDeleteSlot = null;
        audioManager.playSfx('ui_back');
        this.statusNote = `🗑️ Spielstand ${slot} gelöscht.`;
        this.render(cbs);
      });
    });

    backdrop.querySelector('[data-export-json]')?.addEventListener('click', async () => {
      const slot = getActiveSaveSlot();
      const raw = exportSlotJson(slot, cbs.currentState);
      if (isNativeAndroidApp()) {
        const savedPath = await exportBackupToNativeDevice(slot, raw);
        audioManager.playSfx(savedPath ? 'ui_confirm' : 'ui_error');
        this.statusNote = savedPath
          ? `📤 Sicherung gespeichert unter: ${savedPath}`
          : '⚠️ Sicherung konnte nicht geschrieben werden.';
        this.render(cbs);
        return;
      }
      try {
        const blob = new Blob([raw], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `glueckshof-spielstand-${slot}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        audioManager.playSfx('ui_confirm');
        this.statusNote = `📤 Sicherung "glueckshof-spielstand-${slot}.json" heruntergeladen!`;
      } catch {
        audioManager.playSfx('ui_error');
        this.statusNote = '⚠️ Datei-Export wird hier nicht unterstützt.';
      }
      this.render(cbs);
    });

    const fileInput = backdrop.querySelector('[data-import-file]') as HTMLInputElement | null;
    backdrop.querySelector('[data-import-json]')?.addEventListener('click', () => {
      audioManager.playSfx('ui_click');
      fileInput?.click();
    });
    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const target = getActiveSaveSlot();
        const imported = await importSlotJson(text, target);
        if (!imported) {
          audioManager.playSfx('ui_error');
          this.statusNote = '⚠️ Ungültige Glückshof-Sicherungsdatei.';
          this.render(cbs);
          return;
        }
        audioManager.playSfx('jingle_level_up');
        this.close();
        cbs.onStartOrLoad(target, imported);
      } catch {
        audioManager.playSfx('ui_error');
        this.statusNote = '⚠️ Datei konnte nicht gelesen werden.';
        this.render(cbs);
      }
    });

    this.root.appendChild(backdrop);
    this.el = backdrop;
  }
}
