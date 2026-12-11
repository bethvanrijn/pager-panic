import { shifts } from "./content.js";
// Short synthesized cues and an original minor-key shift pulse.
export class CabinetAudio {
  constructor() {
    this.muted = false;
    this.step = 0;
    this.next = 0;
    this.lastShot = 0;
    this.lastHit = 0;
    this.lastHurt = -1;
    this.lastEnemy = -1;
  }
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.45;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    } catch {
      /* Play remains available without Web Audio. */
    }
  }
  mute(v) {
    this.muted = v;
    if (this.master)
      this.master.gain.setTargetAtTime(
        v ? 0 : 0.45,
        this.ctx.currentTime,
        0.02,
      );
  }
  tone(freq, dur, type = "triangle", amp = 0.09, delay = 0, end = freq) {
    if (!this.ctx || this.muted || this.ctx.state !== "running") return;
    const c = this.ctx,
      t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.01);
  }
  play(name) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    if (name === "shot") {
      if (t - this.lastShot > 0.11) {
        this.tone(460, 0.065, "triangle", 0.045, 0, 160);
        this.lastShot = t;
      }
    } else if (name === "enemy") {
      if (t - this.lastEnemy > 0.18) {
        this.tone(185, 0.083, "sawtooth", 0.035, 0, 330);
        this.lastEnemy = t;
      }
    } else if (name === "hit") {
      if (t - this.lastHit > 0.09) {
        this.tone(150, 0.065, "square", 0.025, 0, 55);
        this.lastHit = t;
      }
    } else if (name === "reward" || name === "win") {
      (name === "win"
        ? [262, 330, 392, 523, 659, 784]
        : [392, 494, 587, 784]
      ).forEach((f, i) => this.tone(f, 0.15, "triangle", 0.17, i * 0.065));
    } else if (name === "boom") {
      this.tone(130, 0.32, "sawtooth", 0.13, 0, 24);
      this.tone(280, 0.16, "triangle", 0.09, 0.06, 55);
    } else if (name === "hurt" || name === "lose") {
      if (t - this.lastHurt > 0.16) {
        this.tone(200, 0.23, "sawtooth", 0.08, 0, 52);
        this.lastHurt = t;
      }
    } else if (name === "warn") {
      this.tone(233, 0.13, "square", 0.05);
      this.tone(233, 0.13, "square", 0.05, 0.23);
    } else this.tone(570, 0.12, "triangle", 0.1, 0, 800);
  }
  music(dt, chapter, boss) {
    this.next -= dt;
    if (this.next > 0) return;
    this.next = boss ? 0.215 : 0.29;
    const phrase = [0, 7, 12, 7, 3, 10, 7, 3, 0, 7, 12, 14, 10, 7, 3, 7],
      i = this.step++ % 16;
    const root = shifts[chapter].root;
    this.tone(root * 2 ** (phrase[i] / 12), 0.16, "triangle", 0.048);
    if (i % 4 === 0) this.tone(root / 2, 0.24, "sine", 0.12);
  }
}
