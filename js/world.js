'use strict';
/* LULL — the physical world and the child who walks through it.
   No DOM in here: the same code runs in the browser and in the headless play-through test. */
{
  const { abs, min, max, sign, sin, cos, hypot, floor } = Math, { clamp, lerp, damp, approach, smooth } = G;
  const GRAV = 1500;

  class World {
    constructor() {
      this.pts = []; this.cpts = null; this.solids = []; this.lines = []; this.ents = []; this.waters = []; this.decor = []; this.trigs = []; this.cps = []; this.sig = {};
      this.covers = []; this.winds = []; this.darks = []; this.camZones = []; this.ice = []; this.grass = []; this.beats = []; this.hints = []; this.surfZones = [];
      this.t = 0; this.rects = []; this.allLines = []; this.lights = []; this.parts = []; this.sfx = []; this.grav = 1; this.speedK = 1; this.shake = 0; this.dark = 0; this.cpI = -1; this.x0 = -1e9; this.x1 = 1e9; this.killY = 1500;
      this.boats = 0; this.msg = []; this.buoy = false; this.humOn = true; this.surface = 'grass';
    }
    seal() { this.px = Float64Array.from(this.pts, p => p[0]); }
    h(x) { return this.poly(this.pts, this.px, x); }
    poly(p, px, x) {
      let lo = 0, hi = p.length - 1; if (x <= px[0]) return p[0][1]; if (x >= px[hi]) return p[hi][1];
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (px[m] <= x) lo = m; else hi = m; }
      const a = p[lo], b = p[hi], d = b[0] - a[0]; return d < 1e-6 ? b[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / d;
    }
    base(x) { // slow average altitude, so distant scenery follows the land
      const f = i => { const b = this._b || (this._b = {}); if (b[i] === undefined) { const a = []; for (let k = -7; k <= 7; k++) a.push(this.h(i * 80 + k * 130)); a.sort((p, q) => p - q); let s = 0; for (let k = 2; k < 10; k++) s += a[k]; b[i] = s / 8 + (this.baseOff || 0); } return b[i]; }, k = floor(x / 80), t = x / 80 - k; return lerp(f(k), f(k + 1), t);
    }
    ceil(x) { if (!this.cpts) return -1e9; if (!this.cpx) this.cpx = Float64Array.from(this.cpts, p => p[0]); return this.poly(this.cpts, this.cpx, x); }
    snd(n, x, v = 1, o) { if (this.sfx.length < 40) this.sfx.push({ n, x, v, o }); }
    waterAt(x) { for (const w of this.waters) if (x > w.x0 && x < w.x1) return w; return null; }
    gather() {
      this.rects = this.solids.slice(); this.allLines = this.lines.slice();
      for (const e of this.ents) if (e.on) { if (e.boxes) for (const b of e.boxes) this.rects.push(b); if (e.lns) for (const l of e.lns) this.allLines.push(l); }
    }
    step(dt, inp) {
      this.t += dt; this.lights.length = 0;
      for (const w of this.waters) { const y = w.fn ? w.fn(this) : w.y; w.dy = clamp(y - w.y, -(w.rate || 60) * dt, (w.rate || 60) * dt); w.y += w.dy; }
      this.gather();
      const px = this.p.x;
      for (const e of this.ents) if (e.on && (e.far || abs((e.x || 0) - px) < 2600)) { e.update(dt, this); }
      this.gather();
      this.p.update(dt, inp);
      if (!this.p.dead) {
        for (const t of this.trigs) if (!t.done && this.p.x > t.x0 && this.p.x < t.x1 && (t.y0 === undefined || (this.p.y > t.y0 && this.p.y < t.y1))) { if (t.once !== false) t.done = true; t.fn(this, this.p); }
        for (let i = this.cpI + 1; i < this.cps.length; i++) { const c = this.cps[i]; if (abs(this.p.x - c.x) < 34 && abs(this.p.y - c.y) < 90 && this.p.onGround) { this.cpI = i; this.save(c); break; } }
        if (this.p.y > this.killY) this.p.die('fall');
      } else if (this.p.deadT > 2.1) this.respawn();
      this.shake = max(0, this.shake - dt * 1.6);
    }
    save(c) { this.snap = { c, e: this.ents.map(e => e.snap()), s: { ...this.sig }, t: this.trigs.map(t => !!t.done), w: this.waters.map(w => w.y), g: this.p.g }; if (this.onSave) this.onSave(this.cpI); }
    respawn() {
      const s = this.snap, p = this.p; if (!s) return;
      s.e.forEach((v, i) => { this.ents[i].load(v); }); this.sig = { ...s.s }; s.t.forEach((v, i) => this.trigs[i].done = v); s.w.forEach((v, i) => this.waters[i].y = v);
      p.reset(s.c.x, s.c.y, s.g); this.deaths = (this.deaths || 0) + 1; this.shake = 0; this.gather(); if (this.onRespawn) this.onRespawn();
    }
    /* move a crate-like body sideways; returns how far it really went */
    pushBox(b, dx) {
      const d = sign(dx), f = d > 0 ? b.x + b.w : b.x, bot = b.y + b.h; let mv = dx;
      for (const r of this.rects) { if (r === b || r.pass) continue; if (r.y < bot - 3 && r.y + r.h > b.y + 3) { if (d > 0 && r.x >= f - 2 && r.x < f + mv) mv = max(0, r.x - f); if (d < 0 && r.x + r.w <= f + 2 && r.x + r.w > f + mv) mv = min(0, r.x + r.w - f); } }
      if ((b.g || 1) > 0 && this.h(f + mv) < bot - 9) mv = 0;
      b.x += mv; return mv;
    }
    boxFloor(b, dy) { // find what a crate would rest on
      const g = b.g || 1, feet = g > 0 ? b.y + b.h : b.y, nf = feet + dy; let best = null, ref = null;
      for (const r of this.rects) { if (r === b || r.pass || r.x >= b.x + b.w - 3 || r.x + r.w <= b.x + 3) continue; const s = g > 0 ? r.y : r.y + r.h, tol = 5 + abs(r.dy || 0); if (g * feet <= g * s + tol && g * nf >= g * s - .01 && (best === null || g * s < g * best)) { best = s; ref = r; } }
      if (best !== null && ref && ref.w) { const cx = b.x + b.w / 2; let lo = 1e9, hi = -1e9; for (const r of this.rects) { if (r === b || r.pass || r.x >= b.x + b.w - 3 || r.x + r.w <= b.x + 3) continue; const s = g > 0 ? r.y : r.y + r.h; if (abs(s - best) < 4) { lo = min(lo, r.x); hi = max(hi, r.x + r.w); } } if (g > 0) { if (abs(this.h(b.x + 3) - best) < 6) lo = min(lo, b.x); if (abs(this.h(b.x + b.w - 3) - best) < 6) hi = max(hi, b.x + b.w); } if (cx < lo - 1 || cx > hi + 1) { if (!(g > 0 && [-18, 0, 18].some(q => abs(this.h(cx + q) - best) < 6))) return { y: best, ref, tip: cx < lo ? -1 : 1 }; } }
      if (g > 0) {
        for (const l of this.allLines) { const cx = b.x + b.w / 2; if (cx < l.x1 || cx > l.x2) continue; const s = lerp(l.y1, l.y2, (cx - l.x1) / (l.x2 - l.x1 || 1)); if (feet <= s + 6 + abs(l.dy || 0) && nf >= s && (best === null || s < best)) { best = s; ref = l; } }
        const s = this.h(b.x + b.w / 2); if (feet <= s + 30 && nf >= s && (best === null || s < best)) { best = s; ref = null; }
      }
      return best === null ? null : { y: best, ref };
    }
  }
  G.World = World;

  class Player {
    constructor(W, x, y) { this.W = W; this.hw = 10; this.h = 56; this.scarf = new G.Scarf(); this.cur = G.mix(G.POSE.idle(0), G.POSE.idle(0), 0); this.phase = 0; this.reset(x, y, 1); this.steps = 0; }
    reset(x, y, g = 1) {
      Object.assign(this, { x, y, g, vx: 0, vy: 0, bvx: 0, onGround: true, ref: null, st: 'n', dead: false, deadT: 0, coy: 0, jb: 0, obj: null, rope: null, rel: 0, mt: 0, land: 0, humT: -1, humCd: 0, idleT: 0, stillT: 0, dk: 0, hidden: false, face: this.face || 1, fs: this.face || 1, rag: null, stun: 0, wet: 0, script: null, blocked: 0, pushT: 0, hair: 0, sway: 0, gs: g });
      this.scarf.reset(x, y - g * 40, this.face); this.lx = x; this.ly = y; this.j = G.solve(this.cur, G.FIG.child);
    }
    get top() { return min(this.y, this.y - this.g * this.h); }
    get bot() { return max(this.y, this.y - this.g * this.h); }
    get cy() { return this.y - this.g * this.h / 2; }
    die(type) { if (this.dead || this.st === 'cut') return; this.dead = true; this.deadT = 0; this.how = type; this.obj = null; this.rope = null; this.W.snd('die', this.x, 1, type); if (type !== 'drown' && type !== 'hush') { const j = G.solve(this.cur, G.FIG.child); this.rag = new G.Ragdoll(j, this.x, this.y, this.face, this.g, clamp(this.vx + this.bvx, -400, 400) + (this.kx || 0), clamp(this.vy, -500, 500) + (this.ky || 0), this.W.buoy); } this.kx = this.ky = 0; if (this.W.onDie) this.W.onDie(type); }

    update(dt, inp) {
      const W = this.W; this.lx = this.x; this.ly = this.y;
      if (this.dead) { this.deadT += dt; if (this.rag) this.rag.step(dt, W); else if (this.how === 'drown') { this.y += 22 * dt; this.x += sin(this.deadT * 2) * 6 * dt; } this.anim(dt); return; }
      if (this.script) { this.script(dt, this, W); this.anim(dt); return; }
      this.humCd -= dt; this.rel -= dt;
      if (this.humT >= 0) { this.humT += dt; if (this.humT > 1.15) this.humT = -1; }
      if (inp.humP && W.humOn && this.humCd <= 0 && (this.st === 'n')) { this.humT = 0; this.humCd = 1.35; this.didHum = true; W.snd('hum', this.x, 1); for (const e of W.ents) if (e.on && e.onHum) { const d = hypot((e.hx ?? e.x) - this.x, (e.hy ?? e.y) - this.cy); if (d < 345 || e.hears) e.onHum(W, this, d); } }
      this.jb = ((this.st === 'l' || this.st === 'r') ? inp.leapP ?? inp.jumpP : inp.jumpP) ? .13 : this.jb - dt;
      if (this.onGround && this.ref) { // carried by whatever is underfoot
        const r = this.ref; if (r.off || (r.ent && !r.ent.on)) this.ref = null; else { this.moveX(r.dx || 0, true); this.y += r.dy || 0; if (r.sv) this.moveX(r.sv * dt, true); }
      }
      this[this.st](dt, inp);
      this.moved = hypot(this.x - this.lx, this.y - this.ly) / dt; this.stillT = (abs(this.vx) > 12 || !this.onGround || this.humT >= 0 || this.st !== 'n') ? 0 : this.stillT + dt;
      this.hidden = W.covers.some(c => this.x > c.x0 && this.x < c.x1);
      this.checks(dt); this.anim(dt);
    }
    checks(dt) {
      const W = this.W, w = W.waterAt(this.x);
      if (w && !W.buoy) { const d = this.y - w.y; if (d > 2 && this.vy > 220 && !this.wet) W.snd('splash', this.x, 1); this.wet = d > 2 ? d : 0; if (d > this.h * .86) { this.die('drown'); W.snd('splash', this.x, .6); W.snd('drown', this.x, 1); } } else this.wet = 0;
      if (W.darks.length) { // the Hush: linger in the dark and it takes you
        const inD = W.darks.some(d => this.x > d.x0 && this.x < d.x1 && (d.y0 === undefined || (this.y > d.y0 && this.y < d.y1)));
        const lit = !inD || W.lights.some(l => l.safe && hypot(l.x - this.x, l.y - this.cy) < l.r * .8);
        this.dk = clamp(this.dk + (lit ? -1.4 : 1) * dt, 0, 3); if (this.dk >= 2.6) this.die('hush');
      } else this.dk = 0;
      for (const r of W.rects) { // squeezed?
        if (r.pass) continue; const o1 = this.x + this.hw - r.x, o2 = r.x + r.w - (this.x - this.hw), v = min(this.bot - 3, r.y + r.h) - max(this.top + 3, r.y); if (o1 <= 3 || o2 <= 3 || v <= 4) continue; if (r.crush && min(o1, o2) < 8) continue;
        if (r.crush && (r.dy * this.g > .8 || r.crush === 2) && r.y * this.g < this.cy * this.g) { this.die('crush'); return; }
        if (this.st === 'mantle') continue;
        const push = o1 < o2 ? -min(o1, 260 * dt + abs(r.dx || 0)) : min(o2, 260 * dt + abs(r.dx || 0)); this.x += push;
      }
      if (this.x < W.x0) this.x = W.x0; if (this.x > W.x1) this.x = W.x1;
    }
    /* ---- normal movement ---- */
    n(dt, inp) {
      const W = this.W, g = this.g; let wade = this.wet ? lerp(1, .5, min(1, this.wet / 40)) : 1;
      const icy = this.onGround && (this.ref ? this.ref.ice : W.ice.some(i => this.x > i.x0 && this.x < i.x1));
      const spd = 186 * wade * (this.humT >= 0 && this.humT < .5 && this.onGround ? .7 : 1) * (W.buoy ? .82 : 1), tgt = inp.x * spd;
      const acc = this.onGround ? (icy ? (inp.x ? 230 : 70) : (inp.x ? 980 : 1250)) : (W.buoy ? 330 : 720);
      this.vx = approach(this.vx, tgt, acc * dt); if (inp.x && this.st === 'n') this.face = inp.x > 0 ? 1 : -1;
      if (this.onGround) this.bvx = approach(this.bvx, 0, 900 * dt); else this.bvx = approach(this.bvx, 0, (abs(inp.x) && sign(inp.x) !== sign(this.bvx) ? 260 : 30) * dt);
      let wind = 0; for (const w of W.winds) if (this.x > w.x0 && this.x < w.x1 && (w.y0 === undefined || (this.y > w.y0 && this.y < w.y1))) { const f = w.f(W.t, W) * (w.brace && this.onGround && !inp.x ? .05 : 1); if (!w.shelter || !w.shelter.some(s => this.x > s[0] && this.x < s[1])) wind += f; else if (w.up) wind += f; this.airF = f; if (w.up) { wind = 0; if (g > 0) this.vy -= f * dt; } }
      this.wind = damp(this.wind || 0, wind, 5, dt);
      this.coy = this.onGround ? .1 : this.coy - dt;
      // grabbing
      if (inp.grabP || (inp.grab && this.onGround && !this.obj)) { const o = this.findGrab(inp.grabP); if (o) { if (o.use) { if (inp.grabP) { o.use(W, this); this.useT = .35; } } else { this.obj = o; this.st = o.holdOn ? 'hold' : 'grab'; this.vx = 0; this.off = this.x - (o.x + (o.w || 0) / 2); this.face = o.holdOn ? sign((o.hx ?? o.x) - this.x) || 1 : (this.off > 0 ? -1 : 1); W.snd('grab', this.x, .5); return; } } }
      if (this.jb > 0 && this.coy > 0) { this.jb = 0; this.coy = 0; this.vy = -(W.buoy ? 330 : 540) * g; if (this.ref) { const r = this.ref; this.bvx = clamp((r.dx || 0) / dt + (r.sv || 0), -520, 520); if (r.dy && r.dy * g < 0) this.vy += clamp(r.dy / dt, -160, 160); } this.onGround = false; this.ref = null; this.jt = .3; W.snd('jump', this.x, .5); }
      this.jt = (this.jt || 0) - dt; const G2 = W.buoy ? 430 : GRAV; if (!inp.jump && this.vy * g < -160 && this.jt > 0 && !W.buoy) this.vy += g * 2400 * dt;
      this.vy += g * G2 * dt; this.vy = clamp(this.vy, W.buoy ? -420 : -900, W.buoy ? 210 : 820); if (W.slows) for (const q of W.slows) if (this.x > q.x0 && this.x < q.x1 && this.y > q.y0 && this.y < q.y1) this.vy = clamp(this.vy, -q.v, q.v);
      this.blocked = 0; this.moveX((this.vx + this.bvx + (this.onGround ? this.wind : this.wind * 1.15)) * dt, false, inp);
      const was = this.onGround, pv = this.vy; this.moveY(this.vy * dt);
      if (!was && this.onGround) { const f = abs(pv); this.land = clamp(f / 700, .12, 1); W.snd('land', this.x, clamp(f / 700, .15, 1)); if (f > 300) W.dust(this.x, this.y, 5); if (abs(this.bvx) > 5 && this.ref) this.bvx -= (this.ref.dx || 0) / dt; }
      if (!this.onGround) { if (this.tryMantle(inp)) return; if (this.rel <= 0) this.tryRope(inp); }
      if (this.rel <= 0 && (inp.up || inp.down || (!this.onGround && !inp.jump))) this.tryLadder(inp);
    }
    findGrab(press) {
      let best = null, bd = 1e9; const W = this.W;
      for (const e of W.ents) {
        if (!e.on || !e.grabbable) continue; if (e.use && !press) continue; if (e.can && !e.can(W, this)) continue; let d;
        if (e.boxGrab) { const vy = min(this.bot, e.y + e.h) - max(this.top, e.y); if (vy < 12 || abs((e.g > 0 || !e.g ? e.y + e.h : e.y) - this.y) > 26) continue; d = max(e.x - (this.x + this.hw), (this.x - this.hw) - (e.x + e.w)); if (d < -6 || d > 13) continue; }
        else { d = hypot((e.hx ?? e.x) - this.x, ((e.hy ?? e.y) - this.cy) * .7); if (d > (e.reach || 34)) continue; }
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }
    /* holding a crate */
    grab(dt, inp) {
      const o = this.obj, W = this.W; if (!inp.grab || !o || !o.on || inp.jumpP) { this.st = 'n'; this.obj = null; if (inp.jumpP) this.jb = .1; return; }
      const heavy = o.heavy || 1, sp = (inp.x === this.face ? 92 : 78) / heavy; this.vx = approach(this.vx, inp.x * sp, 500 * dt);
      let dx = this.vx * dt, side = this.off > 0 ? 1 : -1; const want = o.x + o.w / 2 + side * (o.w / 2 + this.hw + 2);
      if (o.pushMe) { const mv = o.pushMe(W, dx); this.moveX(mv, true); this.pushT = abs(mv) > .05 ? .15 : 0; }
      else if (sign(dx) === -side) { const mv = W.pushBox(o, dx); this.moveX(mv, true); this.pushT = abs(mv) > .05 ? .15 : 0; if (!mv) this.vx = 0; }
      else if (dx) { const bx = this.x; this.moveX(dx, true); const mv = this.x - bx; const got = W.pushBox(o, mv); this.pushT = abs(got) > .05 ? .15 : 0; if (abs(got) < abs(mv) - .01) this.x = bx + got; }
      if (this.pushT > 0) { this.dragT = (this.dragT || 0) - dt; if (this.dragT <= 0) { this.dragT = .28; W.snd('drag', this.x, .5, o.kind); } if (o.rolls) o.rolls(this.x - this.lx); }
      this.x = damp(this.x, want, 10, dt);
      this.vy = this.g * 60; this.moveY(this.vy * dt);
      if (!this.onGround || abs((this.g > 0 ? o.y + o.h : o.y) - this.y) > 30) { this.st = 'n'; this.obj = null; this.vy = 0; }
    }
    /* holding a wheel, handle or crank */
    hold(dt, inp) {
      const o = this.obj; if (!inp.grab || !o || !o.on) { this.st = 'n'; this.obj = null; return; }
      this.vx = 0; o.holdOn(this.W, this, dt, inp); this.vy = this.g * 60; this.moveY(this.vy * dt); if (!this.onGround) { this.st = 'n'; this.obj = null; }
    }
    /* ladders and vines */
    tryLadder(inp) {
      for (const e of this.W.ents) if (e.on && e.isLadder && abs(e.x - this.x) < 15 && this.y > e.y0 + 6 && this.y - this.h < e.y1 && (inp.up || (inp.down && !this.onGround) || (!this.onGround && this.vy > 0 && e.vine))) {
        if (inp.up && this.y <= e.y0 + 10) continue; this.st = 'l'; this.lad = e; this.vx = this.vy = 0; this.bvx = 0; this.onGround = false; this.ref = null; return true;
      }
    }
    l(dt, inp) {
      const e = this.lad, W = this.W; this.x = damp(this.x, e.x, 16, dt); if (e.dx) this.x += e.dx; if (e.dy) this.y += e.dy; const v = (inp.up ? -108 : 0) + (inp.down ? 128 : 0); const oy = this.y; this.y += v * dt; this.climbV = v;
      if (v) { this.cl = (this.cl || 0) + dt; if (this.cl > .3) { this.cl = 0; W.snd(e.vine ? 'rustle' : 'rung', this.x, .4); } }
      if (this.jb > 0) { this.jb = 0; this.st = 'n'; this.rel = .35; this.vy = -(W.buoy ? 280 : 400); this.vx = inp.x * 180; this.coy = 0; W.snd('jump', this.x, .5); return; }
      if (this.y <= e.y0 || (inp.x && e.top !== false && this.y < e.y0 + 18)) { this.y = e.y0; if (e.exit) { this.st = 'mantle'; this.m = { ex: e.x, s: e.y0, ref: null, tx: e.x + e.exit * 26 }; this.mt = .35; this.sx = this.x; this.sy = this.y + 6; this.mrise = 20; this.md = .42; this.mdx = this.mdy = 0; this.face = e.exit; this.vx = this.vy = 0; return; } if (e.top !== false) { this.y = e.y0 - .5; this.st = 'n'; this.vy = 0; this.rel = .25; this.onGround = true; this.coy = .1; } }
      if (this.y > e.y1 && v >= 0) { this.y = max(e.y1, min(this.y, oy)); this.st = 'n'; this.rel = .2; }
      if (v > 0) { const s = this.floorAt(oy, this.y); if (s !== null) { this.y = s; this.st = 'n'; this.rel = .2; this.onGround = true; } }
    }
    floorAt(a, b) { for (const r of this.W.rects) if (!r.pass && !r.thru && this.x > r.x && this.x < r.x + r.w && a <= r.y + 2 && b >= r.y) return r.y; const h = this.W.h(this.x); return b >= h ? h : null; }
    /* ropes */
    tryRope(inp) {
      if (inp.down) return; for (const e of this.W.ents) if (e.on && e.isRope && !e.pulled) {
        const hx = this.x, hy = this.y - 50, dx = hx - e.x, dy = hy - e.y, s = hypot(dx, dy); if (s < 24 || s > e.L + 10) continue; const a = Math.atan2(dx, dy);
        if (abs(a - e.th) * s < 17) { this.st = 'r'; this.rope = e; this.rs = min(s, e.L - 4); const v = ((this.vx + this.bvx) * cos(a) - this.vy * sin(a)) / s; e.om = lerp(e.om, v, .85); this.onGround = false; this.ref = null; this.bvx = 0; e.rider = true; this.W.snd('rope', this.x, .7); if (e.onGrab) e.onGrab(this.W); return true; }
      }
    }
    r(dt, inp) {
      const e = this.rope, W = this.W; if (!e.on) { this.st = 'n'; return; }
      const v = (inp.up ? -86 : 0) + (inp.down ? 120 : 0); this.rs = clamp(this.rs + v * dt, 26, e.L - 4); this.climbV = v; e.push = inp.x; e.rs = this.rs; e.rider = true; if (inp.x) this.face = inp.x;
      this.x = e.x + sin(e.th) * this.rs; this.y = e.y + cos(e.th) * this.rs + 50; this.vx = e.om * this.rs * cos(e.th); this.vy = -e.om * this.rs * sin(e.th);
      if (inp.down && this.rs >= e.L - 5) { this.drop = (this.drop || 0) + dt; } else this.drop = 0;
      if (this.jb > 0 || this.drop > .35) {
        const j = this.jb > 0; this.jb = 0; this.st = 'n'; this.rel = .4; e.rider = false; e.push = 0; const vx = this.vx * 1.12; this.vx = clamp(vx, -186, 186); this.bvx = clamp(vx - this.vx, -260, 260); this.vy = j ? min(this.vy, 0) * .8 - (W.buoy ? 200 : 330) : 0; if (j && inp.x && abs(vx) < 120) this.vx = inp.x * 130; this.coy = 0; this.rope = null; this.drop = 0; W.snd('jump', this.x, .5);
      }
      if (W.h(this.x) < this.y - 2 && this.st === 'r') { this.y = W.h(this.x); }
    }
    /* ledge climbing */
    tryMantle(inp) {
      const d = inp.x; if (!d || this.vy * this.g < -210) return false; const W = this.W, g = this.g, f = this.x + d * this.hw; let best = null;
      const test = (ex, s, ref) => { const rise = g * (this.y - s); if (rise < 1 || rise > this.h + 15) return; const gap = d * (ex - f); if (gap < -9 || gap > 11) return; const tx = ex + d * (this.hw + 1); for (const r of W.rects) { if (r === ref || r.pass) continue; if (tx + 6 > r.x && tx - 6 < r.x + r.w && max(s, s - g * 44) - 3 > r.y && min(s, s - g * 44) + 3 < r.y + r.h) return; } if (g > 0 && W.cpts && W.ceil(tx) > s - 44) return; if (!best || g * s < g * best.s) best = { ex, s, ref, tx }; };
      for (const r of W.rects) if (!r.pass && !r.noClimb) test(d > 0 ? r.x : r.x + r.w, g > 0 ? r.y : r.y + r.h, r);
      if (g > 0) {
        for (const l of W.allLines) if (!l.noClimb) test(d > 0 ? l.x1 : l.x2, d > 0 ? l.y1 : l.y2, l);
        if (W.h(f + d * 9) < this.y - 12) { let ex = f - d * 6; while (d * (f + d * 10 - ex) > 0 && W.h(ex) > this.y - 12) ex += d; const tx = ex + d * (this.hw + 1), s = W.h(tx); if (abs(W.h(ex + d) - s) < 14) test(ex, s, null); }
      }
      if (!best) return false;
      this.st = 'mantle'; this.m = best; this.mt = 0; this.sx = best.ex - d * this.hw; this.sy = this.y; this.mrise = g * (this.y - best.s); this.md = .24 + this.mrise / 71 * .34; this.vx = this.vy = this.bvx = 0; this.onGround = false; this.face = d; this.mdx = 0; this.mdy = 0; W.snd('climb', this.x, .5); return true;
    }
    mantle(dt) {
      const m = this.m, r = m.ref; if (r) { this.mdx += r.dx || 0; this.mdy += r.dy || 0; if (r.off) { this.st = 'n'; return; } }
      this.mt = min(1, this.mt + dt / this.md); const a = smooth(0, .72, this.mt), b = smooth(.5, 1, this.mt); this.y = lerp(this.sy, m.s, a) + this.mdy; this.x = lerp(this.sx, m.tx, b) + this.mdx;
      if (this.mt >= 1) { this.st = 'n'; this.onGround = true; this.ref = r; this.y = m.s + this.mdy; this.vy = 0; this.coy = .1; this.vx = 0; }
    }
    cut() { } // cutscene: controlled from outside
    /* ---- collision ---- */
    moveX(dx, quiet, inp) {
      if (!dx) return; const W = this.W, d = sign(dx), hw = this.hw, g = this.g; let nx = this.x + dx; const top = this.top + 3, bot = this.bot - 3;
      for (const r of W.rects) {
        if (r.pass || nx + hw <= r.x || nx - hw >= r.x + r.w || bot <= r.y || top >= r.y + r.h) continue;
        const s = g > 0 ? r.y : r.y + r.h, rise = g * (this.y - s);
        if (rise > 0 && rise <= 14 && this.onGround) { this.y = s; continue; }
        if (d > 0 && this.x + hw <= r.x + 5) { nx = min(nx, r.x - hw); this.hitWall(r, d, dx, quiet, inp); } else if (d < 0 && this.x - hw >= r.x + r.w - 5) { nx = max(nx, r.x + r.w + hw); this.hitWall(r, d, dx, quiet, inp); }
      }
      if (g > 0) { const f = nx + d * hw; if (W.h(f) < this.y - 20 && W.h(this.x + d * hw * .3) >= this.y - 26) { if (!quiet) { this.blocked = d; this.vx *= .4; if (this.onGround === false) this.bvx = 0; } nx = this.x; } }
      this.x = nx;
    }
    hitWall(r, d, dx, quiet, inp) {
      if (quiet) return; const e = r.boxGrab ? r : null; if (e && this.onGround && inp && inp.x === d && !e.fixed) { const mv = this.W.pushBox(e, clamp(dx, -.95, .95) / (e.heavy || 1)); if (abs(mv) > .05) { this.pushT = .15; this.vx = clamp(this.vx, -60, 60); this.dragT = (this.dragT || 0) - 1 / 60; if (this.dragT <= 0) { this.dragT = .3; this.W.snd('drag', this.x, .4, e.kind); } if (e.rolls) e.rolls(mv); return; } }
      this.blocked = d; if (abs(this.bvx) > 0) this.bvx = 0; this.vx *= .5;
    }
    moveY(dy) {
      const W = this.W, g = this.g, x = this.x, hw = this.hw, y = this.y, ny = y + dy; const wasG = this.onGround; this.onGround = false; let best = null, ref = null;
      if (dy * g >= 0) {
        const snap = wasG ? 11 : 0;
        for (const r of W.rects) { if (r.pass || x + hw - 3 <= r.x || x - hw + 3 >= r.x + r.w) continue; const s = g > 0 ? r.y : r.y + r.h; if (g * y <= g * s + 7 + abs(r.dy || 0) && g * ny >= g * s - snap && (best === null || g * s < g * best)) { best = s; ref = r; } }
        if (g > 0) {
          for (const l of W.allLines) { if (x < l.x1 - 4 || x > l.x2 + 4) continue; const s = lerp(l.y1, l.y2, clamp((x - l.x1) / (l.x2 - l.x1 || 1), 0, 1)); if (y <= s + 7 + abs(l.dy || 0) + (wasG ? 4 : 0) && ny >= s - snap && (best === null || s < best)) { best = s; ref = l; } }
          const s = W.h(x); if (y <= s + 24 && ny >= s - snap && (best === null || s <= best)) { best = s; ref = null; }
          else if (ny > s && y > s + 24) { // beside a cliff: ease out of the wall
          }
          const lft = W.h(x - hw + 2) < ny - 24, rgt = W.h(x + hw - 2) < ny - 24; if (best === null && lft !== rgt) this.x += lft ? 2.2 : -2.2;
        }
        if (best !== null) { this.y = best; this.vy = 0; this.onGround = true; if (this.ref !== ref && ref && ref.ent && ref.ent.onLand) ref.ent.onLand(W, this, ref); this.ref = ref; return; }
        this.ref = null; this.y = ny;
      } else {
        this.ref = null; let hy = ny - g * this.h; for (const r of W.rects) { if (r.pass || r.thru || x + hw - 4 <= r.x || x - hw + 4 >= r.x + r.w) continue; const u = g > 0 ? r.y + r.h : r.y; if (g * hy < g * u && g * (y - g * this.h) >= g * u - 8) { hy = u; this.vy = 0; if (r.ent && r.ent.onBump) r.ent.onBump(W, this); } }
        if (g > 0 && W.cpts && hy < W.ceil(x)) { hy = W.ceil(x); this.vy = max(0, this.vy); }
        this.y = hy + g * this.h;
      }
    }
    /* ---- animation ---- */
    anim(dt) {
      const P = G.POSE, W = this.W, sp = abs(this.x - this.lx) / dt; let t, k = 15; this.tm = (this.tm || 0) + dt; const relx = this.ref && this.onGround ? (this.x - this.lx - (this.ref.dx || 0) - (this.ref.sv || 0) * dt) / dt : (this.x - this.lx) / dt, rs = abs(relx);
      this.fs = approach(this.fs, this.face, dt * 13); this.gs = approach(this.gs, this.g, dt * 5); this.land = max(0, this.land - dt * 3.6); this.pushT -= dt; this.useT = (this.useT || 0) - dt;
      if (this.poseO) { t = this.poseO; k = this.poseK || 6; }
      else if (this.dead) { t = P.drown(this.deadT); k = 5; }
      else if (this.st === 'l') { this.phase += (this.climbV || 0) * dt / 44; t = P.climb(this.phase); }
      else if (this.st === 'r') { this.phase += (this.climbV || 0) * dt / 44; t = this.climbV ? P.climb(this.phase) : P.rope(clamp(this.rope.om * .5 * this.face, -1, 1)); }
      else if (this.st === 'mantle') { t = this.mt < .45 ? P.hang : P.heave; k = 20; }
      else if (this.st === 'grab' || this.pushT > 0) { const d = sign(relx || 1) * this.face; this.phase += relx * this.face * dt / 52; t = rs < 6 ? P.hold : d > 0 ? P.push(this.phase) : P.pull(this.phase); this.step(rs); }
      else if (this.st === 'hold') t = this.obj.crank ? P.hold : P.hold;
      else if (this.useT > 0) t = P.hold;
      else if (!this.onGround) { t = W.buoy && this.vy * this.g > -120 ? P.drown(this.tm * 1.6) : this.vy * this.g < -60 ? P.rise : P.fall(this.tm); k = W.buoy ? 7 : 13; }
      else if (rs > 9) { const r = smooth(70, 160, rs); this.phase += rs * dt / lerp(44, 72, r) * (sign(relx) === this.face ? 1 : -1); t = P.move(this.phase, r); k = 30; this.idleT = 0; this.step(rs); }
      else { this.idleT += dt; t = this.humT >= 0 ? P.hum(this.humT) : P.idle(this.tm); if (this.idleT > 14 && !W.noSit) { t = P.sit; k = 5; } else k = 11; if (this.dk > .8) { t = G.mix(t, P.crouch, .5 + sin(this.tm * 30) * .03); } }
      if (this.humT >= 0 && rs > 9 && this.onGround) { const h = P.hum(this.humT); for (const i of [3, 4, 5, 6, 7]) t[i] = h[i]; }
      if (this.land > 0 && this.onGround && !this.poseO) t = G.mix(t, P.crouch, smooth(0, 1, this.land) * .85);
      if ((this.wind || 0) < -40 && this.onGround) { t = G.mix(t, t, 0); t[2] += 18 * (this.face); t[4] += 60; t[5] += 40; }
      for (let i = 0; i < 16; i++) this.cur[i] = damp(this.cur[i], t[i], k, dt);
      const vx = (this.x - this.lx) / dt; this.sway = damp(this.sway, clamp(vx * this.face * .035 + (this.wind || 0) * -.03 * this.face, -7, 8), 9, dt); this.hair = damp(this.hair, clamp(vx * this.face * .018 + (this.vy || 0) * .004, -2.4, 3.6) + sin(this.tm * 3) * .25, 12, dt);
      const j = this.j = G.solve(this.cur, G.FIG.child, this.onGround && !this.ref && this.g > 0 && this.cur[15] > .9 && !W.flat ? dx => W.h(this.x + dx) - this.y : null, this.face);
      const nx = this.dead && this.rag ? this.rag.q.neck.x : this.x + j.neck[0] * this.fs, ny = this.dead && this.rag ? this.rag.q.neck.y : this.y + j.neck[1] * this.gs;
      this.scarf.step(nx - this.face * 3, ny + 1, dt, -vx * .32 + (this.wind || 0) + (W.breeze || -14) + (this.airF || 0) * .4, this.gs, this.tm, W.buoy, W); this.airF = 0;
      if (W.buoy && G.vr() < .02) W.bubble(this.x + this.face * 6, this.y - 48, 1);
    }
    step(rs) { const h = floor(this.phase * 2 + .3); if (h !== this.steps) { this.steps = h; if (this.onGround && rs > 20) { const W = this.W; const s = this.wet ? 'water' : this.ref ? (this.ref.snd || 'wood') : W.surfAt(this.x); W.snd('step', this.x, clamp(rs / 200, .25, .8), s); if (this.wet) W.ripple(this.x, 1); else if (s === 'snow' && G.vr() < .7) W.dust(this.x, this.y, 2); } } }
    draw(c) {
      const x = { sway: this.sway, lift: clamp(-this.vy * .008, -2, 4), hair: this.hair, scarf: G.SCARF, blink: (this.tm % 4.1) < .12 };
      if (this.dead && this.rag) { const r = this.rag, j = r.joints(), q = {}; const cx = this.x, f = this.face; for (const k in j) q[k] = Array.isArray(j[k]) ? [(j[k][0] - cx) * f, j[k][1]] : j[k]; q.ha *= f; if (this.g < 0) q.ha += 0; c.save(); c.translate(cx, 0); c.scale(f, 1); G.paint(c, q, G.FIG.child, { ...x, noEye: true, sway: 0 }); c.restore(); this.scarf.draw(c, G.SCARF); return; }
      this.scarf.draw(c, G.SCARF);
      c.save(); c.translate(this.x, this.y + (this.onGround || this.st !== 'n' ? 1 : 0)); if (this.st === 'r' && this.rope) { c.translate(0, -50); c.rotate(-this.rope.th * .85); c.translate(0, 50); }
      const fs = abs(this.fs) < .15 ? .15 * (this.fs < 0 ? -1 : 1) : this.fs; c.scale(fs, abs(this.gs) < .15 ? .15 : this.gs); if (this.dk > .5) { c.translate((G.vr() - .5) * this.dk * .5, 0); } G.paint(c, this.j, G.FIG.child, x); c.restore();
    }
  }
  G.Player = Player; G.SCARF = '#74231c';

  /* visual particles + cosmetics: harmless when nobody is drawing */
  World.prototype.dust = function (x, y, n, col) { for (let i = 0; i < n && this.parts.length < 500; i++) this.parts.push({ x: x + (G.vr() - .5) * 18, y: y - 2, vx: (G.vr() - .5) * 60, vy: -G.vr() * 34, r: 5 + G.vr() * 9, a: .16, l: .9 + G.vr() * .6, t: 0, c: col || [.6, .64, .68], g: -8, k: 0 }); };
  World.prototype.spark = function (x, y, n, col, sp = 160, l = .6) { for (let i = 0; i < n && this.parts.length < 500; i++) { const a = G.vr() * 6.28, v = sp * (.3 + G.vr()); this.parts.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, r: 1.6 + G.vr() * 1.8, a: .9, l: l * (.5 + G.vr()), t: 0, c: col || [1, .82, .5], g: 260, k: 0, add: 1 }); } };
  World.prototype.mote = function (x, y, n, col, sp = 30, l = 2, r = 2) { for (let i = 0; i < n && this.parts.length < 500; i++) { const a = G.vr() * 6.28, v = sp * G.vr(); this.parts.push({ x: x + cos(a) * 8, y: y + sin(a) * 8, vx: cos(a) * v, vy: sin(a) * v - 12, r: r * (.6 + G.vr()), a: .8, l: l * (.5 + G.vr()), t: 0, c: col || [1, .86, .6], g: -14, k: 0, add: 1 }); } };
  World.prototype.bubble = function (x, y, n) { for (let i = 0; i < n && this.parts.length < 500; i++) this.parts.push({ x: x + (G.vr() - .5) * 10, y, vx: 0, vy: -40 - G.vr() * 40, r: 1.5 + G.vr() * 3, a: .5, l: 3, t: 0, c: [.75, .85, .9], g: -20, k: 1 }); };
  World.prototype.ripple = function (x, a) { (this.rip || (this.rip = [])).push({ x, t: 0, a }); if (this.rip.length > 6) this.rip.shift(); };
  World.prototype.debris = function (x, y, n, sp = 200) { for (let i = 0; i < n && this.parts.length < 500; i++) this.parts.push({ x: x + (G.vr() - .5) * 30, y: y + (G.vr() - .5) * 20, vx: (G.vr() - .5) * sp, vy: -G.vr() * sp, r: 2 + G.vr() * 4, a: 1, l: 1 + G.vr(), t: 0, c: [.02, .02, .025], g: 900, k: 2, rot: G.vr() * 6 }); };
  World.prototype.cosmetics = function (dt) { const p = this.parts; for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; q.t += dt; if (q.t > q.l) { p[i] = p[p.length - 1]; p.pop(); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.k === 0) { q.vx *= .97; q.vy *= .97; } if (q.k === 1) q.x += sin(q.t * 5 + q.r) * .4; } if (this.rip) for (const r of this.rip) r.t += dt; };
  World.prototype.surfAt = function (x) { for (const z of this.surfZones) if (x > z.x0 && x < z.x1) return z.s; return this.surface; };
}
