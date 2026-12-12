import {
  FRONT,
  shifts,
  CORE_Y,
  CORE_RADIUS,
  weakPointX,
  clamp,
  upgrades,
} from "./content.js";

const loadImage = (url) =>
  new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Missing art: " + url));
    i.src = url;
  });
const paint = ["#ffc35c", "#ff7281", "#55ddc5"];
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.particles = [];
    this.spare = [];
    this.popups = [];
    this.shake = 0;
    this.flare = 0;
    this.clock = 0;
    this.lastNumber = -1;
    this.rings = [];
    this.wreck = null;
  }
  async load() {
    const [atlas, index, ...scenes] = await Promise.all([
      loadImage("/art/atlas.png"),
      fetch("/art/atlas.json").then((r) => r.json()),
      ...shifts.map((_, i) => loadImage("/art/shift-" + i + ".webp")),
    ]);
    this.atlas = atlas;
    this.index = index;
    this.scenes = scenes;
    const bright = document.createElement("canvas");
    bright.width = atlas.width;
    bright.height = atlas.height;
    const c = bright.getContext("2d");
    c.drawImage(atlas, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(255,223,185,.45)";
    c.fillRect(0, 0, bright.width, bright.height);
    this.lit = bright;
  }
  resize() {
    const b = this.canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const scale = Math.max(
      1,
      Math.min(1.5, Math.max(510 / b.height, 440 / b.width)),
    );
    this.w = this.canvas.width = Math.round(b.width * scale);
    this.h = this.canvas.height = Math.round(b.height * scale);
    this.unit = Math.min(this.w / 457, this.h / 355);
    this.ctx.imageSmoothingEnabled = false;
    this.backKey = "";
  }
  x(x, y) {
    return this.w / 2 + x * this.unit * (0.66 + (0.44 * y) / 405);
  }
  y(y) {
    return this.h * (0.16 + y * 0.00191);
  }
  laneFromScreen(clientX) {
    const r = this.canvas.getBoundingClientRect();
    return (
      (((clientX - r.left) * this.w) / r.width - this.w / 2) /
      (this.unit * (0.66 + (0.44 * FRONT) / 405))
    );
  }
  poly(points, fill) {
    const c = this.ctx;
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
  }
  slab(x1, x2, y1, y2, fill) {
    this.poly(
      [
        this.x(x1, y1),
        this.y(y1),
        this.x(x2, y1),
        this.y(y1),
        this.x(x2, y2),
        this.y(y2),
        this.x(x1, y2),
        this.y(y2),
      ],
      fill,
    );
  }
  base(ch) {
    const key = ch + "-" + this.w + "-" + this.h;
    if (this.backKey === key) return;
    const saved = this.ctx,
      buffer = document.createElement("canvas");
    buffer.width = this.w;
    buffer.height = this.h;
    const c = (this.ctx = buffer.getContext("2d"));
    c.imageSmoothingEnabled = false;
    const w = this.w,
      h = this.h,
      im = this.scenes[ch],
      pal = shifts[ch].palette;
    const scale = Math.max(w / im.width, h / im.height),
      iw = im.width * scale,
      ih = im.height * scale;
    c.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih);
    c.fillStyle = "rgba(20,16,30,.16)";
    c.fillRect(0, 0, w, h);
    // An elevated service bridge in front of the illustrated location.
    this.slab(-206, 206, -11, 456, "#161624");
    this.slab(-200, 200, -14, 450, pal[2]);
    this.slab(-196, 196, -14, 450, pal[0]);
    for (let i = 0; i < 5; i++)
      this.slab(
        -190 + i * 76,
        -115 + i * 76,
        -14,
        450,
        i % 2 ? pal[0] : pal[1],
      );
    // Recessed maintenance covers, corner rivets and slotted cable channels.
    for (let lane = 0; lane < 5; lane++)
      for (let j = 0; j < 9; j++) {
        const x = -185 + lane * 76,
          y = j * 52 - 13;
        this.slab(x, x + 65, y, y + 0.8, "#71637355");
        this.slab(x, x + 0.8, y, y + 45, "#71637355");
        this.slab(x + 65, x + 66, y + 1, y + 46, "#13172490");
        this.slab(x + 1, x + 66, y + 45, y + 46, "#13172490");
        for (const dx of [4, 58])
          for (const dy of [4, 41])
            this.slab(x + dx, x + dx + 1.4, y + dy, y + dy + 1.1, "#a49c9645");
        if ((lane + j) % 4 === 0)
          for (let k = 0; k < 5; k++)
            this.slab(
              x + 10 + k * 3,
              x + 11.5 + k * 3,
              y + 29,
              y + 35,
              "#15182488",
            );
      }
    for (let i = 0; i < 5; i++)
      this.slab(-191 + i * 76, -190 + i * 76, -15, 450, "#20202d");
    for (const side of [-1, 1]) {
      this.slab(side * 190, side * 193, -15, 450, pal[2]);
      this.slab(side * 201, side * 204, -15, 450, pal[0]);
      this.slab(side * 185, side * 186, -15, 450, pal[3]);
    }
    for (let i = 0; i < 90; i++) {
      const yy = ((i * 173) % 434) - 9,
        xx = ((i * 97) % 365) - 182;
      this.slab(xx, xx + 2 + (i % 8), yy, yy + 0.55, "rgba(228,211,186,.09)");
    }
    if (shifts[ch].boss === "worm" || shifts[ch].boss === "director") {
      for (const side of [-1, 1]) {
        for (let yy = 20; yy < 425; yy += 43) {
          const x = side * 166;
          if (shifts[ch].boss === "worm") {
            for (let i = 0; i < 4; i++)
              this.slab(
                x,
                x + side * (4 + 2 * i),
                yy + i * 2,
                yy + i * 2 + 1,
                pal[2],
              );
          } else {
            for (let i = -3; i <= 3; i++)
              this.slab(
                x + i * 2,
                x + i * 2 + 1,
                yy - 6 + Math.abs(i) * 1.7,
                yy + 6 - Math.abs(i) * 1.7,
                pal[2],
              );
          }
        }
      }
    }
    // Far gantry anchors the aisle to the skyline.
    this.slab(-205, 205, -18, -10, "#1b1b29");
    this.slab(-204, 204, -18, -16, pal[2]);
    for (let gx = -185; gx < 195; gx += 22)
      this.slab(gx, gx + 9, -15, -12, pal[3]);
    this.ctx = saved;
    this.background = buffer;
    this.backKey = key;
  }
  text(str, x, y, size, color = "#fff1cc", bg = false) {
    const c = this.ctx;
    c.font = "bold " + Math.round(size) + 'px "Plex",monospace';
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (bg) {
      const w = c.measureText(str).width + 10;
      c.fillStyle = "#1b1927";
      c.fillRect(
        Math.round(x - w / 2),
        Math.round(y - size * 0.7),
        Math.ceil(w),
        Math.ceil(size * 1.4),
      );
    }
    c.fillStyle = color;
    c.fillText(str, Math.round(x), Math.round(y));
  }
  sprite(kind, x, y, size, f = 0, hit = false) {
    const [sx, sy, sw, sh] = this.index[kind],
      s = Math.max(1, Math.round(size));
    this.ctx.drawImage(
      hit ? this.lit : this.atlas,
      sx + (f % 4) * sw,
      sy,
      sw,
      sh,
      Math.round(x - s / 2),
      Math.round(y - s / 2),
      s,
      s,
    );
  }
  shadow(x, y, w) {
    const c = this.ctx;
    c.fillStyle = "rgba(9,11,22,.43)";
    c.beginPath();
    c.ellipse(x, y, w * 0.31, w * 0.088, 0, 0, 7);
    c.fill();
  }
  sparks(x, y, n, color, big = false) {
    const count = this.quiet ? Math.ceil(n * 0.25) : n;
    for (let i = 0; i < count && this.particles.length < 230; i++) {
      const a = Math.random() * Math.PI * 2,
        s = (12 + Math.random() * 58) * (big ? 2 : 1);
      const p = this.spare.pop() || {};
      Object.assign(p, {
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 22,
        life: 0.15 + Math.random() * (big ? 0.65 : 0.3),
        size: big ? 2 + Math.random() * 3 : 1 + Math.random() * 2,
        c: color,
      });
      this.particles.push(p);
    }
  }
  popup(text, x, y, color) {
    if (this.popups.length < 9)
      this.popups.push({ text, x, y, color, life: 0.72 });
  }
  event(name, e = {}) {
    if (name === "impact") {
      if (this.particles.length < 95)
        this.sparks(e.x, e.y, 2, e.kind === "crate" ? paint[0] : "#ffd1af");
      if (
        (e.crit || e.kind === "boss") &&
        this.clock - this.lastNumber > 0.38
      ) {
        this.popup(
          (e.crit ? "× " : "−") + Math.ceil(e.amount),
          e.x + 8,
          e.y - 15,
          paint[0],
        );
        this.lastNumber = this.clock;
      }
    }
    if (name === "burst" && e.kind === "gold")
      this.rings.push({ x: e.x, y: e.y, life: 0.42, c: paint[0] });
    if (name === "burst")
      this.sparks(
        e.x,
        e.y,
        e.kind === "gold" ? 32 : 10,
        e.kind === "gold" ? paint[0] : paint[1],
        e.kind === "gold",
      );
    if (name === "reward") {
      this.rings.push({ x: e.x, y: e.y, life: 0.42, c: paint[2] });
      this.flare = 0.08;
      this.sparks(e.x, e.y, 28, paint[2], true);
    }
    if (name === "hurt") {
      this.shake = e.contact ? 2.4 : 1.1;
      this.popup(e.text, e.x, e.y - 23, "#ff98a0");
    }
    if (name === "stamp") this.shake = 2;
    if (name === "bossDown") {
      this.wreck = { ...e, age: 0, next: 0 };
      this.shake = 4;
      this.flare = 0.15;
      for (const [dx, dy] of [
        [0, 0],
        [-19, 12],
        [22, 9],
        [0, -16],
      ])
        this.sparks(e.x + dx, e.y + dy, 30, dx ? paint[0] : paint[1], true);
    }
    if (name === "chapter") {
      this.popups.length = 0;
      this.particles.length = 0;
      this.rings.length = 0;
      this.wreck = null;
    }
  }
  effects(dt) {
    this.clock += dt;
    this.shake = Math.max(0, this.shake - 12 * dt);
    this.flare = Math.max(0, this.flare - dt);
    this.rings = this.rings.filter((r) => (r.life -= dt) > 0);
    if (this.wreck) {
      const v = this.wreck;
      v.age += dt;
      v.next -= dt;
      if (v.next <= 0 && v.age < 1.25) {
        v.next = 0.22;
        const dx = Math.sin(v.age * 21) * 34;
        this.sparks(
          v.x + dx,
          v.y + v.age * 13,
          18,
          paint[v.age > 0.55 ? 1 : 0],
          true,
        );
      }
      if (v.age > 1.7) this.wreck = null;
    }
    let j = 0;
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) {
        this.spare.push(p);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      this.particles[j++] = p;
    }
    this.particles.length = j;
    this.popups = this.popups.filter((p) => {
      p.life -= dt;
      p.y -= dt * 28;
      return p.life > 0;
    });
  }
  draw(g) {
    if (!this.w || !this.atlas) return;
    const c = this.ctx,
      h = this.h,
      w = this.w,
      pal = g.level.palette,
      u = this.unit;
    this.base(g.chapter);
    c.save();
    if (this.shake && !this.quiet)
      c.translate(
        Math.round(Math.sin(this.clock * 58) * this.shake),
        Math.round(Math.cos(this.clock * 49) * this.shake),
      );
    c.drawImage(this.background, 0, 0);
    const offset = (g.elapsed * (this.quiet ? 0 : 19)) % 49;
    for (let y = -14 + offset; y < 450; y += 49) {
      this.slab(-194, 194, y, y + 1.4, "#232332");
      this.slab(-194, 194, y + 1.4, y + 2.1, pal[2]);
      for (const side of [-1, 1]) {
        this.slab(side * 196, side * 201, y + 4, y + 17, pal[3]);
        this.slab(side * 174, side * 181, y + 8, y + 10, pal[2]);
      }
      for (const lane of [-114, -38, 38, 114])
        this.slab(lane, lane + 1.35, y + 12, y + 20, pal[2]);
    }
    // The public clock remains at the player's end of the aisle.
    this.slab(-198, 198, 400, 407, "#171925");
    this.slab(-197, 197, 400, 401.5, "#77b7a7");
    const bx = w / 2,
      by = this.y(416),
      sz = clamp(u, 0.85, 1.4);
    c.fillStyle = "#151725";
    c.fillRect(bx - 37 * sz, by - 8 * sz, 74 * sz, 17 * sz);
    c.fillStyle = "#526465";
    c.fillRect(bx - 37 * sz, by - 9 * sz, 74 * sz, 2 * sz);
    this.text(
      "05:" +
        String(
          30 +
            Math.floor(
              (30 * (g.chapter + Math.min(0.99, g.time / g.level.at))) /
                shifts.length,
            ),
        ).padStart(2, "0"),
      bx,
      by,
      12 * sz,
      "#8ff8ca",
    );
    for (const s of g.strikes) {
      const a =
        s.remaining <= 0 ? 0.7 : 0.18 + 0.21 * (1 - s.remaining / s.total);
      this.slab(
        s.x - s.half,
        s.x + s.half,
        91,
        401,
        "rgba(255,83,112," + a + ")",
      );
      for (const edge of [s.x - s.half, s.x + s.half])
        this.slab(edge, edge + 1.6, 92, 400, "#ffc48a");
      for (let y = 110; y < 390; y += 29)
        this.slab(s.x - s.half, s.x + s.half, y, y + 2, "#a25661");
      this.text(
        s.beat ? String(s.beat) : s.echo ? "×2" : "!",
        this.x(s.x, 329),
        this.y(329),
        17 * sz,
        "#ffe3a7",
        true,
      );
    }
    const items = g.targets.filter((t) => t.y > -28).sort((a, b) => a.y - b.y);
    for (const t of items) {
      const x = this.x(t.x, t.y),
        y = this.y(t.y),
        s = t.size * u * (0.65 + t.y * 0.00105),
        f = Math.floor(t.age * (t.type === "boss" ? 5 : 7) + t.id) % 4;
      this.shadow(x, y + s * 0.34, s);
      if (t.type === "boss" && (t.guard > 0 || t.linked)) {
        c.strokeStyle = "#ffcb68";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(x, y, s * 0.49, s * 0.42, 0, 0, 7);
        c.stroke();
      }
      this.sprite(
        t.kind,
        x,
        y,
        s,
        f,
        t.flash > 0.055 &&
          (t.type !== "boss" || Math.floor(this.clock * 12) % 3 === 0),
      );
      if (t.marked) {
        this.sprite(
          "pencil-tag",
          x + s * 0.31,
          y + s * 0.22,
          clamp(s * 0.38, 13, 25),
        );
      }
      if (t.loosePaperAt !== undefined && t.age - t.loosePaperAt < 1.2) {
        const fall = this.quiet ? 0 : (t.age - t.loosePaperAt) * 19;
        this.sprite(
          "pencil-tag",
          this.x(t.x + 35, t.y),
          y + (7 + fall) * u,
          18 * u,
        );
      }
      if (t.echoIn > 0) {
        const ey = t.echoY + t.r * 0.52;
        c.strokeStyle = "#ff93c5";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(
          this.x(t.echoX, ey),
          this.y(ey),
          u * (4 + 8 * t.echoIn),
          0,
          Math.PI * 2,
        );
        c.stroke();
      }
      if (t.type === "boss" && !t.linked) {
        const xx = this.x(weakPointX(t), t.y),
          rr = 11 * u * (0.66 + (0.44 * t.y) / 405);
        c.strokeStyle = "#29182c";
        c.lineWidth = 4;
        c.strokeRect(xx - rr, y - rr, rr * 2, rr * 2);
        c.strokeStyle = "#ffcc68";
        c.lineWidth = 2;
        c.strokeRect(xx - rr, y - rr, rr * 2, rr * 2);
        c.fillStyle = "#ffebaa";
        c.fillRect(xx - 2, y - 2, 4, 4);
      }
      if (t.armed && t.fireIn <= 0.53 && t.y > 8 && t.y < 222) {
        const muzzle = y + s * 0.27,
          reach = clamp(u * 4, 3, 7);
        c.fillStyle = "#421632";
        c.fillRect(
          x - reach - 2,
          muzzle - reach - 2,
          reach * 2 + 4,
          reach * 2 + 4,
        );
        c.fillStyle = "#ff70c8";
        c.fillRect(x - reach, muzzle - 1, reach * 2, 3);
        c.fillStyle = "#fff0e5";
        c.fillRect(x - 1, muzzle - reach, 3, reach * 2);
      }
      if (t.type === "relay") {
        this.text(
          t.linked ? "SHIELD LINK" : "UPLINK " + Math.ceil(t.upload) + "s",
          x,
          y - s * 0.51,
          clamp(u * 9.5, 9, 15),
          "#ffb5e1",
          true,
        );
        const bw = s * 0.68;
        c.fillStyle = "#351e32";
        c.fillRect(x - bw / 2, y + s * 0.36, bw, 4);
        c.fillStyle = "#ff79be";
        c.fillRect(x - bw / 2, y + s * 0.36, (bw * t.hp) / t.max, 3);
        if (t.linked && g.boss) {
          c.save();
          c.strokeStyle = "#f3a458";
          c.globalAlpha = 0.68;
          c.setLineDash([4, 5]);
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(x, y - s * 0.25);
          c.lineTo(this.x(g.boss.x, g.boss.y), this.y(g.boss.y));
          c.stroke();
          c.restore();
        }
      }
      if (t.type === "crate") {
        this.text(
          String(Math.ceil(t.hp)),
          x - 2,
          y + s * 0.072,
          clamp(s * 0.24, 11, 20),
          "#fff0b8",
          true,
        );
        this.text(
          upgrades[t.key][0],
          x,
          y - s * 0.43,
          clamp(u * 10, 10, 16),
          "#ffd577",
          true,
        );
      } else if (t.type === "enemy" && (t.max > 8 || t.hp < t.max)) {
        const bar = Math.max(12, s * 0.47);
        c.fillStyle = "#25192b";
        c.fillRect(x - bar / 2, y - s * 0.45, bar, 3);
        c.fillStyle = "#ff7888";
        c.fillRect(
          x - bar / 2,
          y - s * 0.45,
          bar * Math.max(0, t.hp / t.max),
          2,
        );
      }
    }
    if (this.wreck) {
      const v = this.wreck,
        s = v.size * u * 0.76;
      c.save();
      c.globalAlpha = Math.max(0, 1 - v.age * 0.75);
      c.translate(this.x(v.x, v.y), this.y(v.y + v.age * 10));
      if (!this.quiet) c.rotate(v.age * 0.18);
      this.sprite(v.kind, 0, 0, s, 0);
      c.restore();
    }
    for (const p of g.shots.active) {
      const x = this.x(p.x, p.y),
        y = this.y(p.y),
        q = Math.max(1, Math.round(u * (p.crit ? 2 : 1.3)));
      c.fillStyle = p.kind === "ion" ? "#54dabd" : "#ffa752";
      c.fillRect(x - q, y, q * 2, (p.kind === "ion" ? 8 : 10) * u);
      c.fillStyle = p.kind === "ion" ? "#cefbe4" : "#ffedbb";
      c.fillRect(x - q, y - u, q, 5 * u);
    }
    const px = this.x(g.x, FRONT),
      py = this.y(FRONT),
      ring = (g.half + 16) * u;
    if (g.shield) {
      c.strokeStyle = "#6ce4d3";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(px, py + 11 * u, ring, 13 * u, 0, 0, 7);
      c.stroke();
    }
    for (const member of g.crew) {
      const y = FRONT + member.dy,
        x = this.x(g.x + member.dx, y),
        yy = this.y(y),
        size = (member.kind === "nell" ? 37 : 31) * u;
      this.shadow(x, yy + size * 0.35, size);
      this.sprite(
        member.kind,
        x,
        yy,
        size,
        Math.floor(this.clock * 7 + member.anim) % 4,
        g.invul > 0.25,
      );
    }
    for (const r of this.rings) {
      const radius = (1 - r.life / 0.42) * 32 * u + 5;
      c.strokeStyle = r.c;
      c.globalAlpha = r.life / 0.42;
      c.lineWidth = Math.max(1, u * 1.6);
      c.beginPath();
      c.ellipse(this.x(r.x, r.y), this.y(r.y), radius, radius * 0.62, 0, 0, 7);
      c.stroke();
    }
    for (const p of this.particles) {
      c.globalAlpha = clamp(p.life * 5, 0, 1);
      c.fillStyle = p.c;
      c.fillRect(this.x(p.x, p.y), this.y(p.y), p.size * u, p.size * u);
    }
    c.globalAlpha = 1;
    // Hostile rounds sit above the formation and effects, even at maximum crew.
    for (const p of g.hostileShots.active) {
      const xx = Math.round(this.x(p.x, p.y)),
        yy = Math.round(this.y(p.y));
      const r = Math.max(
        3,
        Math.round((p.r + 1) * u * (0.8 + (0.2 * p.y) / CORE_Y)),
      );
      this.poly(
        [xx, yy - r - 2, xx + r + 2, yy, xx, yy + r + 2, xx - r - 2, yy],
        "#3b1236",
      );
      this.poly(
        [xx, yy - r, xx + r, yy, xx, yy + r, xx - r, yy],
        p.heavy ? "#ff329d" : "#ff64ca",
      );
      const core = Math.max(2, Math.round(r * 0.65));
      c.fillStyle = "#fff1ec";
      c.fillRect(xx - core / 2, yy - core / 2, core, core);
    }
    const cx = this.x(g.x, CORE_Y),
      cy = this.y(CORE_Y),
      cr = Math.max(4, CORE_RADIUS * u);
    this.poly(
      [cx, cy - cr - 2, cx + cr + 2, cy, cx, cy + cr + 2, cx - cr - 2, cy],
      "#10172b",
    );
    this.poly(
      [cx, cy - cr, cx + cr, cy, cx, cy + cr, cx - cr, cy],
      g.coreGrace > 0 ? "#ffcb79" : "#87fff2",
    );
    c.fillStyle = "#fff8e1";
    c.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    for (const p of this.popups)
      this.text(
        p.text,
        this.x(p.x, p.y),
        this.y(p.y),
        clamp(u * 12, 11, 18),
        p.color,
        true,
      );
    if (this.flare && !this.quiet) {
      c.fillStyle = "rgba(255,211,127," + this.flare * 0.55 + ")";
      c.fillRect(0, 0, w, h);
    }
    c.restore();
  }
}
