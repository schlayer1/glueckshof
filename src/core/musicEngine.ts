/**
 * Warm, pastoral Harvest Moon / Stardew Valley inspired acoustic WebAudio soundtrack.
 * Features Convolver wooden-hall reverb, plucked acoustic guitar arpeggios, expressive
 * wooden flute melody with subtle vibrato, warm upright bass, celesta sparkles,
 * gentle outdoor birdsong, cozy indoor hearth arrangement, and smooth voice ducking.
 */

const NOTE_FREQ: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

interface BarDef {
  bass: string;
  arp: string[];
  melody: Array<{ beat: number; note: string; dur: number }>;
  sparkle?: string;
}

// 16-bar ABAC pastoral spring theme (~88 BPM, C Major / A Minor warmth)
const SPRING_SCORE: BarDef[] = [
  // A1 (bars 1-4)
  { bass: 'C3', arp: ['C4', 'E4', 'G4', 'B4', 'G4', 'E4'], melody: [{ beat: 0, note: 'E5', dur: 1.5 }, { beat: 2, note: 'G5', dur: 1.0 }, { beat: 3, note: 'A5', dur: 1.0 }], sparkle: 'C6' },
  { bass: 'G3', arp: ['B3', 'D4', 'G4', 'B4', 'G4', 'D4'], melody: [{ beat: 0, note: 'G5', dur: 2.0 }, { beat: 2.5, note: 'D5', dur: 1.0 }] },
  { bass: 'A3', arp: ['C4', 'E4', 'A4', 'C5', 'A4', 'E4'], melody: [{ beat: 0, note: 'E5', dur: 1.0 }, { beat: 1, note: 'D5', dur: 1.0 }, { beat: 2, note: 'C5', dur: 1.5 }] },
  { bass: 'E3', arp: ['B3', 'E4', 'G4', 'B4', 'G4', 'E4'], melody: [{ beat: 0, note: 'B4', dur: 2.0 }, { beat: 2.5, note: 'E5', dur: 1.0 }] },
  // A2 (bars 5-8)
  { bass: 'F3', arp: ['A3', 'C4', 'F4', 'A4', 'F4', 'C4'], melody: [{ beat: 0, note: 'F5', dur: 1.5 }, { beat: 2, note: 'E5', dur: 0.75 }, { beat: 3, note: 'D5', dur: 0.75 }], sparkle: 'A5' },
  { bass: 'C3', arp: ['G3', 'C4', 'E4', 'G4', 'E4', 'C4'], melody: [{ beat: 0, note: 'E5', dur: 2.2 }, { beat: 2.5, note: 'C5', dur: 1.0 }] },
  { bass: 'D3', arp: ['F3', 'A3', 'D4', 'F4', 'D4', 'A3'], melody: [{ beat: 0, note: 'D5', dur: 1.0 }, { beat: 1, note: 'F5', dur: 1.0 }, { beat: 2, note: 'E5', dur: 1.5 }] },
  { bass: 'G3', arp: ['G3', 'B3', 'D4', 'F4', 'D4', 'B3'], melody: [{ beat: 0, note: 'D5', dur: 3.0 }] },
  // B (bars 9-12) — soaring sunlit chorus
  { bass: 'F3', arp: ['A3', 'C4', 'F4', 'A4', 'C5', 'A4'], melody: [{ beat: 0, note: 'A5', dur: 1.5 }, { beat: 1.5, note: 'G5', dur: 0.5 }, { beat: 2, note: 'F5', dur: 1.5 }], sparkle: 'C6' },
  { bass: 'G3', arp: ['B3', 'D4', 'G4', 'B4', 'D5', 'B4'], melody: [{ beat: 0, note: 'G5', dur: 1.5 }, { beat: 2, note: 'A5', dur: 1.0 }, { beat: 3, note: 'B5', dur: 1.0 }] },
  { bass: 'E3', arp: ['G3', 'B3', 'E4', 'G4', 'B4', 'G4'], melody: [{ beat: 0, note: 'C6', dur: 1.5 }, { beat: 2, note: 'B5', dur: 1.0 }, { beat: 3, note: 'G5', dur: 1.0 }] },
  { bass: 'A3', arp: ['A3', 'C4', 'E4', 'G4', 'E4', 'C4'], melody: [{ beat: 0, note: 'A5', dur: 2.5 }] },
  // C (bars 13-16) — warm return home
  { bass: 'D3', arp: ['F3', 'A3', 'C4', 'F4', 'C4', 'A3'], melody: [{ beat: 0, note: 'F5', dur: 1.0 }, { beat: 1, note: 'G5', dur: 1.0 }, { beat: 2, note: 'A5', dur: 1.5 }], sparkle: 'D6' },
  { bass: 'G3', arp: ['G3', 'B3', 'D4', 'F4', 'D4', 'B3'], melody: [{ beat: 0, note: 'G5', dur: 1.5 }, { beat: 2, note: 'F5', dur: 0.8 }, { beat: 3, note: 'D5', dur: 0.8 }] },
  { bass: 'C3', arp: ['C4', 'E4', 'G4', 'B4', 'G4', 'E4'], melody: [{ beat: 0, note: 'E5', dur: 2.5 }], sparkle: 'E6' },
  { bass: 'G3', arp: ['G3', 'B3', 'D4', 'G4', 'D4', 'B3'], melody: [{ beat: 0, note: 'D5', dur: 1.5 }, { beat: 2, note: 'C5', dur: 1.5 }] },
];

