import { BGM_TRACK_MAP, BgmZoneId } from '../data/bgmTracks';
import { listCustomTracks } from './audioStore';

interface SynthZonePattern {
  bpm: number;
  notes: number[]; // Frequencies in Hz (0 = rest)
  bass: number[];
  wave: OscillatorType;
  bassWave: OscillatorType;
  ambience?: 'rain' | 'cave_drip' | 'none';
}

const ZONE_PATTERNS: Record<BgmZoneId, SynthZonePattern> = {
  title: {
    bpm: 76,
    notes: [261.63, 329.63, 392.0, 523.25, 493.88, 392.0, 329.63, 0, 293.66, 349.23, 440.0, 392.0, 329.63, 293.66, 261.63, 0],
    bass: [130.81, 0, 130.81, 0, 110.0, 0, 110.0, 0, 146.83, 0, 146.83, 0, 98.0, 0, 130.81, 0],
    wave: 'sine',
    bassWave: 'triangle',
    ambience: 'rain',
  },
  map: {
    bpm: 102,
    notes: [392.0, 440.0, 523.25, 0, 440.0, 392.0, 329.63, 0, 349.23, 392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 0],
    bass: [130.81, 0, 196.0, 0, 110.0, 0, 164.81, 0, 174.61, 0, 130.81, 0, 196.0, 0, 146.83, 0],
    wave: 'triangle',
    bassWave: 'sine',
    ambience: 'rain',
  },
  transit_walk: {
    bpm: 84,
    notes: [329.63, 0, 392.0, 440.0, 392.0, 0, 329.63, 293.66, 261.63, 0, 293.66, 329.63, 392.0, 0, 329.63, 0],
    bass: [130.81, 0, 0, 164.81, 146.83, 0, 0, 196.0, 110.0, 0, 0, 164.81, 146.83, 0, 196.0, 0],
    wave: 'sine',
    bassWave: 'sine',
    ambience: 'rain',
  },
  transit_bus: {
    bpm: 112,
    notes: [392.0, 392.0, 440.0, 523.25, 0, 440.0, 392.0, 329.63, 349.23, 349.23, 440.0, 493.88, 523.25, 0, 392.0, 0],
    bass: [130.81, 130.81, 196.0, 0, 146.83, 146.83, 196.0, 0, 174.61, 174.61, 130.81, 0, 196.0, 196.0, 130.81, 0],
    wave: 'triangle',
    bassWave: 'triangle',
    ambience: 'none',
  },
  transit_taxi: {
    bpm: 132,
    notes: [523.25, 0, 466.16, 440.0, 392.0, 440.0, 523.25, 0, 587.33, 0, 523.25, 466.16, 440.0, 392.0, 349.23, 392.0],
    bass: [130.81, 164.81, 196.0, 220.0, 174.61, 196.0, 220.0, 196.0, 146.83, 174.61, 220.0, 196.0, 196.0, 164.81, 146.83, 130.81],
    wave: 'triangle',
    bassWave: 'sawtooth',
    ambience: 'none',
  },
  streetview_mine: {
    bpm: 66,
    notes: [220.0, 0, 261.63, 0, 246.94, 0, 196.0, 0, 220.0, 0, 293.66, 0, 261.63, 246.94, 220.0, 0],
    bass: [110.0, 0, 0, 0, 98.0, 0, 0, 0, 87.31, 0, 0, 0, 82.41, 0, 110.0, 0],
    wave: 'sine',
    bassWave: 'triangle',
    ambience: 'cave_drip',
  },
  mine_3d: {
    bpm: 92,
    notes: [220.0, 261.63, 329.63, 0, 293.66, 261.63, 220.0, 196.0, 174.61, 220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 0],
    bass: [110.0, 0, 110.0, 0, 98.0, 0, 98.0, 0, 87.31, 0, 87.31, 0, 82.41, 0, 98.0, 0],
    wave: 'triangle',
    bassWave: 'triangle',
    ambience: 'cave_drip',
  },
  trading_post: {
    bpm: 118,
    notes: [523.25, 659.25, 587.33, 523.25, 440.0, 523.25, 392.0, 0, 440.0, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 0],
    bass: [130.81, 0, 196.0, 0, 174.61, 0, 130.81, 0, 146.83, 0, 196.0, 0, 130.81, 196.0, 130.81, 0],
    wave: 'triangle',
    bassWave: 'triangle',
    ambience: 'none',
  },
  npc_dialog: {
    bpm: 80,
    notes: [523.25, 587.33, 659.25, 0, 587.33, 523.25, 440.0, 0, 392.0, 440.0, 523.25, 0, 440.0, 392.0, 329.63, 0],
    bass: [130.81, 0, 0, 0, 110.0, 0, 0, 0, 174.61, 0, 0, 0, 196.0, 0, 130.81, 0],
    wave: 'sine',
    bassWave: 'sine',
    ambience: 'none',
  },
  battle: {
    bpm: 144,
    notes: [329.63, 392.0, 440.0, 392.0, 493.88, 0, 440.0, 392.0, 329.63, 293.66, 329.63, 440.0, 523.25, 493.88, 440.0, 392.0],
    bass: [110.0, 110.0, 164.81, 110.0, 130.81, 130.81, 196.0, 130.81, 98.0, 98.0, 146.83, 98.0, 123.47, 123.47, 164.81, 110.0],
    wave: 'sawtooth',
    bassWave: 'square',
    ambience: 'none',
  },
};

