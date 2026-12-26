'use strict';
/* LULL — a small language for laying out levels.
   A cursor walks to the right; each beat records its scenery, its puzzle, and a solver the test bot can play. */
{
  const { abs, sin, max, min, PI } = Math, E = G.E;
  G.Level = class {
    constructor(o = {}) { const W = this.W = new G.World(); this.x = 0; this.y = o.y || 0; W.pts = [[-2400, this.y - 40], [-300, this.y - 6], [0, this.y]]; W.x0 = -20; Object.assign(W, o.world || {}); }
    go(dx, dy = 0) { this.x += dx; this.y += dy; this.W.pts.push([this.x, this.y]); return this; }
    cliff(dy) { this.x += .5; this.y += dy; this.W.pts.push([this.x, this.y]); return this; }
    roll(w, a = 8, dy = 0) { const n = max(2, Math.round(w / 70)), x0 = this.x, y0 = this.y; for (let i = 1; i <= n; i++) { const f = i / n; this.W.pts.push([x0 + w * f, y0 + dy * f + (i < n ? G.noise(x0 * .01 + i * .9, 4) * a : 0)]); } this.x = x0 + w; this.y = y0 + dy; return this; }
    pit(w, d) { return this.cliff(d).go(w).cliff(-d); }
    water(x0, x1, y, o = {}) { const w = { x0, x1, y, ...o }; this.W.waters.push(w); return w; }
    /* pit filled with water that drowns */
    pool(w, below = 26, d = 260, o) { const x = this.x, y = this.y; this.pit(w, d); this.water(x - 4, this.x + 4, y + below, o); return x; }
    box(x, y, w, h, style = 'earth', o = {}) { const s = { x, y, w, h, style, dx: 0, dy: 0, snd: { wood: 'wood', beam: 'wood', metal: 'metal', stone: 'stone', brick: 'stone', roof: 'stone', ice: 'ice', snowstone: 'snow' }[style] || 'stone', ...o }; this.W.solids.push(s); return s; }
    plat(x1, y1, x2, y2, o = {}) { const l = { x1, y1, x2, y2, dx: 0, dy: 0, snd: 'wood', ...o }; this.W.lines.push(l); return l; }
    add(e) { this.W.ents.push(e); return e; }
    crate(x, y, w = 60, h = 60, o = {}) { return this.add(new E.Crate({ x, y: y - h, w, h, ...o })); }
    deco(x0, y0, x1, y1, f, z = 0, o) { this.W.decor.push({ x0, y0, x1, y1, f, z, ...o }); return this; }
    /* scenery helpers: z<0 sits just behind the action, tinted by fog */
    tree(x, y, H, seed, z = -1, o) { return this.deco(x - H * 1.15, y - H * 1.45, x + H * 1.15, y + 20, c => G.A.tree(c, x, y, H, G.rng(seed), o), z); }
    trunk(x, y, w, seed, z = -1, top = 1200) { return this.deco(x - w * 5, y - top, x + w * 5, y + 20, c => G.A.trunk(c, x, y, y - top, w, G.rng(seed)), z); }
    art(k, x, y, a, b, z = -1, seed = 1, o) { const s = max(a || 60, b || 60) * 2.2 + 60; return this.deco(x - s, y - s, x + s + (k === 'church' ? 200 : 0), y + s, c => ({ grave: 1, pine: 1, church: 1, pylon: 1 })[k] ? G.A[k](c, x, y, a, G.rng(seed), o || {}) : G.A[k](c, x, y, a, b, G.rng(seed), o), z); }
    bush(x, y, w, h, z = -1, seed = 1) { return this.art('bush', x, y, w, h, z, seed); }
    rock(x, y, w, h, z = -1, seed = 1) { return this.art('rock', x, y, w, h, z, seed); }
    reeds(x, y, H, n, z = -1, seed = 1) { return this.deco(x - n * 6, y - H * 1.4, x + n * 6, y + 10, c => G.A.reeds(c, x, y, H, n, G.rng(seed)), z); }
    furn(k, x, y, s = 1, z = -1, flip) { return this.deco(x - 130 * s, y - 230 * s, x + 130 * s, y + 230 * s, c => { if (flip) { c.translate(0, 2 * y); c.scale(1, -1); } G.A.furn(c, k, x, y, s); }, z); }
    grass(x0, x1, h = 14, reed) { this.W.grass.push({ x0, x1, h, reed, st: reed ? 7 : 6.5 }); return this; }
    cover(x0, x1, h = 92) { this.W.covers.push({ x0, x1 }); this.W.grass.push({ x0: x0 - 14, x1: x1 + 14, h, reed: true, st: 4.6 }); return this; }
    thorn(x, y, w, h = 34) { return this.add(new E.Hazard({ x, y: y - h, w, h })); }
    /* a pit you must not fall into */
    thornPit(w, d = 120) { const x = this.x; this.pit(w, d); this.add(new E.Hazard({ x: x + 4, y: this.y + d - 40, w: w - 8, h: 44 })); return x; }
    cam(x0, x1, o) { this.W.camZones.push({ x0, x1, ...o }); return this; }
    say(k, x, y, o) { return this.add(new E.Prompt({ k, x, y, ...o })); }
    boat(x, y) { return this.add(new E.PaperBoat({ x, y })); }
    trig(x0, x1, fn, o) { this.W.trigs.push({ x0, x1, fn, ...o }); return this; }
    cp(x = this.x + 30, y) { this.W.cps.push({ x, y: y ?? null }); return this; }
    hint(x0, x1, t, y0, y1) { this.W.hints.push({ x0, x1, t, y0, y1 }); return this; }
    beat(name, build, solve) { const b = { name, x: this.x, y: this.y, solve }; if (!name.startsWith('_')) this.cp(this.x + 26, this.cpY); b.cy = this.cpY; build.call(this, this.x, this.y); b.x1 = this.x; b.y1 = this.y; this.W.beats.push(b); return this; }
    end(w = 420) { this.beat('box', (x, y) => { this.roll(w, 3); this.box_ = this.add(new E.MusicBox({ x: x + w - 160, y: this.W.pts.length ? y : y })); this.go(500); }, function* (b) { yield* b.go(this.x + w - 190); yield* b.until(() => b.W.ended, 4); }); return this; }
    done(px = 0) {
      const W = this.W; W.seal(); W.x1 = this.x - 30; for (const c of W.cps) if (c.y === null) c.y = W.h(c.x); for (const e of W.ents) if (e instanceof E.MusicBox && !e.fixY) e.y = W.h(e.x);
      W.p = new G.Player(W, px, W.h(px)); W.killY = W.killY === 1500 ? Math.max(...W.pts.map(p => p[1])) + 600 : W.killY; W.gather(); W.save({ x: px, y: W.h(px) }); return W;
    }
  };
}
