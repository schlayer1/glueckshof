import type { GameState } from './gameState';
import { MusicEngine, type MusicMood } from './musicEngine';
import type { SeasonId } from './seasons';
import { getAmbientLines, getQuestInfo } from './storyLoader';

export type SfxName =
  // Legacy aliases (mapped onto crisp real Cozy Farm SFX!)
  | 'plopp'
  | 'water'
  | 'harvest'
  | 'hammer'
  | 'chime'
  | 'fanfare'
  | 'door'
  | 'step'
  | 'soft_nope'
  | 'lullaby'
  // Real Cozy Farm SFX (50 curated effects)
  | 'axe_chop'
  | 'tree_fall'
  | 'pickaxe_rock'
  | 'rock_break'
  | 'hoe_dig'
  | 'scythe_swish'
  | 'seed_plant'
  | 'watering'
  | 'harvest_pop'
  | 'bush_rustle'
  | 'egg_collect'
  | 'fishing_cast'
  | 'fishing_bite'
  | 'fishing_reel'
  | 'splash'
  | 'step_grass'
  | 'step_dirt'
  | 'step_wood'
  | 'craft'
  | 'buy'
  | 'sell_coins'
  | 'shop_bell'
  | 'not_enough_money'
  | 'place_item'
  | 'pickup_item'
  | 'pickup_rare'
  | 'chest_open'
  | 'door_open'
  | 'door_close'
  | 'gate'
  | 'eat'
  | 'drink'
  | 'jingle_quest'
  | 'jingle_festival'
  | 'jingle_good_night'
  | 'jingle_new_day'
  | 'jingle_level_up'
  | 'jingle_fail'
  | 'sleep'
  | 'notification'
  | 'dialogue_blip'
  | 'inventory_open'
  | 'menu_open'
  | 'menu_close'
  | 'ui_click'
  | 'ui_confirm'
  | 'ui_back'
  | 'ui_error';

export type AmbienceKind = 'birds' | 'crickets' | 'rain' | 'stream' | 'wind' | 'none';