class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private bgmVolume = 0.42;
  private sfxVolume = 0.72;
  private currentZone: BgmZoneId | null = null;
  private activeSourceType: 'custom_mp3' | 'public_mp3' | 'synth' = 'synth';

  // HTMLAudio playback for real YouTube Audio Library MP3 tracks
  private htmlAudio: HTMLAudioElement | null = null;
  private customBlobUrls: Partial<Record<BgmZoneId, string>> = {};
  private customFileNames: Partial<Record<BgmZoneId, string>> = {};
  private publicFileChecked: Partial<Record<BgmZoneId, boolean>> = {};

  // Procedural Web Audio BGM scheduler
  private synthTimer: number | null = null;
  private synthStep = 0;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  private listeners = new Set<() => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      this.refreshCustomTracks();
      // Unlock audio context smoothly on first user interaction
      const unlock = () => {
        this.getContext();
        if (this.enabled && this.currentZone) {
          this.restartCurrentZoneIfIdle();
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
    }
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  public async refreshCustomTracks() {
    const map = await listCustomTracks();
    // Revoke previous URLs
    Object.values(this.customBlobUrls).forEach((url) => {
      if (url) URL.revokeObjectURL(url);
    });
    this.customBlobUrls = {};
    this.customFileNames = {};
    Object.entries(map).forEach(([zoneId, rec]) => {
      this.customBlobUrls[zoneId as BgmZoneId] = URL.createObjectURL(rec.blob);
      this.customFileNames[zoneId as BgmZoneId] = rec.fileName;
    });
    this.notify();
    if (this.currentZone && this.enabled) {
      this.playZoneBgm(this.currentZone, true);
    }
  }

  public getStatus() {
    return {
      enabled: this.enabled,
      bgmVolume: this.bgmVolume,
      sfxVolume: this.sfxVolume,
      currentZone: this.currentZone,
      activeSourceType: this.activeSourceType,
      customFileNames: { ...this.customFileNames },
    };
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopBgm();
    } else if (this.currentZone) {
      this.playZoneBgm(this.currentZone, true);
    }
    this.notify();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setBgmVolume(vol: number) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.htmlAudio) {
      this.htmlAudio.volume = this.bgmVolume;
    }
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(0.032 * this.bgmVolume, this.ctx.currentTime, 0.1);
    }
    this.notify();
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.notify();
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private restartCurrentZoneIfIdle() {
    if (!this.currentZone || !this.enabled) return;
    if (this.htmlAudio && this.htmlAudio.paused) {
      this.htmlAudio.play().catch(() => {});
    } else if (!this.htmlAudio && !this.synthTimer) {
      this.startSynthLoop(this.currentZone);
    }
  }

  private stopBgm() {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.src = '';
      this.htmlAudio = null;
    }
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.rainNode) {
      try {
        this.rainNode.stop();
      } catch {
        // ignore
      }
      this.rainNode.disconnect();
      this.rainNode = null;
      this.rainGain = null;
    }
  }

  private async hasPublicAudioFile(zoneId: BgmZoneId): Promise<string | null> {
    const fileName = BGM_TRACK_MAP[zoneId]?.fileName;
    if (!fileName) return null;
    const url = `./audio/${fileName}`;
    if (this.publicFileChecked[zoneId] !== undefined) {
      return this.publicFileChecked[zoneId] ? url : null;
    }
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      const ok = res.ok && !contentType.includes('text/html');
      this.publicFileChecked[zoneId] = ok;
      return ok ? url : null;
    } catch {
      this.publicFileChecked[zoneId] = false;
      return null;
    }
  }

  public async playZoneBgm(zoneId: BgmZoneId, forceRestart = false) {
    if (!forceRestart && this.currentZone === zoneId && (this.htmlAudio || this.synthTimer)) {
      return;
    }
    this.currentZone = zoneId;
    this.stopBgm();

    if (!this.enabled) {
      this.notify();
      return;
    }

    // Priority 1: User-uploaded YouTube Audio Library MP3 in IndexedDB
    const customUrl = this.customBlobUrls[zoneId];
    if (customUrl) {
      this.activeSourceType = 'custom_mp3';
      this.playHtmlTrack(customUrl, zoneId);
      this.notify();
      return;
    }

    // Priority 2: Drop-in MP3 placed in /public/audio/<zoneId>.mp3
    const publicUrl = await this.hasPublicAudioFile(zoneId);
    if (this.currentZone !== zoneId || !this.enabled) return; // Zone changed during async check
    if (publicUrl) {
      this.activeSourceType = 'public_mp3';
      this.playHtmlTrack(publicUrl, zoneId);
      this.notify();
      return;
    }

    // Priority 3: Built-in 9-Zone Adaptive Web Audio Procedural BGM + Ambience
    this.activeSourceType = 'synth';
    this.startSynthLoop(zoneId);
    this.notify();
  }

  private playHtmlTrack(url: string, zoneId: BgmZoneId) {
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = this.bgmVolume;
    this.htmlAudio = audio;
    audio.play().catch(() => {
      // Browser autoplay blocked until first click; fallback synth will activate on interaction
      if (this.currentZone === zoneId) {
        this.htmlAudio = audio;
      }
    });
  }

  private startRainAmbience(ctx: AudioContext) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish filtered rain noise
      data[i] = (last + 0.04 * white) / 1.04;
      last = data[i];
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    filter.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.value = 0.032 * this.bgmVolume;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    this.rainNode = source;
    this.rainGain = gain;
  }

  private playCaveDrip(ctx: AudioContext) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 1150 + Math.random() * 450;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.075);
    gain.gain.setValueAtTime(0.025 * this.bgmVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  private startSynthLoop(zoneId: BgmZoneId) {
    const pattern = ZONE_PATTERNS[zoneId];
    if (!pattern) return;
    this.synthStep = 0;

    const stepMs = Math.round((60 / pattern.bpm / 2) * 1000);

    const ctxInit = this.getContext();
    if (ctxInit && pattern.ambience === 'rain') {
      this.startRainAmbience(ctxInit);
    }

    const tick = () => {
      if (!this.enabled || this.currentZone !== zoneId) return;
      const ctx = this.getContext();
      if (!ctx || ctx.state !== 'running') return;

      if (!this.rainNode && pattern.ambience === 'rain') {
        this.startRainAmbience(ctx);
      }

      const idx = this.synthStep % pattern.notes.length;
      const melodyFreq = pattern.notes[idx];
      const bassFreq = pattern.bass[idx];
      const now = ctx.currentTime;
      const dur = (stepMs / 1000) * 1.18;

      if (melodyFreq > 0 && this.bgmVolume > 0.01) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = pattern.wave;
        osc.frequency.setValueAtTime(melodyFreq, now);
        const peak = 0.055 * this.bgmVolume;
        gain.gain.setValueAtTime(0.0008, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }

      if (bassFreq > 0 && this.bgmVolume > 0.01) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = pattern.bassWave;
        osc.frequency.setValueAtTime(bassFreq, now);
        filter.type = 'lowpass';
        filter.frequency.value = 460;
        const peak = 0.06 * this.bgmVolume;
        gain.gain.setValueAtTime(0.0008, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.3);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur * 1.35);
      }

      if (pattern.ambience === 'cave_drip' && this.synthStep % 7 === 3 && Math.random() > 0.35) {
        this.playCaveDrip(ctx);
      }

      this.synthStep += 1;
    };

    this.synthTimer = window.setInterval(tick, stepMs);
    tick();
  }

  // ==================== ACTION SFX ====================

  public playClick() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.06 * this.sfxVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  }

  public playFootstep() {
    const ctx = this.getContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.09 * this.sfxVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }

  public playBlockBreak() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22 * this.sfxVolume, now);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playPlaceBlock(kind: 'torch' | 'timber') {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === 'torch') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.08 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.1);
      gain.gain.setValueAtTime(0.14 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playToolSound(toolId: string) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (toolId === 'geology_hammer' || toolId === 'masonry_kit') {
      [1180, 1740].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.22);
        gain.gain.setValueAtTime(0.12 * this.sfxVolume, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + 0.25);
      });
    } else if (toolId === 'gas_detector' || toolId === 'rangefinder' || toolId === 'field_radio') {
      [0, 0.11, 0.22].forEach((delay, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(880 + idx * 140, now + delay);
        gain.gain.setValueAtTime(0.045 * this.sfxVolume, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.085);
      });
    } else if (toolId === 'uv_camera') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.07);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16 * this.sfxVolume, now);
      noise.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } else if (toolId === 'compass') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.linearRampToValueAtTime(960, now + 0.14);
      gain.gain.setValueAtTime(0.08 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (toolId === 'grappling_kit') {
      [420, 680].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.06 * this.sfxVolume, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.15);
      });
    } else {
      this.playClick();
    }
  }

  public playError() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    gain.gain.setValueAtTime(0.09 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playClueUnlock() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.09 * this.sfxVolume, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.24);
    });
  }

  public playCoinSell() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.1 * this.sfxVolume, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.26);
    });
  }

  public playVehicleStep(mode: 'walk' | 'bus' | 'taxi') {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (mode === 'walk') {
      this.playFootstep();
    } else if (mode === 'bus') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.linearRampToValueAtTime(145, now + 0.22);
      gain.gain.setValueAtTime(0.07 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(840, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);
      gain.gain.setValueAtTime(0.07 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }
  }

  public playSwordSlash(heavy = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 620 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + (heavy ? 0.24 : 0.14));
    gain.gain.setValueAtTime((heavy ? 0.16 : 0.11) * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.15));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playPortalWarp() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [320, 480, 720, 1080].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + i * 0.06 + 0.22);
      gain.gain.setValueAtTime(0.09 * this.sfxVolume, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.25);
    });
  }

  public playCraftSuccess() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.1 * this.sfxVolume, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.28);
    });
  }

  public playCannonFire(heavy = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep cannon thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 125 : 155, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + (heavy ? 0.42 : 0.32));
    gain.gain.setValueAtTime((heavy ? 0.34 : 0.26) * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.45 : 0.34));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.46 : 0.36));

    // Gunpowder blast noise burst
    const bufLen = Math.floor(ctx.sampleRate * (heavy ? 0.38 : 0.28));
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 680 : 920, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime((heavy ? 0.28 : 0.22) * this.sfxVolume, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.38 : 0.28));
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playTargetHit(isCrit = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Explosive crack + bright brass score chime
    const notes = isCrit ? [659.25, 880, 1174.66, 1567.98] : [523.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isCrit ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime((isCrit ? 0.14 : 0.11) * this.sfxVolume, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.26);
    });
  }

  public playWaterSplash() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufLen = Math.floor(ctx.sampleRate * 0.28);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.26);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playMissionComplete() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.12 * this.sfxVolume, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.44);
    });
  }
}

export const sound = new SoundManager();
