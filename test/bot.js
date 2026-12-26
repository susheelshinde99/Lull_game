'use strict';
/* Plays the game with nothing but button presses, to prove every puzzle can be solved. */
const { abs, sign, min, max } = Math;
class Bot {
  constructor(W) { this.W = W; this.p = W.p; this.i = { x: 0, up: 0, down: 0, jump: 0, grab: 0, hum: 0 }; this.jh = 0; this.deaths = []; }
  clear() { Object.assign(this.i, { x: 0, up: 0, down: 0, jump: 0, grab: 0, hum: 0 }); this.jh = 0; }
  *t(n = 1) { while (n-- > 0) { if (this.jh > 0) { this.jh--; this.i.jump = 1; } else if (!this.kj) this.i.jump = 0; yield; } }
  *wait(s) { this.i.x = 0; yield* this.t(Math.round(s * 60)); }
  *until(f, T = 12, why = '') { const t0 = this.W.t; while (!f()) { if (this.W.t - t0 > T) throw Error('until timeout ' + (why || f.toString().slice(0, 90)) + this.at()); yield* this.t(); } }
  at() { const b = [...this.W.beats].reverse().find(b => this.p.x >= b.x) || { x: 0, y: 0 }; return ` [rel ${(this.p.x - b.x).toFixed(0)},${(this.p.y - b.y).toFixed(0)}] @x=${this.p.x.toFixed(0)} y=${this.p.y.toFixed(0)} st=${this.p.st} g=${this.p.g}`; }
  support(x, y, drop = 170) {
    for (const e of this.W.ents) if (e.on && e.how === 'thorn' && x > e.x - 4 && x < e.x + e.w + 4 && e.y > y + 4 && e.y < y + drop && !this.W.rects.some(r => !r.pass && x > r.x && x < r.x + r.w && r.y >= y - 26 && r.y < e.y) && !this.W.allLines.some(l => x > l.x1 && x < l.x2 && l.y1 < e.y && l.y1 > y - 26)) return false;
    const W = this.W; let s = 1e9; if (this.p.g < 0) { let b = -1e9; for (const r of W.rects) if (!r.pass && x > r.x && x < r.x + r.w && r.y + r.h <= y + 26 && r.y + r.h > b) b = r.y + r.h; return b > y - drop; }
    for (const r of W.rects) if (!r.pass && x > r.x && x < r.x + r.w && r.y >= y - 26 && r.y < s) s = r.y; for (const l of W.allLines) if (x > l.x1 && x < l.x2 && min(l.y1, l.y2) >= y - 26 && min(l.y1, l.y2) < s) s = min(l.y1, l.y2); const h = W.h(x); if (h >= y - 26) s = min(s, h); if (s > y + drop) return false; const w = W.waterAt(x); if (w && s > w.y + 44) return false; return true;
  }
  press(n = 16) { if (!this.i.jump) this.jh = n; }
  *go(X, o = {}) {
    const p = this.p, W = this.W, T = o.t || 40, t0 = W.t; let st = 0; const D = this.deaths.length;
    while (abs(p.x - X) > (o.tol || 5) || (o.ground !== false && !p.onGround && p.st !== 'n')) {
      if (W.t - t0 > T) throw Error('go timeout → ' + X + this.at()); const d = sign(X - p.x) || 1; this.i.x = d;
      if (p.onGround && p.st === 'n' && !o.nojump) { st = p.blocked === d ? st + 1 : 0; let j = st > 5; if (!this.support(p.x + d * 15, p.y, o.drop)) j = true; for (const e of W.ents) if (e.on && e.constructor.name === '' | e.kind === 'thorn' && e.how) { const ed = d > 0 ? e.x - (p.x + 10) : (p.x - 10) - (e.x + e.w); if (ed > -2 && ed < 20 && e.y < p.y + 4 && e.y + e.h > p.y - 50) j = true; } if (j) { if (this.i.jump) { this.jh = 0; this.i.jump = 0; } else { this.press(18); st = 0; } } }
      yield* this.t();
    }
    this.i.x = 0; if (!o.run) yield* this.until(() => abs(p.vx) < 20 && (p.onGround || o.air), 3, 'settle' );
  }
  *hop(X, o = {}) { const p = this.p; this.press(o.hold || 20); this.i.x = sign(X - p.x); yield* this.t(3); const t0 = this.W.t; while (!(p.onGround && p.st === 'n')) { const e = X - p.x - (p.vx + p.bvx) * .06; this.i.x = p.st === 'mantle' ? sign(X - p.x) : abs(e) > 5 ? sign(e) : 0; if (this.W.t - t0 > 4) throw Error('hop timeout → ' + X + this.at()); yield* this.t(); } this.i.x = 0; }
  *runJump(at, d = 1, o = {}) { const p = this.p; this.i.x = d; const t0 = this.W.t; while ((at - p.x) * d > 0) { if (this.W.t - t0 > 12) throw Error('runJump timeout' + this.at()); yield* this.t(); } this.press(o.hold || 22); yield* this.t(3); yield* this.until(() => p.onGround || p.st === 'r' || p.st === 'l', 4, 'runJump land'); if (!o.keep) this.i.x = 0; }
  *hum() { this.i.x = 0; yield* this.until(() => this.p.humCd <= 0 && this.p.st === 'n', 4, 'hum cd'); this.i.hum = 1; yield* this.t(2); this.i.hum = 0; }
  *use(x) { if (x !== undefined) yield* this.go(x); this.i.grab = 1; yield* this.t(2); this.i.grab = 0; yield* this.t(3); }
  *hold(x, f, T = 14) { if (x !== undefined) yield* this.go(x); this.i.grab = 1; yield* this.t(3); if (this.p.st !== 'hold') throw Error('did not hold' + this.at()); yield* this.until(f, T, 'hold'); this.i.grab = 0; yield* this.t(3); }
  /* take a crate from side s (-1: stand left of it) and bring its left edge to X */
  *crate(c, s, X, T = 30) { const p = this.p; const nx = s < 0 ? c.x - 14 : c.x + c.w + 14; yield* this.go(nx, { tol: 3 }); this.i.x = s < 0 ? 1 : -1; yield* this.t(2); this.i.x = 0; this.i.grab = 1; yield* this.t(4); if (p.st !== 'grab') throw Error('no grab' + this.at() + ` crate ${c.x.toFixed(0)},${c.y.toFixed(0)}`); const t0 = this.W.t; while (abs(c.x - X) > 3) { this.i.x = sign(X - c.x); if (this.W.t - t0 > T) throw Error('crate timeout ' + c.x + '→' + X + this.at()); if (p.st !== 'grab') break; yield* this.t(); } this.i.x = 0; this.i.grab = 0; yield* this.t(8); }
  *climb(up, Y, T = 12) { const p = this.p; this.i.up = up ? 1 : 0; this.i.down = up ? 0 : 1; const t0 = this.W.t; while (up ? p.y > Y : p.y < Y) { if (this.W.t - t0 > T) throw Error('climb timeout → ' + Y + this.at()); if (this.W.t - t0 > .5 && p.st !== 'l' && p.st !== 'r') break; yield* this.t(); } this.i.up = this.i.down = 0; yield* this.t(6); }
  *swing(d = 1, o = {}) { const p = this.p; yield* this.until(() => p.st === 'r', 3, 'on rope'); const e = p.rope, t0 = this.W.t; if (o.up) { this.i.up = 1; yield* this.until(() => p.rs < o.up, 5, 'rope up'); this.i.up = 0; } if (o.down) { this.i.down = 1; yield* this.until(() => p.rs > o.down, 6, 'rope down'); this.i.down = 0; } while (!(e.th * d > (o.a || .5) && e.om * d > .15)) { this.i.x = abs(e.om) < .06 ? d : sign(e.om); if (this.W.t - t0 > 20) throw Error('swing timeout th=' + e.th + this.at()); yield* this.t(); } this.i.x = d; this.press(20); yield* this.t(4); yield* this.until(() => p.onGround || (p.st === 'r' && p.rope !== e) || p.st === 'l', 4, 'swing land'); if (!o.keep) this.i.x = 0; }
}
module.exports = Bot;
Object.assign(Bot.prototype, {
  h() { return this.W.ents.find(e => e.gyAt && e.mode !== 'off' && this.p.x > e.zone[0] - 200 && this.p.x < e.zone[1]); },
  left() { const h = this.h(); if (!h || h.mode !== 'watch') return 9; const f = h.cyc % (h.tc + h.to); return f < h.tc ? h.tc + .28 - f : -(h.tc + h.to - f); },
  shut() { return this.left() > 2.9 && (!this.h() || this.h().st === 0); },
  *safe(n = 3) { this.i.x = 0; yield* this.until(() => this.left() > n && (!this.h() || this.h().st === 0), 9, 'safe'); },
  *sneak(X) { const p = this.p; const t0 = this.W.t; while (abs(p.x - X) > 5) { if (this.W.t - t0 > 60) throw Error('sneak timeout' + this.at()); const h = this.h(), ok = !h || p.x < h.zone[0] - 20 || p.x > h.zone[1] || p.hidden || (this.left() > .45); this.i.x = ok ? sign(X - p.x) : 0; if (ok && !this.support(p.x + this.i.x * 15, p.y)) { if (this.i.jump) this.jh = this.i.jump = 0; else this.press(18); } yield* this.t(); } this.i.x = 0; yield* this.t(12); },
  *lure(x, away) { const p = this.p; yield* this.until(() => this.left() > 3.0 && this.h().st === 0, 12, 'lure window'); if (abs(p.x - x) > 6) yield* this.go(x); this.i.hum = 1; yield* this.t(2); this.i.hum = 0; const d = sign(away - p.x); while ((away - p.x) * d > 0) { this.i.x = d; yield* this.t(); } this.i.x = 0; },
  *pass(x, r = 196) { const s = this.W.ents.find(e => e.amp && Math.abs(e.x - x) < 3); yield* this.go(x - r); let pa = s.a; yield* this.until(() => { const up = s.a > pa; pa = s.a; return up && s.a > -.42 && s.a < -.1; }, 12, 'swing gap'); yield* this.go(x + r + 6, { run: true }); },
  *dodge(X) { const p = this.p, W = this.W, t0 = W.t; while (p.x < X) { if (W.t - t0 > 60) throw Error('dodge timeout' + this.at()); const h = W.ents.find(e => e.gyAt && e.mode === 'hunt'); let d = 1; if (h && h.st >= 1 && h.st < 3 && this.support(p.x, p.y, 140) && this.support(p.x - 50, p.y, 140)) { const fut = p.x + 186 * Math.max(0, h.ld - h.tt + .14); if (h.st === 1 && fut > h.tx - 70 && p.x < h.tx + 4) d = p.x > h.tx - 78 ? -1 : 0; if (h.st === 2 && p.x < h.tx) d = p.x > h.tx - 70 ? -1 : 0; } this.i.x = d; if (p.onGround && p.st === 'n' && d) { if (p.blocked === d || !this.support(p.x + d * 15, p.y)) { if (this.i.jump) this.jh = this.i.jump = 0; else this.press(20); } } yield* this.t(); } this.i.x = 0; yield* this.t(10); },
});