const SFX_FILE_MAP: Record<SfxName, { files: string[]; vol: number }> = {
  // Aliases
  plopp: { files: ['pickup-item'], vol: 0.55 },
  water: { files: ['watering'], vol: 0.62 },
  harvest: { files: ['harvest-pop'], vol: 0.65 },
  hammer: { files: ['craft'], vol: 0.62 },
  chime: { files: ['notification'], vol: 0.52 },
  fanfare: { files: ['jingle-quest-complete'], vol: 0.65 },
  door: { files: ['door-wood-open'], vol: 0.55 },
  step: { files: ['step-grass'], vol: 0.28 },
  soft_nope: { files: ['ui-error'], vol: 0.45 },
  lullaby: { files: ['jingle-good-night'], vol: 0.65 },
  // Explicit Cozy Farm SFX
  axe_chop: { files: ['axe-chop'], vol: 0.72 },
  tree_fall: { files: ['tree-fall'], vol: 0.75 },
  pickaxe_rock: { files: ['pickaxe-rock'], vol: 0.72 },
  rock_break: { files: ['rock-break'], vol: 0.75 },
  hoe_dig: { files: ['hoe-dig', 'hoe-dig-2'], vol: 0.68 },
  scythe_swish: { files: ['scythe-swish'], vol: 0.64 },
  seed_plant: { files: ['seed-plant'], vol: 0.66 },
  watering: { files: ['watering'], vol: 0.64 },
  harvest_pop: { files: ['harvest-pop'], vol: 0.68 },
  bush_rustle: { files: ['bush-rustle'], vol: 0.64 },
  egg_collect: { files: ['egg-collect'], vol: 0.66 },
  fishing_cast: { files: ['fishing-cast'], vol: 0.64 },
  fishing_bite: { files: ['fishing-bite'], vol: 0.76 },
  fishing_reel: { files: ['fishing-reel'], vol: 0.68 },
  splash: { files: ['splash'], vol: 0.56 },
  step_grass: { files: ['step-grass'], vol: 0.28 },
  step_dirt: { files: ['step-dirt'], vol: 0.3 },
  step_wood: { files: ['step-wood'], vol: 0.3 },
  craft: { files: ['craft'], vol: 0.66 },
  buy: { files: ['buy'], vol: 0.68 },
  sell_coins: { files: ['sell-coins'], vol: 0.68 },
  shop_bell: { files: ['shop-bell'], vol: 0.56 },
  not_enough_money: { files: ['not-enough-money'], vol: 0.52 },
  place_item: { files: ['place-item'], vol: 0.62 },
  pickup_item: { files: ['pickup-item'], vol: 0.6 },
  pickup_rare: { files: ['pickup-rare'], vol: 0.72 },
  chest_open: { files: ['chest-open'], vol: 0.72 },
  door_open: { files: ['door-wood-open'], vol: 0.55 },
  door_close: { files: ['door-wood-close'], vol: 0.5 },
  gate: { files: ['gate'], vol: 0.56 },
  eat: { files: ['eat'], vol: 0.7 },
  drink: { files: ['drink'], vol: 0.68 },
  jingle_quest: { files: ['jingle-quest-complete'], vol: 0.65 },
  jingle_festival: { files: ['jingle-festival'], vol: 0.68 },
  jingle_good_night: { files: ['jingle-good-night'], vol: 0.65 },
  jingle_new_day: { files: ['jingle-new-day'], vol: 0.65 },
  jingle_level_up: { files: ['jingle-level-up'], vol: 0.68 },
  jingle_fail: { files: ['jingle-fail'], vol: 0.5 },
  sleep: { files: ['sleep'], vol: 0.55 },
  notification: { files: ['notification'], vol: 0.54 },
  dialogue_blip: { files: ['dialogue-blip'], vol: 0.35 },
  inventory_open: { files: ['inventory-open'], vol: 0.5 },
  menu_open: { files: ['menu-open'], vol: 0.48 },
  menu_close: { files: ['menu-close'], vol: 0.45 },
  ui_click: { files: ['ui-click'], vol: 0.44 },
  ui_confirm: { files: ['ui-confirm'], vol: 0.5 },
  ui_back: { files: ['ui-back'], vol: 0.45 },
  ui_error: { files: ['ui-error'], vol: 0.48 },
};

const AMBIENCE_FILE_MAP: Record<Exclude<AmbienceKind, 'none'>, { file: string; vol: number }> = {
  birds: { file: 'ambience-morning-birds', vol: 0.16 },
  crickets: { file: 'ambience-night-crickets', vol: 0.16 },
  rain: { file: 'ambience-rain', vol: 0.22 },
  stream: { file: 'ambience-stream', vol: 0.18 },
  wind: { file: 'ambience-wind', vol: 0.16 },
};

const CORE_PRELOAD_SFX: string[] = [
  'step-grass',
  'step-dirt',
  'step-wood',
  'hoe-dig',
  'hoe-dig-2',
  'axe-chop',
  'tree-fall',
  'pickaxe-rock',
  'rock-break',
  'seed-plant',
  'watering',
  'harvest-pop',
  'pickup-item',
  'ui-click',
  'ui-error',
  'door-wood-open',
  'notification',
];

class AudioManager {
  private ctx: AudioContext | null = null;
  private music = new MusicEngine();
  private currentVoice: HTMLAudioElement | null = null;
  private currentVoicePriority: 'ambient' | 'normal' | 'high' = 'ambient';
  private lastAmbientAt = 0;
  private unlocked = false;
  private voiceEnabled = true;
  private musicEnabled = true;
  private voiceCache = new Map<string, HTMLAudioElement>();
  private bufferCache = new Map<string, AudioBuffer>();
  private bufferPending = new Map<string, Promise<AudioBuffer | null>>();

  // Seamless looping ambience state
  private ambienceKind: AmbienceKind = 'none';
  private ambienceIndoor = false;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceToken = 0;

