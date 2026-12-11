import {
  FRONT,
  LIMIT,
  CREW_CAP,
  clamp,
  rng,
  shifts,
  enemies,
  upgrades,
} from "./content.js";
import { addEnemy, spawnBoss, spawnWave, crate, dropPair } from "./waves.js";

class ShotPool {
  constructor(max) {
    this.max = max;
    this.active = [];
    this.free = [];
  }
  add(data) {
    if (this.active.length >= this.max) return;
    this.active.push(Object.assign(this.free.pop() || {}, data));
  }
  sweep() {
    let w = 0;
    for (const p of this.active) {
      if (p.dead) this.free.push(p);
      else this.active[w++] = p;
    }
    this.active.length = w;
  }
  clear() {
    this.free.push(...this.active);
    this.active.length = 0;
  }
}
const kinds = {
  hire: "dev",
  ai: "agent",
  guard: "guard",
  rover: "rover",
  oracle: "oracle",
};
export class ShiftRun {
  constructor({ chapter = 0, seed = Date.now(), emit = () => {} } = {}) {
    this.random = rng(seed);
    this.emit = emit;
    this.lap = 0;
    this.score = 0;
    this.kills = 0;
    this.opened = 0;
    this.lost = 0;
    this.bosses = 0;
    this.peak = 1;
    this.elapsed = 0;
    this.id = 1;
    this.x = 0;
    this.aim = 0;
    this.direction = 0;
    this.invul = 0;
    this.integrity = 100;
    this.shield = 0;
    this.power = 1;
    this.rate = 1;
    this.speed = 1;
    this.pierce = 0;
    this.splash = 0;
    this.crit = 0;
    this.side = 0;
    this.regen = 0;
    this.learn = 0;
    this.crew = [];
    this.shots = new ShotPool(950);
    this.targets = [];
    this.strikes = [];
    this.grid = Array.from({ length: 14 * 16 }, () => []);
    this.recruit("nell", 1);
    if (chapter > 0) {
      this.recruit("dev", chapter * 5);
      this.recruit("agent", chapter * 2);
      this.power += chapter * 0.6;
      this.rate += chapter * 0.15;
    }
    this.startChapter(chapter);
  }
  get level() {
    return shifts[this.chapter];
  }
  startChapter(ch) {
    this.chapter = ch;
    this.time = 0;
    this.waveNo = 0;
    this.dropNo = 0;
    this.waveIn = 1.1;
    this.dropIn = 5.4;
    this.boss = null;
    this.nextShift = 0;
    this.phase = "playing";
    this.targets.length = 0;
    this.strikes.length = 0;
    this.shots.clear();
    this.x = 0;
    this.aim = 0;
    this.direction = 0;
    if (ch === 0 && !this.lap) {
      crate(this, "hire", 0, 171, 3);
      for (let i = 0; i < 3; i++) {
        addEnemy(this, "kid", -106 + i * 16, 92 - i * 14);
        addEnemy(this, "drone", 100 + i * 17, 45 - i * 12);
      }
    } else {
      crate(this, ch === 1 ? "ai" : "oracle", 0, 105, 4 + ch * 2);
    }
    this.emit("chapter", { chapter: ch, text: this.level.name });
  }
  overtime() {
    if (this.phase !== "victory") return;
    this.lap++;
    this.integrity = Math.min(100, this.integrity + 35);
    this.startChapter(0);
  }
  layout() {
    const cols = Math.min(15, Math.ceil(Math.sqrt(this.crew.length) * 1.55));
    for (let i = 0; i < this.crew.length; i++) {
      const row = Math.floor(i / cols),
        len = Math.min(cols, this.crew.length - row * cols);
      const col = i % cols;
      this.crew[i].dx = (col - (len - 1) / 2) * 14.3;
      this.crew[i].dy = row * 8.5 + Math.abs(col - (len - 1) / 2) * 1.25;
    }
    this.half = (Math.min(cols, this.crew.length) - 1) * 7.15;
  }
  recruit(kind, n) {
    for (let i = 0; i < n && this.crew.length < CREW_CAP; i++)
      this.crew.push({
        kind,
        cd: this.random() * 0.22,
        dx: 0,
        dy: 0,
        anim: this.random() * 4,
      });
    this.peak = Math.max(this.peak, this.crew.length);
    this.layout();
  }
  reward(key) {
    const [, desc, type, n] = upgrades[key];
    this.opened++;
    this.score += 100;
    if (kinds[type]) this.recruit(kinds[type], n);
    else if (type === "double") {
      const old = this.crew.map((p) => (p.kind === "nell" ? "dev" : p.kind));
      for (const kind of old) {
        if (this.crew.length >= CREW_CAP) break;
        this.recruit(kind, 1);
      }
    } else if (type === "repair")
      this.integrity = Math.min(100, this.integrity + n);
    else if (type === "purge") {
      for (const t of [...this.targets])
        if (t.type === "enemy" && !t.dead) this.damage(t, 1e4, false);
    } else if (type === "shield") this.shield = Math.min(15, this.shield + n);
    else
      this[type] = Math.min(
        {
          rate: 3.2,
          speed: 2.4,
          pierce: 4,
          splash: 3,
          crit: 0.8,
          side: 3,
          regen: 2,
          learn: 0.32,
          power: 22,
        }[type],
        this[type] + n,
      );
    this.emit("reward", {
      key,
      desc,
      text: upgrades[key][0],
      x: this.x,
      y: FRONT,
    });
  }
  damage(t, amount, crit) {
    if (t.dead || (t.type === "boss" && (t.y < 68 || t.guard > 0))) return;
    t.hp -= amount;
    t.flash = 0.09;
    this.emit("impact", { x: t.x, y: t.y, crit, amount, kind: t.type });
    if (t.type === "boss" && t.phase === 1 && t.hp <= t.max * 0.48) {
      t.hp = t.max * 0.48;
      t.phase = 2;
      t.guard = 1.5;
      t.attack = 0.05;
      this.emit("phase", { text: "Second phase" });
    }
    if (t.hp > 0) return;
    t.dead = true;
    if (t.type === "crate") {
      if (t.pair !== undefined)
        for (const other of this.targets)
          if (other.pair === t.pair) other.dead = true;
      this.reward(t.key);
      this.emit("burst", { x: t.x, y: t.y, kind: "gold" });
      return;
    }
    if (t.type === "boss") {
      this.bosses++;
      this.score += 1200 * (this.chapter + 1) * (this.lap + 1);
      this.emit("bossDown", {
        x: t.x,
        y: t.y,
        text: this.level.bossName,
        kind: t.kind,
        size: t.size,
      });
      this.phase = "clear";
      this.nextShift = 2.3;
      this.strikes.length = 0;
      return;
    }
    this.kills++;
    this.score += enemies[t.kind].points * (this.lap + 1);
    this.emit("burst", { x: t.x, y: t.y, kind: "enemy" });
    if (t.kind === "fork" && amount < 1000) {
      for (const offset of [-12, 12])
        addEnemy(
          this,
          "swarm",
          clamp(t.x + offset, -180, 180),
          t.y + 4,
          t.phase,
        );
    }
  }
  hurt(amount, contact) {
    if (contact && this.invul > 0) return;
    if (contact) this.invul = 0.37;
    let label = "Clock −" + amount;
    if (contact && this.shield > 0) {
      this.shield--;
      label = "Shield −1";
    } else if (contact && this.crew.length > 1) {
      this.crew.pop();
      this.lost++;
      this.layout();
      label = "Crew −1";
    } else this.integrity = Math.max(0, this.integrity - amount);
    this.emit("hurt", { x: this.x, y: FRONT, text: label, contact });
    if (this.integrity <= 0 && this.phase === "playing") {
      this.phase = "defeat";
      this.emit("defeat");
    }
  }
  volleys(dt) {
    let fired = false;
    for (const unit of this.crew) {
      unit.cd -= dt;
      if (unit.cd > 0) continue;
      const machine = ["agent", "rover", "oracle"].includes(unit.kind),
        x = this.x + unit.dx,
        y = FRONT + unit.dy - 14;
      unit.cd +=
        (unit.kind === "nell" ? 0.235 : machine ? 0.47 : 0.59) / this.rate;
      const crit = this.random() < this.crit;
      const dam =
        this.power *
        (crit ? 2.5 : 1) *
        (unit.kind === "oracle" ? 2 : unit.kind === "guard" ? 1.35 : 1);
      const spawn = (vx) =>
        this.shots.add({
          x,
          y,
          vx,
          vy: -420,
          dam,
          crit,
          penetrate: this.pierce + (unit.kind === "oracle" ? 1 : 0),
          dead: false,
          last: -1,
          homing: machine,
          kind: machine ? "ion" : "bolt",
        });
      spawn(0);
      if (this.side && (unit.kind === "nell" || unit.kind === "oracle")) {
        spawn(-28 * this.side);
        spawn(28 * this.side);
      }
      fired = true;
    }
    if (fired) this.emit("fire");
  }
  moveTargets(dt) {
    for (const t of this.targets) {
      if (t.dead) continue;
      t.age += dt;
      t.flash = Math.max(0, t.flash - dt);
      if (t.type === "boss") {
        this.moveBoss(t, dt);
        continue;
      }
      if (t.type === "crate") {
        t.y += dt * 32;
        if (t.y > FRONT + 20) t.dead = true;
        continue;
      }
      if (t.kind === "hacker")
        t.x = clamp(t.base + Math.sin(t.age * 1.7 + t.phase) * 34, -184, 184);
      if (t.kind === "wisp")
        t.x = clamp(t.base + Math.sin(t.age * 2.7 + t.phase) * 43, -184, 184);
      if (t.kind === "swarm")
        t.x = clamp(t.base + Math.sin(t.age * 1.65 + t.phase) * 22, -184, 184);
      if (t.kind === "drone" && t.y > 245)
        t.x += clamp(this.x - t.x, -14, 14) * dt;
      t.y +=
        dt *
        t.speed *
        (t.kind === "wisp" && Math.cos(t.age * 2.7 + t.phase) > 0.7 ? 1.32 : 1);
      const contact =
        t.y >= FRONT - 5 &&
        t.y < FRONT + 28 &&
        Math.abs(t.x - this.x) < this.half + t.r + 7;
      if (contact || t.y > 397) {
        t.dead = true;
        this.hurt(contact ? 7 : enemies[t.kind].breach, contact);
      }
      if (this.phase === "defeat") break;
    }
  }
  moveBoss(t, dt) {
    t.y = Math.min(97, t.y + dt * 53);
    t.x =
      Math.sin(t.age * (this.chapter === 1 ? 0.82 : 0.48)) *
      (this.chapter === 0 ? 85 : 112);
    t.guard = Math.max(0, t.guard - dt);
    if (t.y < 80) return;
    t.attack -= dt;
    if (t.attack <= 0) {
      t.stamp++;
      const windup = t.phase === 2 ? 0.94 : 1.28;
      const pos = clamp(
        this.x + (this.chapter === 1 ? Math.sin(t.stamp) * 16 : 0),
        -166,
        166,
      );
      const wide = this.chapter === 1 ? 41 : 33;
      this.strikes.push({
        x: pos,
        half: wide,
        remaining: windup,
        total: windup,
        hit: false,
      });
      if (this.chapter === 1 && t.phase === 2)
        this.strikes.push({
          x: clamp(pos + (pos > 0 ? -68 : 68), -164, 164),
          half: 30,
          remaining: windup + 0.42,
          total: windup + 0.42,
          hit: false,
        });
      if (this.chapter === 2 && t.phase === 2)
        this.strikes.push({
          x: pos < 0 ? 103 : -103,
          half: 36,
          remaining: windup,
          total: windup,
          hit: false,
        });
      this.emit("warn", { x: pos, y: FRONT });
      t.attack = t.phase === 2 ? 2.4 : 3.5;
    }
  }
  updateShots(dt) {
    for (const cell of this.grid) cell.length = 0;
    const cx = (x) => clamp(Math.floor((x + 224) / 32), 0, 13),
      cy = (y) => clamp(Math.floor((y + 64) / 32), 0, 15);
    for (const t of this.targets) {
      if (t.dead) continue;
      for (let x = cx(t.x - t.r); x <= cx(t.x + t.r); x++)
        for (let y = cy(t.y - t.r); y <= cy(t.y + t.r); y++)
          this.grid[x + y * 14].push(t);
    }
    for (const p of this.shots.active) {
      p.y += p.vy * dt;
      p.x += p.vx * dt;
      if (p.y < -33 || Math.abs(p.x) > 224) {
        p.dead = true;
        continue;
      }
      const bucket = this.grid[cx(p.x) + cy(p.y) * 14];
      for (const t of bucket) {
        if (
          t.dead ||
          p.last === t.id ||
          Math.abs(p.y - t.y) > t.r ||
          Math.abs(p.x - t.x) > t.r * (p.homing ? 1.18 : 1)
        )
          continue;
        this.damage(t, p.dam, p.crit);
        p.last = t.id;
        if (this.splash && t.type !== "crate")
          for (const a of bucket) {
            if (
              a !== t &&
              a.type === "enemy" &&
              !a.dead &&
              Math.hypot(a.x - t.x, a.y - t.y) < 26 + 5 * this.splash
            )
              this.damage(a, p.dam * 0.4, false);
          }
        if (p.penetrate-- <= 0) p.dead = true;
        break;
      }
      if (this.phase === "clear") break;
    }
    this.shots.sweep();
  }
  tick(dt) {
    if (this.phase === "clear") {
      this.nextShift -= dt;
      if (this.nextShift <= 0) {
        if (this.chapter === 2) {
          this.phase = "victory";
          this.emit("victory");
        } else {
          this.integrity = Math.min(100, this.integrity + 20);
          this.startChapter(this.chapter + 1);
        }
      }
      return;
    }
    if (this.phase !== "playing") return;
    this.elapsed += dt;
    this.time += dt;
    this.invul = Math.max(0, this.invul - dt);
    this.integrity = Math.min(100, this.integrity + this.regen * dt);
    this.power = Math.min(22, this.power + this.learn * dt);
    const edge = LIMIT - this.half,
      speed = 360 * this.speed;
    if (this.direction) this.aim = this.x + this.direction * speed * dt;
    this.aim = clamp(this.aim, -edge, edge);
    this.x += clamp(this.aim - this.x, -speed * dt, speed * dt);
    this.waveIn -= dt;
    this.dropIn -= dt;
    if (!this.boss && this.time >= this.level.at) spawnBoss(this);
    if (this.waveIn <= 0) {
      spawnWave(this, !!this.boss);
      this.waveIn = this.boss
        ? 5.9
        : Math.max(1.0, this.level.wave - this.lap * 0.12);
    }
    if (this.dropIn <= 0) {
      dropPair(this);
      this.dropIn = this.boss ? 10 : 8.5;
    }
    this.moveTargets(dt);
    if (this.phase === "defeat") return;
    for (const s of this.strikes) {
      s.remaining -= dt;
      if (!s.hit && s.remaining <= 0) {
        s.hit = true;
        if (Math.abs(this.x - s.x) <= s.half + 4) this.hurt(15, true);
        this.emit("stamp", { x: s.x, y: FRONT });
      }
    }
    this.strikes = this.strikes.filter((s) => s.remaining > -0.25);
    if (this.phase === "defeat") return;
    this.volleys(dt);
    this.updateShots(dt);
    this.targets = this.targets.filter((t) => !t.dead);
  }
}