Object.assign(Bot.prototype, {
  /* pull a crate toward the side you stand on */
  *pull(c, s, X) { yield* this.crate(c, s, X); },
  *stamp(x, w, belt = 0) { const p = this.p, s = this.W.ents.find(e => e.crush && e.T && Math.abs(e.x - x) < 3), W = this.W; const f = () => ((W.t + s.ph) % s.T) / s.T; if (p.x < x - 60) yield* this.go(x - 40, { nojump: 1 }); yield* this.until(() => { const e = x - 16 - p.x; this.i.x = e > 3 ? 1 : e < -3 ? -1 : 0; return Math.abs(e) < 5 && (f() > .93 || f() < .08); }, 9, 'stamper'); yield* this.go(x + w + 16, { run: true, nojump: 1 }); this.i.x = 0; },
  *gears(bt, px) { // ride each gear and hop when the next tooth comes near
    const W = this.W, p = this.p, ws = W.ents.filter(e => e.teeth && e.x > bt.x && e.x < bt.x1).sort((a, b) => a.x - b.x); yield* this.go(px - 14, { nojump: 1 });
    for (let i = 0; i <= ws.length; i++) { const t0 = W.t; for (;;) { if (W.t - t0 > 40) throw Error('gears timeout ' + i + this.at()); const r = p.ref; if (i > 0 && r && r.ent === ws[i - 1]) { const d = r.x + r.w / 2 - p.x; this.i.x = Math.abs(d) > 7 ? Math.sign(d) : 0; } else this.i.x = 0; let X = null; if (i === ws.length) { const e = bt.x1 - 320; if (e - p.x < 118 && p.y - (bt.y1) < 96 && p.y > bt.y1 - 60) X = e + 26; } else for (const q of ws[i].boxes) { const c = q.x + q.w / 2, dx = c - p.x, dy = q.y + q.dy * 24 - p.y; if (dx > 40 && dx < 128 && dy > -82 && dy < 30 && q.y < ws[i].y + 60) { X = c + q.dx * 26; } } if (X !== null && p.onGround) { yield* this.hop(X, i < ws.length ? {} : {}); break; } yield* this.t(); } }
  },
  dodgeSwing(a, b) { const p = this.p; let bad = 0; for (const s of this.W.ents) if (s.amp && s.ex !== undefined && Math.abs(s.x - p.x) < 260) { const w = 2 * Math.PI / s.T; for (const t of [0, .15, .3, .45]) { const q = s.amp * Math.sin((this.W.t + t) * w + s.ph), ex = s.x + Math.sin(q) * s.L, ey = s.y + Math.cos(q) * s.L, py = p.y - 44 * t; if (ey > py - 58 - s.r - 12 && ey < py + s.r + 8) { const d = ex - p.x; if (Math.abs(d) < s.r + 74) { bad += (d > 0 ? -1 : 1) * (1.2 - t); } } } } const mid = (a + b) / 2; this.i.x = bad ? Math.sign(bad) : Math.abs(p.x - mid) > 14 ? Math.sign(mid - p.x) : 0; if ((p.x < a + 8 && this.i.x < 0) || (p.x > b - 8 && this.i.x > 0)) this.i.x = 0; return true; },
});
Object.assign(Bot.prototype, {
  /* hop up onto a one-way ledge whose top is at Y */
  *up(X, Y) { const p = this.p; for (let k = 0; k < 4; k++) { yield* this.hop(X); if (p.y < Y + 6) return; yield* this.t(4); if (p.y > Y + 130) break; yield* this.go(X, { nojump: 1, tol: 20 }); } if (p.y > Y + 6) throw Error('did not get up to ' + Y + this.at()); },
  *hopTo(q) { const p = this.p; this.press(20); yield* this.t(2); const t0 = this.W.t; while (!(p.onGround && p.st === 'n')) { const e = q.x + q.w / 2 - p.x - p.vx * .06; this.i.x = p.st === 'mantle' ? this.i.x : Math.abs(e) > 7 ? Math.sign(e) : 0; if (this.W.t - t0 > 4) throw Error('hopTo timeout' + this.at()); yield* this.t(); } this.i.x = 0; if (p.ref !== q) throw Error('hopTo missed' + this.at()); },
  *bells(bt, sig) { const s = this.W.ents.find(e => e.bells && e.sig === sig), p = this.p; for (const k of s.order) { const b = s.bells[k]; const n = s.i; for (let tr = 0; tr < 3 && s.i === n && !s.done; tr++) { yield* this.go(b.x + (tr ? 5 : 0), { tol: 9 }); if (p.y > b.y + 140) { const pl = this.W.solids.find(r => r.thru && b.x > r.x && b.x < r.x + r.w && Math.abs(r.y - b.y - 114) < 8); if (pl) { const st = this.W.solids.find(r => r.w === 40 && Math.abs(r.x + 44 - pl.x) < 6); yield* this.go(st.x + 20); yield* this.hop(b.x); yield* this.go(b.x, { tol: 8 }); } } this.press(18); yield* this.t(6); yield* this.until(() => p.onGround, 3); } } yield* this.until(() => this.W.sig[sig], 2, sig); yield* this.wait(1.4); },
  *spark(x, w) { const e = this.W.ents.find(e => e.kind === 'spark' && Math.abs(e.x - x) < 3); yield* this.until(() => { const k = (this.W.t + e.ph) % e.cycle; return k > e.dur + .05 && e.cycle - k > (w + 60) / 170; }, 8, 'spark'); yield* this.go(x + w + 18, { run: 1, nojump: 1 }); },
});