  public preloadVoice(audioRelPath: string | undefined): void {
    if (!audioRelPath) return;
    const url = audioRelPath.startsWith('/') ? audioRelPath : `/${audioRelPath}`;
    if (this.voiceCache.has(url)) return;
    try {
      const a = new Audio();
      a.preload = 'auto';
      a.src = url;
      this.voiceCache.set(url, a);
    } catch {
      // ignore preload failures
    }
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    this.unlocked = true;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && !this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.ctx) {
        this.music.init(this.ctx);
        this.music.setEnabled(this.musicEnabled);
        if (this.musicEnabled) {
          this.music.start();
        }
        // Preload frequent SFX buffers quietly in background
        for (const base of CORE_PRELOAD_SFX) {
          void this.loadBuffer(`/assets/sfx/${base}.m4a`);
        }
        if (this.ambienceKind !== 'none') {
          this.startAmbienceLoop(this.ambienceKind);
        }
      }
    } catch {
      // ignore if audio unavailable
    }
  }

  public setLocationMood(mood: MusicMood): void {
    this.music.setMood(mood);
  }

  public setSeason(season: SeasonId): void {
    this.music.setSeason(season);
  }

  public setAmbience(kind: AmbienceKind, indoor = false): void {
    const changedKind = this.ambienceKind !== kind;
    this.ambienceKind = kind;
    this.ambienceIndoor = indoor;
    if (!this.ctx) return;
    if (!changedKind && this.ambienceSource) {
      this.updateAmbienceGain();
      return;
    }
    this.stopAmbienceLoop();
    if (kind !== 'none' && this.musicEnabled) {
      this.startAmbienceLoop(kind);
    }
  }

  private getTargetAmbienceGain(): number {
    if (!this.musicEnabled || this.ambienceKind === 'none') return 0.0001;
    const base = AMBIENCE_FILE_MAP[this.ambienceKind].vol;
    const indoorMult = this.ambienceIndoor ? 0.25 : 1.0;
    const duckMult = this.isVoicePlaying() ? 0.28 : 1.0;
    return Math.max(0.0001, base * indoorMult * duckMult);
  }

  private updateAmbienceGain(): void {
    if (!this.ctx || !this.ambienceGain) return;
    this.ambienceGain.gain.setTargetAtTime(this.getTargetAmbienceGain(), this.ctx.currentTime, 0.35);
  }

  private stopAmbienceLoop(): void {
    this.ambienceToken += 1;
    const oldSrc = this.ambienceSource;
    const oldGain = this.ambienceGain;
    this.ambienceSource = null;
    this.ambienceGain = null;
    if (oldSrc && oldGain && this.ctx) {
      try {
        oldGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
        const stopAt = this.ctx.currentTime + 0.7;
        oldSrc.stop(stopAt);
      } catch {
        // ignore
      }
    }
  }

  private startAmbienceLoop(kind: Exclude<AmbienceKind, 'none'>): void {
    if (!this.ctx || !this.musicEnabled) return;
    const token = ++this.ambienceToken;
    const spec = AMBIENCE_FILE_MAP[kind];
    const url = `/assets/ambience/${spec.file}.m4a`;
    void this.loadBuffer(url).then((buf) => {
      if (!buf || !this.ctx || token !== this.ambienceToken || !this.musicEnabled) return;
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        // Trim tiny AAC encoder padding so loop seam is completely click-free
        src.loopStart = Math.min(0.06, buf.duration * 0.05);
        src.loopEnd = Math.max(src.loopStart + 0.5, buf.duration - 0.06);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        gain.gain.setTargetAtTime(this.getTargetAmbienceGain(), this.ctx.currentTime, 0.55);

        src.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(0, src.loopStart);
        this.ambienceSource = src;
        this.ambienceGain = gain;
      } catch {
        // ignore audio start errors
      }
    });
  }

  private async loadBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    const cached = this.bufferCache.get(url);
    if (cached) return cached;
    const inflight = this.bufferPending.get(url);
    if (inflight) return inflight;

    const p = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        if (!this.ctx) return null;
        const decoded = await this.ctx.decodeAudioData(arr);
        this.bufferCache.set(url, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.bufferPending.delete(url);
      }
    })();
    this.bufferPending.set(url, p);
    return p;
  }

  public setSettings(voiceEnabled: boolean, musicEnabled: boolean): void {
    this.voiceEnabled = voiceEnabled;
    this.musicEnabled = musicEnabled;
    if (!voiceEnabled) {
      this.stopVoice();
    }
    this.music.setEnabled(musicEnabled);
    if (!musicEnabled) {
      this.stopAmbienceLoop();
    } else if (this.ambienceKind !== 'none' && !this.ambienceSource && this.ctx) {
      this.startAmbienceLoop(this.ambienceKind);
    } else {
      this.updateAmbienceGain();
    }
  }

  public isVoicePlaying(): boolean {
    return this.currentVoice !== null && !this.currentVoice.paused && !this.currentVoice.ended;
  }

  public stopVoice(): void {
    if (this.currentVoice) {
      try {
        this.currentVoice.pause();
        this.currentVoice.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentVoice = null;
    }
    this.music.setDucked(false);
    this.updateAmbienceGain();
  }

  public playVoice(audioRelPath: string | undefined, priority: 'ambient' | 'normal' | 'high' = 'normal'): void {
    if (!audioRelPath || !this.voiceEnabled) return;
    if (priority === 'ambient' && this.isVoicePlaying() && this.currentVoicePriority !== 'ambient') {
      return;
    }
    this.stopVoice();

    const url = audioRelPath.startsWith('/')
      ? audioRelPath
      : `/${audioRelPath.replace(/^assets\//, 'assets/')}`;

    try {
      const audio = new Audio(url);
      audio.volume = 0.96;
      this.currentVoice = audio;
      this.currentVoicePriority = priority;
      this.music.setDucked(true);
      this.updateAmbienceGain();
      const release = () => {
        if (this.currentVoice === audio) {
          this.currentVoice = null;
          this.music.setDucked(false);
          this.updateAmbienceGain();
        }
      };
      audio.addEventListener('ended', release);
      audio.addEventListener('error', release);
      void audio.play().catch(release);
    } catch {
      this.music.setDucked(false);
      this.updateAmbienceGain();
    }
  }

  public playAmbient(trigger: string, force = false): void {
    const now = Date.now();
    if (!force && now - this.lastAmbientAt < 3800) return;
    const lines = getAmbientLines(trigger);
    if (lines.length === 0) return;
    const pick = lines[Math.floor(Math.random() * lines.length)];
    this.lastAmbientAt = now;
    this.playVoice(pick.audio, 'ambient');
  }

  public repeatCurrentQuestHint(state: GameState): void {
    const info = getQuestInfo(state.activeQuestId);
    if (!info) {
      this.playAmbient('on_idle_long', true);
      return;
    }
    const q = info.quest;
    this.playVoice(q.hint_audio || q.audio, 'high');
    this.playSfx('notification');
  }

  public playSfx(name: SfxName, opts?: { playbackRate?: number; volumeScale?: number }): void {
    if (!this.ctx) return;
    const spec = SFX_FILE_MAP[name];
    if (!spec) return;
    const base = spec.files[Math.floor(Math.random() * spec.files.length)];
    const url = `/assets/sfx/${base}.m4a`;
    const vol = spec.vol * (opts?.volumeScale ?? 1);
    const rate = opts?.playbackRate ?? 1;
    const cached = this.bufferCache.get(url);
    if (cached) {
      this.playBuffer(cached, vol, rate);
      return;
    }
    // Load asynchronously for immediate playback once decoded (and play gentle fallback if first hit)
    void this.loadBuffer(url).then((buf) => {
      if (buf) this.playBuffer(buf, vol, rate);
    });
  }

  private playBuffer(buf: AudioBuffer, volume: number, playbackRate = 1): void {
    if (!this.ctx) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = playbackRate;
      const gain = this.ctx.createGain();
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // ignore playback errors
    }
  }

  public setAppBackgrounded(backgrounded: boolean): void {
    if (!this.ctx) return;
    if (backgrounded) {
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }
}

export const audioManager = new AudioManager();
