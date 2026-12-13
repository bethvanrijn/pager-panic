import {
  FRONT,
  LIMIT,
  CREW_CAP,
  clamp,
  rng,
  shifts,
  survivalRoutes,
  SURVIVAL_WAVE_SECONDS,
  enemies,
  upgrades,
  weakPointX,
} from "./content.js";
import {
  addEnemy,
  spawnBoss,
  spawnWave,
  crate,
  dropPair,
  addRelay,
  incident,
  echoStrike,
  carrierSweep,
} from "./waves.js";

import {
  ShotPool,
  enemyVolley,
  bossVolley,
  replayFan,
  curtain,
  advanceFire,
} from "./fire.js";
import { advanceAssault, resolvePressure } from "./assault.js";

const kinds = {
  hire: "dev",
  ai: "agent",
  guard: "guard",
  rover: "rover",
  oracle: "oracle",
};
export class ShiftRun {
  constructor({
    chapter = 0,
    mode = "campaign",
    story = false,
    seed = Date.now(),
    emit = () => {},
  } = {}) {
    this.mode = mode;
    this.story = story;
    this.survivalWave = mode === "survival" ? 1 : 0;
    this.random = rng(seed);
    this.emit = emit;
    this.lap = 0;
    this.score = 0;
    this.shiftStarts = [];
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
    this.coreGrace = 0;
    this.coreHits = 0;
    this.hostileFired = 0;
    this.relaysCut = 0;
    this.assaults = 0;
    this.assaultLoss = 0;
    this.assaultDamage = 0;
    this.sinceHurt = 0;
    this.velocity = 0;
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
    this.hostileShots = new ShotPool(180);
    this.targets = [];
    this.strikes = [];
    this.grid = Array.from({ length: 14 * 16 }, () => []);
    this.recruit("nell", 1);
    if (mode === "survival") {
      this.recruit("guard", 2);
      this.recruit("agent", 2);
      this.pierce = 1;
    }
    if (chapter > 0) {
      this.recruit("dev", chapter * 5);
      this.recruit("agent", chapter * 2);
      this.power += chapter * 0.6;
      this.rate += chapter * 0.15;
      if (chapter >= 3) {
        // Direct starts get a working late-game build, including crowd control.
        this.recruit("rover", 8);
        this.recruit("oracle", 4);
        this.pierce = 2;
        this.splash = 1;
        this.regen = 0.5;
        this.shield = 2;
      }
    }
    this.startChapter(chapter);
  }
  get level() {
    return (this.mode === "survival" ? survivalRoutes : shifts)[this.chapter];
  }
  get leg() {
    return this.level.legs[this.legIndex];
  }
  startChapter(ch) {
    this.chapter = ch;
    this.shiftStarts[ch] = this.score;
    this.time = 0;
    this.assault = null;
    this.assaultNo = 0;
    this.legIndex = 0;
    this.incidentNo = 0;
    this.incidentIn = 6;
    this.velocity = 0;
    this.coreGrace = 0;
    this.hostileShots.clear();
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
      crate(this, "hire", 0, 171, 3, true);
      for (let i = 0; i < 3; i++) {
        addEnemy(this, "kid", -106 + i * 16, 92 - i * 14, 0, i === 0);
        addEnemy(this, "drone", 100 + i * 17, 45 - i * 12, 0, i === 1);
      }
    } else {
      crate(this, ch === 1 ? "ai" : "oracle", 0, 105, 4 + ch * 2, true);
    }
    this.emit("chapter", {
      chapter: ch,
      text: this.level.name,
      mode: this.mode,
      wave: this.survivalWave,
    });
  }
  nextChapter() {
    if (this.phase !== "intermission") return;
    this.integrity = Math.min(100, this.integrity + 14);
    this.startChapter(this.chapter + 1);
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
      this.hostileShots.clear();
      for (const t of [...this.targets])
        if (t.type === "enemy" && !t.dead) this.damage(t, 1e4, false);
    } else if (type === "shield") this.shield = Math.min(6, this.shield + n);
    else
      this[type] = Math.min(
        {
          rate: 2.65,
          speed: 2.4,
          pierce: 4,
          splash: 3,
          crit: 0.8,
          side: 3,
          regen: 0.9,
          learn: 0.085,
          power: 7,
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
    if (t.dead || (t.type === "boss" && (t.y < 68 || t.linked || t.guard > 0)))
      return;
    t.hp -= amount;
    t.flash = 0.09;
    this.emit("impact", { x: t.x, y: t.y, crit, amount, kind: t.type });
    if (t.type === "boss") {
      const threshold =
        t.phase === 1
          ? 0.55
          : this.level.threePhases && t.phase === 2
            ? 0.24
            : 0;
      if (threshold && t.hp <= t.max * threshold) {
        t.hp = t.max * threshold;
        t.phase++;
        t.guard = 0.6;
        t.attack = 0.35;
        t.fireIn = 0.65;
        t.linked = true;
        const lanes = this.chapter === 0 ? [t.x > 0 ? -112 : 112] : [-118, 118];
        for (const x of lanes) addRelay(this, x, true);
        this.emit("phase", { text: "Cut the shield relays" });
      }
    }
    if (t.hp > 0) return;
    t.dead = true;
    if (t.type === "relay") {
      this.relaysCut++;
      this.score += 250 * (this.lap + 1);
      this.emit("burst", { x: t.x, y: t.y, kind: "enemy" });
      if (
        t.linked &&
        !this.targets.some((a) => a.type === "relay" && a.linked && !a.dead)
      ) {
        this.boss.linked = false;
        this.emit("exposed");
      }
      return;
    }
    if (t.type === "crate") {
      if (t.pair !== undefined)
        for (const other of this.targets)
          if (other.pair === t.pair) other.dead = true;
      this.reward(t.key);
      if (t.marked) this.emit("packing");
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
      this.hostileShots.clear();
      return;
    }
    if (t.assault) {
      this.assault.remaining--;
      this.assault.stopped++;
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
  hitCore(amount) {
    if (this.coreGrace > 0) return;
    this.coreGrace = 0.82;
    this.coreHits++;
    this.sinceHurt = 0;
    if (this.shield > 0) {
      this.shield--;
      this.emit("hurt", {
        x: this.x,
        y: FRONT,
        text: "Shield −1",
        contact: true,
      });
      return;
    }
    const lost = Math.min(
      this.crew.length - 1,
      Math.ceil(this.crew.length * 0.07),
    );
    if (lost) {
      this.crew.length -= lost;
      this.lost += lost;
      this.layout();
    }
    this.hurt(amount, false, lost ? "Crew −" + lost : "");
  }
  hurt(amount, contact, extra = "") {
    if (contact && this.invul > 0) return;
    this.sinceHurt = 0;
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
    this.emit("hurt", {
      x: this.x,
      y: FRONT,
      text: extra ? label + " · " + extra : label,
      contact,
    });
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
      if (t.type === "relay") {
        t.y = Math.min(137, t.y + dt * 58);
        if (t.y > 67) {
          this.arm(t, dt, 2.55);
          if (!t.linked) {
            t.upload -= dt;
            if (t.upload <= 0) {
              t.dead = true;
              this.emit("upload", { x: t.x, y: t.y });
              this.hurt(12 + this.chapter * 2, false);
            }
          }
        }
        if (this.phase === "defeat") return;
        continue;
      }
      if (t.type === "crate") {
        t.y += dt * 32;
        if (t.y > FRONT + 20) t.dead = true;
        continue;
      }
      if (t.assault) {
        if (t.flankTarget !== undefined && t.age < 1.4) {
          t.x += clamp(t.flankTarget - t.x, -126 * dt, 126 * dt);
        } else t.x = clamp(t.x + t.drift * t.speed * dt, -182, 182);
        t.y += t.speed * dt * (t.y > 215 ? 1.25 : 1);
        if (t.armed && t.y > 15 && t.y < 190) this.arm(t, dt, 3.5);
        const contact =
          t.y >= FRONT - 5 &&
          t.y < FRONT + 24 &&
          Math.abs(t.x - this.x) < this.half + t.r + 7;
        if (contact || t.y > 397) {
          t.dead = true;
          this.assault.remaining--;
          if (contact) this.assault.contact += t.weight;
          else this.assault.leaks += t.weight;
        }
        continue;
      }
      if (t.kind === "wing") {
        t.x = t.base - Math.sign(t.base) * t.age * 97;
        if (t.x * Math.sign(t.base) < -207) {
          t.dead = true;
          continue;
        }
      }
      if (t.kind === "hacker")
        t.x = clamp(t.base + Math.sin(t.age * 1.7 + t.phase) * 34, -184, 184);
      if (t.kind === "wisp")
        t.x = clamp(t.base + Math.sin(t.age * 2.7 + t.phase) * 43, -184, 184);
      if (t.kind === "swarm")
        t.x = clamp(t.base + Math.sin(t.age * 1.65 + t.phase) * 22, -184, 184);
      if (t.kind === "drone" && t.y > 245)
        t.x += clamp(this.x - t.x, -14, 14) * dt;
      if (t.kind === "chime")
        t.x = clamp(
          t.base + Math.tanh(3 * Math.sin(t.age * 1.7 + t.phase)) * 34,
          -181,
          181,
        );
      if (t.kind === "spool" && t.y > 80) {
        // Spool up at depth, then release the accumulated slack in one dive.
        const cycle = (t.age + t.phase) % 2.4;
        t.y += dt * t.speed * (cycle < 1.35 ? -0.76 : 1.1);
      }
      t.y +=
        dt *
        t.speed *
        (t.kind === "wisp" && Math.cos(t.age * 2.7 + t.phase) > 0.7 ? 1.32 : 1);
      if (t.armed && Math.abs(t.x) <= 180 && t.y > 8 && t.y < 222)
        this.arm(
          t,
          dt,
          t.kind === "wing" ? 1.38 : t.kind === "tank" ? 2.85 : 3.95,
        );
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
  arm(t, dt, reload) {
    t.fireIn -= dt;
    if (t.fireIn <= 0) {
      enemyVolley(this, t);
      t.fireIn = reload / (1 + Math.min(0.5, this.lap * 0.07));
    }
  }
  moveBoss(t, dt) {
    t.y = Math.min(97, t.y + dt * 53);
    t.x =
      Math.sin(t.age * (this.chapter === 1 ? 0.82 : 0.48)) *
      (this.chapter === 0 ? 85 : 112);
    t.guard = Math.max(0, t.guard - dt);
    if (t.y < 80) return;
    if (t.echoIn > 0) {
      t.echoIn -= dt;
      if (t.echoIn <= 0) replayFan(this, t);
    }
    t.fireIn -= dt;
    if (t.fireIn <= 0) {
      t.volley++;
      bossVolley(this, t);
      t.fireIn =
        (t.phase === 1 ? 1.82 : t.phase === 2 ? 1.38 : 1.13) /
        (1 + Math.min(0.45, this.lap * 0.07));
    }
    t.attack -= dt;
    if (t.attack <= 0) {
      t.stamp++;
      if (t.kind === "worm" || t.kind === "director") {
        if (t.kind === "worm") echoStrike(this);
        else carrierSweep(this, t.stamp % 2 ? 1 : -1);
        t.attack = t.phase === 1 ? 5.7 : 4.6;
        return;
      }
      const windup = t.phase >= 2 ? 1.04 : 1.28;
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
      if (this.chapter === 2 && t.phase >= 2)
        this.strikes.push({
          x: pos < 0 ? 103 : -103,
          half: 36,
          remaining: windup,
          total: windup,
          hit: false,
        });
      this.emit("warn", { x: pos, y: FRONT });
      t.attack = t.phase >= 2 ? 3.3 : 4.6;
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
        if (t.type !== "boss" || Math.abs(p.x - weakPointX(t)) < 12) {
          this.damage(
            t,
            t.type === "boss" ? Math.min(p.dam, p.crit ? 6 : 4) : p.dam,
            p.crit,
          );
        }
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
        if (this.mode === "survival") {
          const next = (this.chapter + 1) % survivalRoutes.length;
          if (next === 0) this.lap++;
          this.integrity = Math.min(100, this.integrity + 10);
          this.startChapter(next);
        } else if (this.chapter === shifts.length - 1) {
          this.phase = "victory";
          this.emit("victory");
        } else {
          this.phase = "intermission";
          if (this.story && !this.lap)
            this.emit("intermission", { chapter: this.chapter });
          else this.nextChapter();
        }
      }
      return;
    }
    if (this.phase !== "playing") return;
    this.elapsed += dt;
    this.time += dt;
    if (this.mode === "survival") {
      const wave = 1 + Math.floor(this.elapsed / SURVIVAL_WAVE_SECONDS);
      if (wave !== this.survivalWave) {
        this.survivalWave = wave;
        this.emit("survivalWave", { wave });
      }
    }
    this.invul = Math.max(0, this.invul - dt);
    this.coreGrace = Math.max(0, this.coreGrace - dt);
    this.sinceHurt += dt;
    if (this.sinceHurt > 5)
      this.integrity = Math.min(100, this.integrity + this.regen * dt);
    this.power = Math.min(7, this.power + this.learn * dt);
    const edge = LIMIT - this.half,
      speed = 360 * this.speed;
    if (this.direction) this.aim = this.x + this.direction * speed * dt;
    this.aim = clamp(this.aim, -edge, edge);
    const oldX = this.x;
    this.x += clamp(this.aim - this.x, -speed * dt, speed * dt);
    this.velocity = (this.x - oldX) / dt;
    const nextLeg = this.level.legs[this.legIndex + 1];
    if (nextLeg && this.time >= nextLeg.at) {
      this.legIndex++;
      this.incidentIn = 2.4;
      this.incidentNo = 0;
      this.emit("leg", { name: this.leg.name, index: this.legIndex });
    }
    this.waveIn -= dt;
    this.dropIn -= dt;
    if (!this.boss) advanceAssault(this, dt);
    if (!this.boss && !this.assault && this.time >= this.level.at)
      spawnBoss(this);
    if (!this.boss && !this.assault && this.leg.incident !== "none") {
      this.incidentIn -= dt;
      if (this.incidentIn <= 0) {
        incident(this);
        this.incidentIn = Math.max(
          5,
          11.5 - this.chapter * 1.2 - this.survivalWave * 0.18,
        );
      }
    }
    if (!this.assault && this.waveIn <= 0) {
      spawnWave(this, !!this.boss);
      const interval = this.boss
        ? 4.9
        : Math.max(
            1.0,
            this.level.wave - this.legIndex * 0.12 - this.lap * 0.12,
          );
      this.waveIn = interval / (1 + Math.min(1.75, this.survivalWave * 0.042));
    }
    if (!this.assault && this.dropIn <= 0) {
      dropPair(this);
      this.dropIn =
        this.mode === "survival"
          ? 7.5
          : this.boss
            ? 14
            : this.dropNo <= 2
              ? 9
              : 12.5;
    }
    this.moveTargets(dt);
    if (this.phase === "defeat") return;
    resolvePressure(this, dt);
    if (this.phase === "defeat") return;
    for (const s of this.strikes) {
      s.remaining -= dt;
      if (!s.hit && s.remaining <= 0) {
        s.hit = true;
        if (Math.abs(this.x - s.x) <= s.half + 4) this.hitCore(18);
        this.emit("stamp", { x: s.x, y: FRONT });
        if (s.echo) {
          s.echo = false;
          s.hit = false;
          s.beat = 2;
          s.remaining = s.total = 0.82;
        }
      }
    }
    this.strikes = this.strikes.filter((s) => s.remaining > -0.25);
    if (this.phase === "defeat") return;
    advanceFire(this, dt);
    if (this.phase === "defeat") return;
    this.volleys(dt);
    this.updateShots(dt);
    this.targets = this.targets.filter((t) => !t.dead);
  }
}
