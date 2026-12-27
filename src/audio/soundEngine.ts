// Procedural Web Audio API synthesizer for cozy tactile feedback (kalimba, chimes, harp)
// Zero external audio assets needed; fully compatible with iOS Safari autoplay policy.

const PENTATONIC_HZ = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
];

class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private audioSessionConfigured = false;
  private silentUnlocked = false;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private configureAudioSession(): void {
    if (this.audioSessionConfigured || typeof navigator === 'undefined') return;
    this.audioSessionConfigured = true;
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) {
        // Allows cozy game SFX to play even when iOS/iPadOS Silent Mode is on
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore unsupported audioSession APIs
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    this.configureAudioSession();

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.silentUnlocked = false;
    }

    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void this.ctx.resume().catch(() => {
        // Ignore resume failure prior to gesture
      });
    }
    return this.ctx;
  }

  unlock(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Classic iOS/iPadOS WebKit unlock: play a 1-sample silent buffer inside a gesture
    if (!this.silentUnlocked || (ctx.state as string) !== 'running') {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        this.silentUnlocked = true;
      } catch {
        // Ignore unlock errors on restricted contexts
      }
      if ((ctx.state as string) !== 'running') {
        void ctx.resume().catch(() => {
          // Ignore resume failure
        });
      }
    }
  }

  isRunning(): boolean {
    return Boolean(this.ctx && (this.ctx.state as string) === 'running');
  }

  private playTone(
    freq: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'sine',
    delay = 0,
    harmonicGain = 0.22,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.04);

    if (harmonicGain > 0) {
      const overtone = ctx.createOscillator();
      const oGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);
      oGain.gain.setValueAtTime(0.0001, start);
      oGain.gain.exponentialRampToValueAtTime(gainPeak * harmonicGain, start + 0.01);
      oGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.65);
      overtone.connect(oGain);
      oGain.connect(ctx.destination);
      overtone.start(start);
      overtone.stop(start + duration * 0.7 + 0.02);
    }
  }

  /** Soft kalimba pluck rising along C-major pentatonic with combo */
  playMerge(comboCount: number, tier: number): void {
    const idx = Math.min(
      PENTATONIC_HZ.length - 1,
      Math.max(0, comboCount - 1 + Math.floor((tier - 1) / 3)),
    );
    const freq = PENTATONIC_HZ[idx];
    this.playTone(freq, 0.34, 0.14, 'sine', 0, 0.28);
    this.playTone(freq * 1.5, 0.26, 0.06, 'triangle', 0.035, 0);
  }

  /** Soft crystalline chord for first-time item discovery */
  playDiscovery(): void {
    this.playTone(523.25, 0.55, 0.11, 'sine', 0.02, 0.25);
    this.playTone(659.25, 0.55, 0.1, 'sine', 0.09, 0.25);
    this.playTone(783.99, 0.6, 0.1, 'sine', 0.16, 0.22);
    this.playTone(1046.5, 0.8, 0.09, 'sine', 0.24, 0.18);
  }

  /** Gentle cascading harp when generator fills empty cells */
  playSpawnWave(count: number, hasCrit: boolean): void {
    const steps = Math.min(count, 6);
    for (let i = 0; i < steps; i++) {
      const f = PENTATONIC_HZ[Math.min(i + 2, PENTATONIC_HZ.length - 1)];
      this.playTone(f, 0.22, 0.075, 'sine', i * 0.042, 0.18);
    }
    if (hasCrit) {
      this.playTone(1174.66, 0.52, 0.1, 'triangle', steps * 0.042 + 0.03, 0.2);
    }
  }

  /** Soft wooden knock when board is full */
  playBoardFull(): void {
    this.playTone(220, 0.14, 0.08, 'triangle', 0, 0.05);
    this.playTone(185, 0.16, 0.06, 'triangle', 0.07, 0.05);
  }

  /** Subtle tactile tap */
  playTap(): void {
    this.playTone(440, 0.09, 0.05, 'sine', 0, 0.08);
  }

  /** Unlock cell / pocket shimmer */
  playUnlock(): void {
    this.playTone(392.0, 0.35, 0.09, 'sine', 0, 0.22);
    this.playTone(587.33, 0.42, 0.1, 'sine', 0.07, 0.22);
    this.playTone(783.99, 0.5, 0.09, 'sine', 0.14, 0.18);
  }

  /** Music-box arpeggio for achievement completion / claim */
  playAchievement(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, 0.55, 0.085, 'sine', i * 0.065, 0.25);
    });
  }

  /** Gentle muted downward hush when deleting an item */
  playDelete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, start);
    osc.frequency.exponentialRampToValueAtTime(160, start + 0.24);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.28);
  }

  /** Soft swap sound */
  playSwap(): void {
    this.playTone(392, 0.11, 0.05, 'sine', 0, 0.1);
    this.playTone(493.88, 0.12, 0.045, 'sine', 0.045, 0.1);
  }
}

export const soundEngine = new CozySoundEngine();