Object.assign(Bot.prototype, {
  /* the hunt with shelters: wait under each bell until a strike has passed */
  *dodge2(X) { const p = this.p, W = this.W, h = W.ents.find(e => e.gyAt && e.mode === 'hunt' && X > e.zone[0] && X < e.zone[1] + 400), t0 = W.t; while (p.x < X) { if (W.t - t0 > 90) throw Error('dodge2 timeout' + this.at()); let d = 1; if (h.st >= 1 && h.st < 3) { const fut = p.x + 150 * Math.max(0, h.st === 1 ? h.ld - h.tt + .14 : .1); if (fut > h.tx - 78 && p.x < h.tx + 10) d = p.x > h.tx - 92 ? -1 : 0; } this.i.x = d; if (p.onGround && d && p.blocked === d) { if (this.i.jump) this.jh = this.i.jump = 0; else this.press(20); } yield* this.t(); } this.i.x = 0; yield* this.t(10); },
});

Object.assign(Bot.prototype, {
  /* push a crate as far as its front edge into somewhere you cannot follow */
  *shoveInto(c, X) { const p = this.p; yield* this.go(c.x - 14, { tol: 3 }); this.i.grab = 1; this.i.x = 1; yield* this.until(() => p.x + 10 > X - 9 || c.x > X + 6, 14, 'shove'); this.i.x = 0; this.i.grab = 0; yield* this.t(10); },
});
