'use strict';
/* LULL — core: maths, seeded randomness, noise */
var G = globalThis.G || (globalThis.G = {});
{
  const { sin, cos, floor, exp, sqrt } = Math;
  G.TAU = Math.PI * 2;
  G.RAD = Math.PI / 180;
  G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.smooth = (a, b, x) => { x = G.clamp((x - a) / (b - a || 1e-9), 0, 1); return x * x * (3 - 2 * x); };
  G.damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
  G.approach = (a, b, d) => a < b ? Math.min(a + d, b) : Math.max(a - d, b);
  G.rng = seed => {
    let a = (seed * 2654435761) >>> 0 || 1;
    const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.r = (a, b) => a + (b - a) * f();
    f.i = (a, b) => floor(a + (b - a + 1) * f());
    f.pick = arr => arr[floor(f() * arr.length)];
    f.chance = p => f() < p;
    return f;
  };
  G.hash = (x, s = 0) => { let h = Math.imul((x | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((s | 0) + 0x1234567, 0xC2B2AE35); h ^= h >>> 13; h = Math.imul(h, 0x27D4EB2F); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  G.noise = (x, s = 0) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return (G.hash(i, s) * (1 - u) + G.hash(i + 1, s) * u) * 2 - 1; };
  G.fbm = (x, s = 0, o = 4) => { let v = 0, a = .5; for (let i = 0; i < o; i++) { v += a * G.noise(x, s + i * 17); x *= 2.03; a *= .5; } return v; };
  G.ik = (ax, ay, tx, ty, l1, l2, bend) => { // two-bone IK: returns mid joint + end
    let dx = tx - ax, dy = ty - ay, d = sqrt(dx * dx + dy * dy) || .001;
    const m = (l1 + l2) * .999; if (d > m) { tx = ax + dx / d * m; ty = ay + dy / d * m; dx = tx - ax; dy = ty - ay; d = m; }
    const lo = Math.abs(l1 - l2) * 1.02 + .01; if (d < lo) d = lo;
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(Math.max(0, l1 * l1 - a * a)) * bend;
    return [ax + dx / d * a - dy / d * h, ay + dy / d * a + dx / d * h, tx, ty];
  };
  G.vr = Math.random; // visual-only randomness (never touches physics)
}