import type { SeasonId } from './seasons';

export type MusicMood = 'outdoor' | 'indoor' | 'party';

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryFilter: BiquadFilterNode | null = null;
  private reverb: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private timer: number | null = null;
  private birdTimer: number | null = null;
  private nextBarTime = 0;
  private barIndex = 0;
  private enabled = true;
  private ducked = false;
  private mood: MusicMood = 'outdoor';
  private season: SeasonId = 'spring';
  private readonly bpm = 86;

  public init(ctx: AudioContext): void {
    if (this.ctx === ctx && this.masterGain) return;
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.32 : 0.0001;

    this.dryFilter = ctx.createBiquadFilter();
    this.dryFilter.type = 'lowpass';
    this.dryFilter.frequency.value = this.mood === 'indoor' ? 1850 : 3400;
    this.dryFilter.Q.value = 0.6;

    // Gentle wooden hall stereo reverb IR (1.4s)
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.createReverbBuffer(ctx, 1.4, 2.8);
    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.value = 0.28;

    this.dryFilter.connect(this.masterGain);
    this.dryFilter.connect(this.reverb);
    this.reverb.connect(this.reverbGain);
    this.reverbGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
  }

  private createReverbBuffer(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return buf;
  }

  public start(): void {
    if (!this.ctx || !this.masterGain || this.timer !== null) return;
    this.nextBarTime = this.ctx.currentTime + 0.1;
    this.updateGain();
    this.timer = window.setInterval(() => this.schedulerTick(), 180);
  }

  public stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.birdTimer !== null) {
      window.clearTimeout(this.birdTimer);
      this.birdTimer = null;
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.updateGain();
    if (enabled && this.ctx && this.timer === null) {
      this.start();
    } else if (!enabled && this.timer !== null) {
      this.stop();
    }
  }

  public setDucked(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.updateGain();
  }

  public setMood(mood: MusicMood): void {
    this.mood = mood;
    this.applyFilter();
  }

  public setSeason(season: SeasonId): void {
    this.season = season;
    this.applyFilter();
  }

  private applyFilter(): void {
    if (!this.ctx || !this.dryFilter) return;
    const baseFreq =
      this.mood === 'indoor'
        ? 1850
        : this.mood === 'party'
          ? 4800
          : this.season === 'autumn'
            ? 2750
            : this.season === 'winter'
              ? 4200
              : 3400;
    this.dryFilter.frequency.setTargetAtTime(baseFreq, this.ctx.currentTime, 0.35);
  }

  private updateGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = !this.enabled ? 0.0001 : this.ducked ? 0.075 : 0.34;
    const tc = this.ducked ? 0.12 : 0.45;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, tc);
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const seasonTempo =
      this.season === 'summer' ? 92 : this.season === 'autumn' ? 80 : this.season === 'winter' ? 76 : this.bpm;
    const tempo = this.mood === 'party' ? 104 : seasonTempo;
    const beatDur = 60 / tempo;
    const barDur = beatDur * 4;

    while (this.nextBarTime < this.ctx.currentTime + 0.35) {
      const bar = SPRING_SCORE[this.barIndex % SPRING_SCORE.length];
      this.scheduleBar(bar, this.nextBarTime, beatDur);
      this.nextBarTime += barDur;
      this.barIndex += 1;
    }
  }

  private scheduleBar(bar: BarDef, t0: number, beatDur: number): void {
    // 1. Warm upright bass / cello grounding beats 1 & 3
    this.playBass(NOTE_FREQ[bar.bass], t0, beatDur * 1.9);
    this.playBass(NOTE_FREQ[bar.bass] * 1.5, t0 + beatDur * 2, beatDur * 1.6);

    // 2. Flowing acoustic guitar / harp arpeggio
    const step = (beatDur * 4) / bar.arp.length;
    bar.arp.forEach((n, idx) => {
      const freq = NOTE_FREQ[n];
      if (!freq) return;
      const pan = ((idx % 3) - 1) * 0.25;
      this.playPluck(freq, t0 + idx * step, step * 2.1, pan);
    });

    // 3. Soft wooden flute melody (slightly softer indoors for cozy hearth mood)
    const fluteScale = this.mood === 'indoor' ? 0.6 : 1.0;
    for (const m of bar.melody) {
      const freq = NOTE_FREQ[m.note];
      if (!freq) continue;
      this.playFlute(freq, t0 + m.beat * beatDur, m.dur * beatDur * 0.94, 0.17 * fluteScale);
    }

    // 4. Delicate celesta sparkle on selected phrase starts (every bar in party mode!)
    if ((bar.sparkle && NOTE_FREQ[bar.sparkle]) || this.mood === 'party') {
      const sp = bar.sparkle && NOTE_FREQ[bar.sparkle] ? NOTE_FREQ[bar.sparkle] : NOTE_FREQ.E6;
      this.playCelesta(sp, t0 + 0.02, 1.4);
      if (this.mood === 'party') {
        this.playCelesta(NOTE_FREQ.C6, t0 + beatDur * 2, 0.9);
      }
    }
  }

  private playPluck(freq: number, t: number, dur: number, panValue: number): void {
    if (!this.ctx || !this.dryFilter) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner?.();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, t);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(freq * 5.2, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.25;

    osc.connect(filt);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filt);
    filt.connect(gain);
    if (pan) {
      pan.pan.value = panValue;
      gain.connect(pan);
      pan.connect(this.dryFilter);
    } else {
      gain.connect(this.dryFilter);
    }

    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
  }

  private playFlute(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.dryFilter) return;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const harmGain = this.ctx.createGain();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, t);
    harmGain.gain.value = 0.08;

    // Expressive gentle vibrato
    lfo.type = 'sine';
    lfo.frequency.value = 4.8;
    lfoGain.gain.value = freq * 0.007;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.075);
    gain.gain.setValueAtTime(vol * 0.85, t + Math.max(0.1, dur - 0.14));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.dryFilter);

    lfo.start(t);
    osc.start(t);
    harm.start(t);
    const end = t + dur + 0.05;
    lfo.stop(end);
    osc.stop(end);
    harm.stop(end);
  }

  private playBass(freq: number, t: number, dur: number): void {
    if (!this.ctx || !this.dryFilter) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.value = 340;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.dryFilter);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private playCelesta(freq: number, t: number, dur: number): void {
    if (!this.ctx || !this.dryFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.dryFilter);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  private scheduleNextBird(): void {
    if (!this.enabled) return;
    const delay = 6500 + Math.random() * 6500;
    this.birdTimer = window.setTimeout(() => {
      if (
        this.enabled &&
        this.mood !== 'indoor' &&
        this.season !== 'winter' &&
        this.ctx &&
        this.ctx.state === 'running' &&
        !this.ducked
      ) {
        this.playBirdChirp();
      }
      this.scheduleNextBird();
    }, delay);
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime + 0.05;
    const base = 1850 + Math.random() * 550;
    for (let i = 0; i < 2; i++) {
      const start = t + i * 0.16;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.38, start + 0.08);
      osc.frequency.exponentialRampToValueAtTime(base * 1.05, start + 0.13);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }
}
