const MUTE_KEY = 'gk_arcade_muted_v1';

class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem(MUTE_KEY, mute ? '1' : '0');
    } catch {
      // ignore
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.06, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMove(player: 1 | 2 = 1) {
    this.playTone(player === 1 ? 520 : 410, 0.09, 'triangle', 0.055);
  }

  playDrop() {
    this.playTone(260, 0.11, 'sine', 0.07);
    this.playTone(180, 0.08, 'triangle', 0.04, 0.05);
  }

  playWin() {
    this.playTone(523.25, 0.14, 'triangle', 0.06, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.06, 0.09);
    this.playTone(783.99, 0.24, 'triangle', 0.07, 0.18);
  }

  playDraw() {
    this.playTone(330, 0.12, 'sine', 0.05, 0);
    this.playTone(311, 0.18, 'sine', 0.05, 0.1);
  }

  playError() {
    this.playTone(190, 0.12, 'sawtooth', 0.035);
  }

  playInvite() {
    this.playTone(587.33, 0.1, 'sine', 0.05, 0);
    this.playTone(880, 0.15, 'sine', 0.05, 0.09);
  }
}

export const arcadeSound = new ArcadeSoundEngine();
