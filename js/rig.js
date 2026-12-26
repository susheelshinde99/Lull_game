'use strict';
/* LULL — skeletal figures: poses, blending, foot planting, ragdoll, scarf */
{
  const { sin, cos, abs, max, min, PI, sqrt } = Math, R = G.RAD, { lerp, clamp, damp, smooth } = G;
  // pose indices. Angles in degrees, limbs measured from "hanging down", + is forward.
  const HX = 0, HY = 1, LEAN = 2, HEAD = 3, A1 = 4, B1 = 5, A2 = 6, B2 = 7, L1 = 8, K1 = 9, L2 = 10, K2 = 11, F1 = 12, F2 = 13, ROT = 14, GND = 15;
  const FIG = {
    child: { t1: 11, t2: 11.5, torso: 13.5, neck: 3.2, head: 8.4, a1: 9, a2: 9, foot: 6, lw: 3.1, hem: .62, child: true },
    adult: { t1: 24, t2: 24, torso: 29, neck: 6, head: 9.6, a1: 18, a2: 17, foot: 9, lw: 4.2, hem: 1.75, adult: true },
  };
  const pose = o => { const p = new Float32Array(16); p[GND] = 1; for (const k in o) p[k] = o[k]; return p; };
  const cyc = (keys, t) => { // closed Catmull-Rom through keyframes
    const n = keys.length; t = (t - Math.floor(t)) * n; const i = Math.floor(t), f = t - i;
    const a = keys[(i + n - 1) % n], b = keys[i % n], c = keys[(i + 1) % n], d = keys[(i + 2) % n];
    return .5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
  };
  const RT = [34, 24, 2, -26, -33, 0, 36, 44], RK = [14, 34, 24, 12, 58, 98, 78, 32];
  const WT = [23, 14, 0, -17, -20, 6, 24, 26], WK = [4, 15, 7, 8, 36, 54, 32, 9];
  const POSE = {
    idle(t, s = 0) {
      const b = sin(t * 1.9 + s);
      return pose({ [LEAN]: 3 + b * .8, [HEAD]: 2 + sin(t * .43 + s) * 5, [A1]: -6 + b * 1.5, [B1]: 12, [A2]: 7 - b * 1.5, [B2]: 14, [L1]: 7, [K1]: 5, [L2]: -7, [K2]: 5 });
    },
    move(ph, k) { // k 0 = walk, 1 = run
      const q = ph + .5, s = sin(ph * PI * 2 + .5);
      const T = a => lerp(cyc(WT, a), cyc(RT, a), k), K = a => lerp(cyc(WK, a), cyc(RK, a), k);
      const am = lerp(20, 46, k), el = lerp(16, 72, k);
      return pose({ [HY]: k * (1.6 + 2.2 * abs(sin(ph * PI * 2 + 1.1))), [LEAN]: lerp(5, 15, k) + sin(ph * PI * 4) * 1.5, [HEAD]: lerp(1, -5, k) + sin(ph * PI * 4 + 1) * 2, [A1]: -s * am + k * 4, [B1]: el + s * -12, [A2]: s * am + k * 4, [B2]: el + s * 12, [L1]: T(ph), [K1]: K(ph), [L2]: T(q), [K2]: K(q), [F1]: cyc([14, 0, 0, -30, -46, -20, 6, 16], ph), [F2]: cyc([14, 0, 0, -30, -46, -20, 6, 16], q) });
    },
    rise: pose({ [LEAN]: 9, [HEAD]: -12, [A1]: 62, [B1]: 46, [A2]: -42, [B2]: 34, [L1]: 52, [K1]: 74, [L2]: -22, [K2]: 26, [F1]: -14, [F2]: -40, [GND]: 1 }),
    fall(t) { const w = sin(t * 13) * 7; return pose({ [LEAN]: 4, [HEAD]: 8, [A1]: 118 + w, [B1]: 24, [A2]: -92 - w, [B2]: 20, [L1]: 28, [K1]: 38, [L2]: -8, [K2]: 34, [F1]: -20, [F2]: -26 }); },
    push(ph) { const p = POSE.move(ph, .1); p[LEAN] = 31; p[HEAD] = -14; p[A1] = 74; p[B1] = 14; p[A2] = 80; p[B2] = 10; p[L1] -= 13; p[L2] -= 13; p[K1] += 12; p[K2] += 12; return p; },
    pull(ph) { const p = POSE.move(ph, .1); p[LEAN] = -20; p[HEAD] = 16; p[A1] = 66; p[B1] = 6; p[A2] = 72; p[B2] = 6; p[L1] += 13; p[L2] += 13; p[K1] += 14; p[K2] += 14; return p; },
    hold: pose({ [LEAN]: 14, [HEAD]: -4, [A1]: 70, [B1]: 20, [A2]: 78, [B2]: 14, [L1]: 14, [K1]: 14, [L2]: -14, [K2]: 12 }),
    climb(ph) { const s = sin(ph * PI * 2), c = -s; return pose({ [LEAN]: 5, [HEAD]: -16, [A1]: 128 + s * 26, [B1]: 38 - s * 20, [A2]: 128 + c * 26, [B2]: 38 - c * 20, [L1]: 40 + s * 26, [K1]: 58 + s * 32, [L2]: 40 + c * 26, [K2]: 58 + c * 32, [HY]: 23, [GND]: 0 }); },
    rope(sw) { return pose({ [LEAN]: 2, [HEAD]: -8, [A1]: 172, [B1]: 6, [A2]: 160, [B2]: 26, [L1]: 14 - sw * 30, [K1]: 22 + abs(sw) * 26, [L2]: 4 - sw * 36, [K2]: 34 + abs(sw) * 20, [HY]: 23, [GND]: 0, [F1]: -30, [F2]: -34 }); },
    hang: pose({ [LEAN]: 0, [HEAD]: -14, [A1]: 166, [B1]: 8, [A2]: 160, [B2]: 14, [L1]: 8, [K1]: 26, [L2]: -6, [K2]: 20, [HY]: 23, [GND]: 0, [F1]: -30, [F2]: -34 }),
    heave: pose({ [LEAN]: 46, [HEAD]: -26, [A1]: 34, [B1]: 6, [A2]: 28, [B2]: 8, [L1]: 60, [K1]: 96, [L2]: -14, [K2]: 20, [HY]: 20, [GND]: 0 }),
    crouch: pose({ [LEAN]: 34, [HEAD]: -18, [A1]: 34, [B1]: 40, [A2]: 22, [B2]: 44, [L1]: 76, [K1]: 112, [L2]: 44, [K2]: 104 }),
    sit: pose({ [LEAN]: -4, [HEAD]: 14, [A1]: 26, [B1]: 44, [A2]: 32, [B2]: 40, [L1]: 88, [K1]: 66, [L2]: 78, [K2]: 50, [HY]: 5, [GND]: 0 }),
    sitUp: pose({ [LEAN]: -10, [HEAD]: -30, [A1]: 10, [B1]: 20, [A2]: 20, [B2]: 30, [L1]: 88, [K1]: 66, [L2]: 78, [K2]: 50, [HY]: 5, [GND]: 0 }),
    lie: pose({ [LEAN]: 0, [HEAD]: 10, [A1]: 22, [B1]: 100, [A2]: -8, [B2]: 12, [L1]: 34, [K1]: 58, [L2]: 12, [K2]: 34, [HY]: 5.5, [ROT]: -88, [GND]: 0 }),
    kneel: pose({ [LEAN]: 16, [HEAD]: 12, [A1]: 40, [B1]: 30, [A2]: 50, [B2]: 30, [L1]: 62, [K1]: 82, [L2]: -4, [K2]: 88 }),
    reach: pose({ [LEAN]: 10, [HEAD]: -20, [A1]: 128, [B1]: 8, [A2]: -10, [B2]: 16, [L1]: 12, [K1]: 6, [L2]: -14, [K2]: 8 }),
    up: pose({ [LEAN]: -8, [HEAD]: -34, [A1]: -6, [B1]: 10, [A2]: 8, [B2]: 12, [L1]: 6, [K1]: 4, [L2]: -8, [K2]: 5 }),
    hum(t) { return pose({ [LEAN]: -3 + sin(t * 5) * 2, [HEAD]: -20 + sin(t * 5) * 4, [A1]: 34, [B1]: 104, [A2]: 24, [B2]: 116, [L1]: 7, [K1]: 5, [L2]: -7, [K2]: 5 }); },
    hug: pose({ [LEAN]: 24, [HEAD]: 18, [A1]: 62, [B1]: 40, [A2]: 52, [B2]: 52, [L1]: 50, [K1]: 80, [L2]: -10, [K2]: 84 }),
    hands: pose({ [LEAN]: 3, [HEAD]: 10, [A1]: -8, [B1]: 6, [A2]: 24, [B2]: 8, [L1]: 6, [K1]: 5, [L2]: -7, [K2]: 5 }),
    drown(t) { return pose({ [LEAN]: -6 + sin(t * 1.3) * 5, [HEAD]: -22 + sin(t) * 6, [A1]: 120 + sin(t * 1.1) * 16, [B1]: 20, [A2]: -110 - sin(t * 1.4) * 14, [B2]: 22, [L1]: 14 + sin(t * 1.7) * 9, [K1]: 26, [L2]: -8 - sin(t * 1.5) * 9, [K2]: 28, [HY]: 23, [GND]: 0, [F1]: -32, [F2]: -32 }); },
  };
  G.POSE = POSE; G.FIG = FIG; G.mkpose = pose;
  G.mix = (a, b, t) => { const o = new Float32Array(16); for (let i = 0; i < 16; i++) o[i] = lerp(a[i], b[i], t); return o; };

  const J = ['hip', 'neck', 'head', 'e1', 'h1', 'e2', 'h2', 'k1', 'a1', 'k2', 'a2'];
  /* Solve a pose into joints, local space, facing +x, y down, feet at 0. */
  G.solve = (p, f, gy, face = 1) => {
    const o = {}, s = f.t1 + f.t2, L = f.t1, M = f.t2, ln = p[LEAN] * R;
    const leg = (a, k) => { a *= R; k *= R; return [sin(a) * L, cos(a) * L, sin(a) * L + sin(a - k) * M, cos(a) * L + cos(a - k) * M]; };
    const g1 = leg(p[L1], p[K1]), g2 = leg(p[L2], p[K2]);
    const low = max(g1[3], g2[3]);
    const hy = -lerp(p[HY], low + 2 + p[HY], p[GND]), hx = p[HX];
    let k1 = [hx + g1[0], hy + g1[1]], a1 = [hx + g1[2], hy + g1[3]], k2 = [hx + g2[0], hy + g2[1]], a2 = [hx + g2[2], hy + g2[3]];
    if (gy) { // plant feet on uneven ground
      const o1 = clamp(gy(a1[0] * face), -12, 12), o2 = clamp(gy(a2[0] * face), -12, 12), dn = max(o1, o2) > 0 ? max(o1, o2) * .6 : 0;
      const q1 = G.ik(hx, hy + dn, a1[0], a1[1] + o1, L, M, -1), q2 = G.ik(hx, hy + dn, a2[0], a2[1] + o2, L, M, -1);
      k1 = [q1[0], q1[1]]; a1 = [q1[2], q1[3]]; k2 = [q2[0], q2[1]]; a2 = [q2[2], q2[3]]; o.hip = [hx, hy + dn];
    } else o.hip = [hx, hy];
    const [bx, by] = o.hip;
    o.neck = [bx + sin(ln) * f.torso, by - cos(ln) * f.torso];
    const hd = ln + p[HEAD] * R; o.head = [o.neck[0] + sin(hd) * (f.neck + f.head * .75), o.neck[1] - cos(hd) * (f.neck + f.head * .75)];
    o.ha = hd;
    const sx = lerp(bx, o.neck[0], .9), sy = lerp(by, o.neck[1], .9); o.sh = [sx, sy];
    const arm = (a, b) => { a = a * R - ln * .3; b *= R; const ex = sx + sin(a) * f.a1, ey = sy + cos(a) * f.a1; return [[ex, ey], [ex + sin(a + b) * f.a2, ey + cos(a + b) * f.a2]]; };
    [o.e1, o.h1] = arm(p[A1], p[B1]);[o.e2, o.h2] = arm(p[A2], p[B2]);
    o.k1 = k1; o.a1 = a1; o.k2 = k2; o.a2 = a2; o.f1 = p[F1]; o.f2 = p[F2];
    if (abs(p[ROT]) > .5) { // rotate whole body about the hip
      const a = p[ROT] * R, c = cos(a), n = sin(a);
      for (const j of [...J, 'sh']) { const q = o[j], dx = q[0] - bx, dy = q[1] - by; o[j] = [bx + dx * c - dy * n, by + dx * n + dy * c]; }
      o.ha += a; o.f1 -= p[ROT]; o.f2 -= p[ROT];
    }
    return o;
  };

  const limb = (c, a, b, r1, r2) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = sqrt(dx * dx + dy * dy) || 1, nx = -dy / d, ny = dx / d;
    c.moveTo(a[0] - nx * r1, a[1] - ny * r1); c.lineTo(b[0] - nx * r2, b[1] - ny * r2); c.lineTo(b[0] + nx * r2, b[1] + ny * r2); c.lineTo(a[0] + nx * r1, a[1] + ny * r1); c.closePath();
    c.moveTo(a[0] + r1, a[1]); c.arc(a[0], a[1], r1, 0, 7); c.moveTo(b[0] + r2, b[1]); c.arc(b[0], b[1], r2, 0, 7);
  };
  /* Paint a figure from its joints. o: {ink, sway, lift, scarf, blink} */
  G.paint = (c, o, f, x = {}) => {
    const w = f.lw, sway = x.sway || 0, ink = x.ink || '#040506';
    c.fillStyle = ink; c.beginPath();
    limb(c, o.sh, o.e2, w * .72, w * .6); limb(c, o.e2, o.h2, w * .6, w * .48); // back arm
    limb(c, o.hip, o.k2, w * 1.02, w * .8); limb(c, o.k2, o.a2, w * .8, w * .62);
    limb(c, o.hip, o.k1, w * 1.05, w * .82); limb(c, o.k1, o.a1, w * .82, w * .64);
    for (const [a, an] of [[o.a1, o.f1], [o.a2, o.f2]]) { const t = -an * R; limb(c, [a[0] - cos(t) * 1, a[1] + .4], [a[0] + cos(t) * f.foot * .82, a[1] + .7 + sin(t) * f.foot * .82], w * .66, w * .5); }
    limb(c, o.hip, o.neck, w * 1.42, w * 1.1);
    c.fill();
    // coat: a loose bell that lags behind the body
    const hx = o.hip[0], hy = o.hip[1], nx = o.neck[0], ny = o.neck[1];
    const ax = nx - hx, ay = ny - hy, L = sqrt(ax * ax + ay * ay) || 1, ux = ax / L, uy = ay / L, px = -uy, py = ux;
    const len = f.t1 * f.hem, kf = max(o.k1[0], o.k2[0]) - hx, kb = min(o.k1[0], o.k2[0]) - hx;
    const wd = f.adult ? 15 : 7.6, hemF = max(wd * .8, kf * f.hem * .82 + 3), hemB = min(-wd * .8, kb * f.hem * .82 - 3);
    const bx = hx - ux * len, by = hy - uy * len;
    c.beginPath();
    c.moveTo(nx + px * w * 1.1, ny + py * w * 1.1);
    c.quadraticCurveTo(hx + px * wd * .72, hy + py * wd * .6, bx + px * hemF - sway * .5, by + py * hemF + 1);
    c.quadraticCurveTo(bx - sway * .8, by + 2.2, bx + px * hemB - sway, by + py * hemB + (x.lift || 0));
    c.quadraticCurveTo(hx - px * wd * .8, hy - py * wd * .7, nx - px * w * 1.15, ny - py * w * 1.15);
    c.closePath(); c.fill();
    c.beginPath(); limb(c, o.sh, o.e1, w * .82, w * .66); limb(c, o.e1, o.h1, w * .66, w * .54); c.fill(); // front arm
    // head and hair
    c.save(); c.translate(o.head[0], o.head[1]); c.rotate(o.ha); const r = f.head, q = x.hair || 0;
    c.beginPath(); c.ellipse(0, 0, r * .95, r, 0, 0, 7); c.ellipse(r * .42, r * .3, r * .62, r * .58, 0, 0, 7); c.fill();
    c.beginPath();
    if (f.child) {
      const h = [[.98, -.38, .7], [.5, -1.1, 1.25], [.02, -1.5, 1.45], [-.55, -1.3, 1.4], [-1.05, -.85, 1.38], [-1.32, -.2, 1.32], [-1.22, .5, 1.25]];
      c.moveTo(r * .8, -r * .1);
      for (const [ax, ay, m] of h) { const b = q * m * .5; c.quadraticCurveTo(ax * r * .8, ay * r * .8, ax * r - b, ay * r + abs(b) * .2); c.lineTo(ax * r * .66 - .3, ay * r * .62 + 1); }
      c.closePath();
    } else { c.ellipse(-r * .1, -r * .2, r * 1.08, r * .98, 0, 0, 7); c.moveTo(-r * .5, -r * .9); c.arc(-r * .95, -r * .75, r * .52, 0, 7); }
    c.fill();
    if (f.child && !x.noEye) { const e = x.blink ? .15 : 1; c.fillStyle = 'rgba(214,226,232,.85)'; c.beginPath(); c.ellipse(r * .58, r * .06, .95, 1.25 * e, 0, 0, 7); c.fill(); }
    c.restore();
    if (x.scarf) { // collar wrap
      c.strokeStyle = x.scarf; c.lineCap = 'round'; c.lineWidth = f.adult ? 4.5 : 4.4; c.beginPath();
      c.moveTo(nx - w * 1.15, ny + .4); c.quadraticCurveTo(nx, ny + 2.8, nx + w * 1.35, ny - .4); c.stroke();
    }
  };
  G.figure = (c, wx, wy, f, p, o = {}) => { c.save(); c.translate(wx, wy); c.scale((o.face || 1) * (o.s || 1), o.s || 1); const j = G.solve(p, f); G.paint(c, j, f, o); if (o.after) o.after(c, j); c.restore(); return j; };

  /* Scarf: a verlet ribbon */
  G.Scarf = class {
    constructor(n = 13, seg = 4.6) { this.n = n; this.seg = seg; this.p = null; }
    reset(x, y, f = 1) { this.p = []; for (let i = 0; i < this.n; i++) this.p.push([x - f * i * 2, y + i * 3.5, x - f * i * 2, y + i * 3.5]); }
    step(x, y, dt, wx, g = 1, t = 0, buoy = 0, W) {
      const p = this.p; if (!p || Math.hypot(p[0][0] - x, p[0][1] - y) > 260) { this.reset(x, y); return; }
      for (let i = 1; i < this.n; i++) {
        const q = p[i], vx = (q[0] - q[2]) * .955, vy = (q[1] - q[3]) * .955; q[2] = q[0]; q[3] = q[1];
        const fl = sin(t * 8.5 - i * .82) * (26 + abs(wx) * 1.5) + sin(t * 3.7 - i * .4) * abs(wx) * .8;
        q[0] += vx + wx * 26 * dt * dt; q[1] += vy + ((buoy ? -90 : 560) * g + fl * 5.2) * dt * dt; if (W && g > 0) { const h = W.h(q[0]) - 2; if (q[1] > h && q[1] < h + 40) { q[1] = h; q[2] = q[0] - (q[0] - q[2]) * .7; } }
      }
      for (let k = 0; k < 4; k++) { p[0][0] = x; p[0][1] = y; for (let i = 1; i < this.n; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], d = sqrt(dx * dx + dy * dy) || .01, e = (d - this.seg) / d * (i === 1 ? 1 : .5); if (i > 1) { a[0] += dx * e; a[1] += dy * e; } b[0] -= dx * e; b[1] -= dy * e; } }
    }
    draw(c, col, w = 5.2) {
      const p = this.p; if (!p) return; c.fillStyle = col; c.beginPath(); const up = [], dn = [];
      for (let i = 0; i < this.n; i++) { const a = p[max(0, i - 1)], b = p[min(this.n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = sqrt(dx * dx + dy * dy) || 1, h = w * (.5 - .1 * sin(i * 1.7)); up.push([p[i][0] - dy / d * h, p[i][1] + dx / d * h]); dn.push([p[i][0] + dy / d * h, p[i][1] - dx / d * h]); }
      c.moveTo(up[0][0], up[0][1]); for (let i = 1; i < up.length; i++) { const m = up[i - 1]; c.quadraticCurveTo(m[0], m[1], (m[0] + up[i][0]) / 2, (m[1] + up[i][1]) / 2); }
      const e = p[this.n - 1], z = p[this.n - 2], fx = (e[0] - z[0]), fy = (e[1] - z[1]);
      c.lineTo(up[up.length - 1][0] + fx, up[up.length - 1][1] + fy); c.lineTo(e[0] + fx * .3, e[1] + fy * .3); c.lineTo(dn[dn.length - 1][0] + fx * .9, dn[dn.length - 1][1] + fy * .9);
      for (let i = dn.length - 1; i > 0; i--) { const m = dn[i]; c.quadraticCurveTo(m[0], m[1], (m[0] + dn[i - 1][0]) / 2, (m[1] + dn[i - 1][1]) / 2); }
      c.closePath(); c.fill();
    }
  };

  /* Ragdoll built from whatever pose the child was in */
  const LINKS = [['hip', 'neck'], ['neck', 'head'], ['neck', 'e1'], ['e1', 'h1'], ['neck', 'e2'], ['e2', 'h2'], ['hip', 'k1'], ['k1', 'a1'], ['hip', 'k2'], ['k2', 'a2'], ['hip', 'head', .7]];
  G.Ragdoll = class {
    constructor(j, x, y, face, g, vx, vy, buoy) {
      this.face = face; this.g = g; this.buoy = buoy; this.q = {}; this.t = 0;
      for (const k of J) { const a = j[k], X = x + a[0] * face, Y = y + a[1] * g; this.q[k] = { x: X, y: Y, ox: X - vx / 60 * (k === 'head' ? 1.25 : 1), oy: Y - vy / 60 }; }
      this.l = LINKS.map(([a, b, s]) => [a, b, Math.hypot(this.q[a].x - this.q[b].x, this.q[a].y - this.q[b].y), s || 1]);
    }
    step(dt, W) {
      this.t += dt; const G2 = this.buoy ? 60 : 1150;
      for (const k in this.q) { const q = this.q[k], d = this.buoy ? .95 : .992, vx = (q.x - q.ox) * d, vy = (q.y - q.oy) * d; q.ox = q.x; q.oy = q.y; q.x += vx + (this.buoy ? sin(this.t * 2 + q.y * .05) * 8 * dt * dt : 0); q.y += vy + G2 * this.g * dt * dt; }
      for (let i = 0; i < 6; i++) {
        for (const [a, b, L, s] of this.l) { const p = this.q[a], q = this.q[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01, e = (d - L) / d * .5 * s; p.x += dx * e; p.y += dy * e; q.x -= dx * e; q.y -= dy * e; }
        for (const k in this.q) { const q = this.q[k], r = k === 'head' ? 7 : 2.5, h = W.h(q.x) - r; if (q.y > h && q.y < h + 40 && this.g > 0) { q.y = h; q.ox = q.x - (q.x - q.ox) * .6; } for (const s of W.rects) if (!s.pass && q.x > s.x && q.x < s.x + s.w && q.y > s.y - r && q.y < s.y + min(s.h, 26)) { q.y = s.y - r; q.ox = q.x - (q.x - q.ox) * .6; } }
      }
    }
    joints() {
      const o = {}; for (const k in this.q) o[k] = [this.q[k].x, this.q[k].y];
      o.sh = [lerp(o.hip[0], o.neck[0], .9), lerp(o.hip[1], o.neck[1], .9)]; o.ha = Math.atan2(o.head[0] - o.neck[0], o.neck[1] - o.head[1]); o.f1 = o.f2 = 0; return o;
    }
  };
}
