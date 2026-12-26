'use strict';
/* LULL — further set pieces, called from the chapters */
{
  const { sin, cos, abs, max, min, PI, floor } = Math, { clamp } = G, E = G.E, fn = o => new E.Fn(o);
  const near = (b, C, x, r = 400) => b.W.ents.filter(e => e instanceof C && abs(e.x - x) < r).sort((p, q) => abs(p.x - x) - abs(q.x - x))[0];
  G.W_hx = (W, x) => { const p = W.pts; for (let i = p.length - 1; i > 0; i--) if (p[i - 1][0] <= x) { const a = p[i - 1], b = p[i], d = b[0] - a[0]; return d < .01 || x > b[0] ? b[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / d; } return 0; };
  G.X = {
    /* I: up the mast of a wreck and off the end of it */
    mast(L) {
      L.beat('the wreck', (x, y) => {
        L.roll(620, 4); L.cliff(-300).roll(260, 5); L.grass(x, x + 120, 14); L.grass(x + 625, L.x, 14);
        L.deco(x + 60, y - 470, x + 640, y + 20, c => { c.save(); c.translate(x + 300, y + 4); c.rotate(-.05); c.beginPath(); c.moveTo(-190, -84); c.quadraticCurveTo(-150, 14, -70, 16); c.lineTo(110, 16); c.quadraticCurveTo(170, 6, 196, -96); c.lineTo(178, -92); c.lineTo(-176, -72); c.fill(); c.fillRect(-6, -430, 11, 380); c.fillRect(-92, -352, 180, 7); c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -428); c.lineTo(-180, -84); c.moveTo(0, -428); c.lineTo(188, -98); c.stroke(); c.restore(); }, 0);
        L.plat(x + 116, y - 72, x + 480, y - 88, { t: 9 }); L.box(x + 66, y - 36, 54, 40, 'wood'); L.add(new E.Ladder({ x: x + 284, y0: y - 352, y1: y - 82 })); L.box(x + 196, y - 352, 186, 9, 'beam', { thru: true }); L.add(new E.Rope({ x: x + 480, y: y - 640, L: 270 })); L.deco(x + 380, y - 660, x + 760, y - 600, c => { c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 860, y - 560); c.quadraticCurveTo(x + 640, y - 670, x + 470, y - 641); c.stroke(); }, 0); L.boat(x + 214, y - 366); L.tree(x + 760, y - 300, 420, 44); L.cam(x + 40, x + 700, { z: .86, oy: -180 });
      }, function* (b) { const { x, y } = this; yield* b.go(x + 50); yield* b.hop(x + 94); yield* b.hop(x + 150); yield* b.go(x + 284, { nojump: 1 }); yield* b.climb(true, y - 352); yield* b.until(() => b.p.st === 'n' && b.p.onGround, 2); yield* b.go(x + 372, { nojump: 1 }); yield* b.runJump(x + 376, 1, { keep: true }); yield* b.swing(1, { a: .3 }); yield* b.go(this.x1 - 20); });
    },
    /* I: something must stay behind on the plate */
    boathouse(L) {
      L.beat('the boathouse', (x, y) => {
        L.roll(140, 3); const px = L.x; L.go(300).cliff(-92).go(200).cliff(92).go(620); L.grass(x, px, 14); const c = L.crate(px + 370, y - 92, 58, 58); L.add(new E.Plate({ x: px + 130, y, w: 76, sig: 'bh', need: 1.5 })); L.add(new E.Mover({ x: px + 900, y: y - 170, w: 26, h: 170, path: [[px + 900, y - 170], [px + 900, y - 336]], mode: 'sig', when: 'bh', speed: 120, style: 'gate' })); L.box(px + 484, y - 114, 16, 24, 'wood'); L.box(px + 40, y - 380, 930, 18, 'roof'); L.box(px + 890, y - 364, 46, 194, 'wood'); L.box(px + 40, y - 364, 12, 230, 'wood', { pass: true }); L.deco(px + 40, y - 364, px + 940, y, c => { c.globalAlpha = .7; for (let i = 0; i < 23; i++) c.fillRect(px + 44 + i * 39, y - 364, 37.5, 364); }, -1); L.hint(x, px + 900, c); L.cam(x + 60, px + 980, { oy: -165, z: .98 }); L.boat(px + 640, y - 156); L.plat(px + 600, y - 142, px + 680, y - 142, { t: 9 });
      }, function* (b) { const px = this.x + 140, c = near(b, E.Crate, px + 400); yield* b.go(px + 318); yield* b.hop(c.x + 29); yield* b.hop(c.x + 78); yield* b.crate(c, 1, px + 236); yield* b.until(() => c.y + c.h > this.y - 4, 4); if (abs(c.x - px - 136) > 20) { yield* b.go(c.x - 60, { nojump: 1 }); yield* b.crate(c, -1, px + 140); yield* b.hop(c.x + 29); yield* b.hop(c.x + 100); } yield* b.until(() => b.W.sig.bh, 3); yield* b.go(this.x1 - 20); });
    },
    /* II: the flowers close behind you */
    brambles(L, wood) {
      L.beat('bramble sea', (x, y) => { L.roll(260, 4); const px = L.x; L.pit(1090, 170); L.add(new E.Hazard({ x: px + 4, y: y + 118, w: 1082, h: 54 })); L.roll(260, 4); if (wood) wood(x, L.x, y, 23); L.grass(x, px, 13); L.grass(px + 1096, L.x, 13);[[100, 0, 0], [262, -34, 2], [430, 8, 1], [610, -40, 4], [790, -10, 3], [960, -46, 6]].forEach(([a, h, n]) => L.add(new E.Bloom({ x: px + a, y: y + h - 4, stem: 170 + h, T: 3.6, note: n }))); L.boat(px + 610, y - 176); L.cam(x + 160, L.x, { z: .88, oy: -140 }); }, function* (b) { const px = this.x + 260; yield* b.go(px - 14); const X = [100, 262, 430, 610, 790, 960]; yield* b.hum(); yield* b.wait(.3); for (let i = 0; i < 6; i++) { yield* b.hop(px + X[i]); yield* b.go(px + X[i] + 30, { nojump: 1, run: 1 }); if (b.p.humCd <= 0 && i < 5) { yield* b.hum(); yield* b.t(8); } } yield* b.hop(px + 1120); yield* b.go(this.x1 - 20); });
    },
    /* II: a hollow oak, climbed from the inside */
    hollow(L, wood) {
      L.beat('the hollow oak', (x, y) => {
        L.roll(560, 4).cliff(-560).roll(260, 5); if (wood) wood(x + 700, L.x, y - 560, 25); L.grass(x, x + 120, 13); L.grass(x + 570, L.x, 13); L.box(x + 130, y - 760, 34, 650, 'earth'); L.deco(x + 150, y - 900, x + 570, y + 4, c => { c.globalAlpha = .82; c.fillRect(x + 150, y - 900, 420, 910); c.fillStyle = 'rgba(200,214,212,.16)'; c.beginPath(); c.ellipse(x + 330, y - 430, 26, 44, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 440, y - 180, 18, 28, 0, 0, 7); c.fill(); }, -1);
        for (const [a, h, w] of [[370, 84, 100], [220, 168, 100], [180, 420, 90], [450, 500, 110]]) L.box(x + a, y - h, w, 13, 'wood', { thru: true }); for (const [a, h] of [[340, 252], [466, 330], [324, 420]]) L.add(new E.Fall({ x: x + a, y: y - h, w: 86, h: 13, delay: .55, back: 4 })); L.add(new E.Ladder({ x: x + 226, y0: y - 420, y1: y - 210, vine: true })); L.boat(x + 214, y - 434); L.cam(x + 60, x + 580, { z: .9, oy: -150, fx: x + 350 });
      }, function* (b) { const { x, y } = this; yield* b.go(x + 330); yield* b.up(x + 420, y - 84); yield* b.go(x + 384, { nojump: 1 }); yield* b.up(x + 280, y - 168); yield* b.go(x + 304, { nojump: 1 }); yield* b.up(x + 376, y - 252); yield* b.go(x + 412, { nojump: 1, run: 1 }); yield* b.up(x + 500, y - 330); yield* b.go(x + 480, { nojump: 1, run: 1 }); yield* b.up(x + 376, y - 420); yield* b.go(x + 398, { nojump: 1, run: 1 }); yield* b.up(x + 505, y - 500); yield* b.hop(x + 590); yield* b.go(this.x1 - 20); });
    },
    /* III: it cannot see what does not move, even on a moving raft */
    driftwood(L) {
      L.beat('driftwood', (x, y) => {
        L.roll(220, 3); const px = L.pool(1660, 22, 300); L.roll(300, 4); L.grass(x, px, 14); L.grass(px + 1666, L.x, 14); const m = L.add(new E.Mover({ x: px + 6, y: y + 8, w: 200, h: 14, path: [[px + 6, y + 8], [px + 1456, y + 8]], mode: 'once', speed: 92, style: 'raft', far: true, when: (W, e) => e.go || (W.p.ref === e && (e.go = true)) })); L.add(new E.Heron({ x: px + 800, mode: 'watch', zone: [px + 20, px + 1520], tc: 3.9, to: 2.0, gfix: y + 60 })); for (const a of [500, 880, 1260]) { L.box(px + a, y - 34, 24, 38, 'wood'); L.deco(px + a - 30, y - 60, px + a + 70, y + 300, c => { c.lineCap = 'round'; c.lineWidth = 10; c.beginPath(); c.moveTo(px + a + 12, y - 30); c.quadraticCurveTo(px + a + 30, y + 60, px + a + 14, y + 300); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(px + a + 14, y - 28); c.lineTo(px + a + 46, y - 56); c.stroke(); }, 0); } L.cam(x + 100, L.x, { z: .82, oy: -190 }); for (const q of [300, 720, 1240]) L.reeds(px + q, y + 40, 120, 18, -1, q);
      }, function* (b) { const px = this.x + 220, m = near(b, E.Mover, px + 6); yield* b.go(px - 14, { nojump: 1 }); yield* b.safe(3.2); yield* b.hop(m.x + 60); for (const a of [500, 880, 1260]) { yield* b.until(() => { const q = px + a - (b.p.x + 10), d = m.x + 40 - b.p.x; b.i.x = b.left() > .4 && abs(d) > 5 ? Math.sign(d) : 0; return q < 60 || (b.left() > .75 && b.left() < 1.1 && q < 92 * 3.2 && false); }, 20, 'raft wait'); b.i.x = 1; b.press(20); yield* b.t(4); yield* b.until(() => b.p.x > px + a + 40, 3); b.i.x = 0; yield* b.until(() => b.p.onGround, 3); } yield* b.until(() => { const d = m.x + 90 - b.p.x; b.i.x = b.left() > .4 && abs(d) > 5 ? Math.sign(d) : 0; return m.s >= m.len; }, 14); yield* b.safe(1.5); yield* b.go(m.x + 186, { nojump: 1 }); yield* b.hop(px + 1690); yield* b.go(this.x1 - 20); });
    },
    /* V: the hoist */
    hoist(L, ceilng) {
      L.beat('the hoist', (x, y) => {
        L.go(700).cliff(-240).go(190).cliff(-216).go(320); ceilng(x - 10, x + 60, y - 420); const c = L.crate(x + 150, y, 60, 60, { kind: 'metal' }); const v = L.add(new E.Valve({ x: x + 90, y: y - 34, sig: 'ho', rate: .24, base: 36 })); L.add(new E.Mover({ x: x + 566, y, w: 128, h: 16, path: [[x + 566, y], [x + 566, y - 240]], mode: 'sig', when: 'ho', speed: 90, style: 'wood', rope: y - 700 })); L.add(new E.Ladder({ x: x + 470, y0: y - 240, y1: y })); L.box(x + 410, y - 240, 154, 12, 'beam', { thru: true }); L.box(x + 540, y - 712, 180, 14, 'beam'); L.hint(x, x + 700, c); L.cam(x + 20, x + 960, { z: .86, oy: -170 });
      }, function* (b) { const { x, y } = this, c = near(b, E.Crate, x + 180); yield* b.crate(c, -1, x + 600); yield* b.hold(x + 60, () => b.W.sig.ho >= 1); yield* b.wait(.8); yield* b.go(x + 470, { nojump: 1 }); yield* b.climb(true, y - 240); b.i.x = 1; yield* b.until(() => b.p.st === 'n' && b.p.onGround, 2); b.i.x = 0; yield* b.crate(c, -1, x + 890 - 62); yield* b.hop(c.x + 30); yield* b.hop(x + 920); yield* b.go(this.x1 - 20); });
    },
    /* VI: three lamps up a dead shaft */
    shaft(L, C, lamp) {
      L.beat('the dead shaft', (x, y) => {
        L.go(240); const a = L.x; L.go(420).cliff(-760).go(300); C(x + 40, y - 300); C(a - 30, y - 300); C(a - 29, y - 1120); C(a + 420, y - 1140); C(L.x, y - 1060); L.W.darks.push({ x0: a - 20, x1: a + 420, y0: y - 700, y1: y + 20 }); for (const [q, h, w] of [[0, 180, 160], [230, 180, 190], [60, 380, 330], [0, 570, 200], [300, 570, 120]]) L.box(a + q - (q ? 0 : 30), y - h, w + (q ? 0 : 30), 14, 'beam', { thru: true }); L.add(new E.Ladder({ x: a + 380, y0: y - 180, y1: y })); L.add(new E.Ladder({ x: a + 90, y0: y - 380, y1: y - 180 })); L.add(new E.Ladder({ x: a + 350, y0: y - 570, y1: y - 380 })); L.add(new E.Ladder({ x: a + 408, y0: y - 760, y1: y - 570, exit: 1 })); lamp(a + 210, y - 90, { T: 6.5, hang: 60 }); lamp(a + 240, y - 290, { T: 6.5, hang: 60 }); lamp(a + 190, y - 480, { T: 6.5, hang: 60 }); lamp(a + 330, y - 690, { hang: 200, always: true }); L.boat(a + 40, y - 584); L.cam(a - 60, a + 440, { z: .92, oy: -120, fx: a + 200 });
      }, function* (b) { const { x, y } = this, a = x + 240; yield* b.go(a - 30); yield* b.hum(); yield* b.go(a + 380, { nojump: 1 }); yield* b.climb(true, y - 180); yield* b.until(() => b.p.onGround, 2); yield* b.hum(); yield* b.go(a + 246, { nojump: 1 }); yield* b.hop(a + 130); yield* b.go(a + 90, { nojump: 1 }); yield* b.climb(true, y - 380); yield* b.until(() => b.p.onGround, 2); yield* b.hum(); yield* b.go(a + 350, { nojump: 1 }); yield* b.climb(true, y - 570); yield* b.until(() => b.p.onGround, 2); yield* b.go(a + 406, { nojump: 1, tol: 6 }); yield* b.climb(true, y - 759); yield* b.until(() => b.p.st === 'n' && b.p.onGround, 3); yield* b.go(this.x1 - 20); });
    },
    /* VII: bring your own shelter */
    windbreak(L) {
      L.beat('the windbreak', (x, y) => {
        L.go(260); const a = L.x; L.go(1150).cliff(-200).go(280); const c = L.crate(x + 170, y, 64, 78, { kind: 'stone' }); L.box(x + 60, y - 170, 46, 170, 'stone', { pass: true, hide: true }); L.W.winds.push({ x0: a - 10, x1: a + 1050, y1: y + 20, shelter: [], f: (t, W) => { const p = W.p; if (c.x > p.x - 6 && c.x - p.x < 86) return 0; return -300 + sin(t * 3) * 30; } }); L.add(fn({ x: a + 500, far: true, up(dt, W, e) { if (W.p.x > x && W.p.x < L_x) { e.q = (e.q || 0) - dt; if (e.q < 0) { e.q = 1.5; W.snd('wind', W.p.x, .55); } if (G.vr() < .7) W.parts.push({ x: W.p.x + 500 + G.vr() * 300, y: y - G.vr() * 340, vx: -950, vy: 0, r: 2, a: .3, l: 1.1, t: 0, c: [.85, .9, .95], g: 0, k: 1 }); } } })); const L_x = L.x; for (let i = 0; i < 5; i++) L.art('grave', a + 130 + i * 230, y + 3, 40 + G.hash(i, 5) * 22, 0, -1, i + 20); L.hint(x, a + 1100, c); L.cam(x, L.x, { z: .92, oy: -160 });
      }, function* (b) { const a = this.x + 260, c = near(b, E.Crate, this.x + 200); yield* b.crate(c, -1, a + 1150 - 66); yield* b.hop(c.x + 32); yield* b.hop(a + 1180); yield* b.go(this.x1 - 20); });
    },
    /* VIII: iron does not mind the current */
    stepping(L, spark) {
      L.beat('stepping iron', (x, y) => {
        L.go(1420); const c = L.crate(x + 160, y, 72, 72, { kind: 'metal' }); spark(x + 420, y, 190, {}); spark(x + 850, y, 236, {}); L.W.ents.slice(-2).forEach(e => { delete e.when; }); L.box(x + 730, y - 62, 60, 62, 'metal'); const c2 = L.crate(x + 1210, y, 1, 1, { on: false }); L.box(x + 620, y - 420, 10, 214, 'metal', { pass: true }); L.add(new E.Rope({ x: x + 876, y: y - 400, L: 318 })); L.box(x + 560, y - 420, 560, 20, 'metal'); L.hint(x, x + 700, c); L.cam(x + 60, L.x, { z: .92, oy: -160 });
      }, function* (b) { const { x } = this, c = near(b, E.Crate, x + 196); yield* b.go(x + 146); yield* b.shoveInto(c, x + 420); yield* b.hop(c.x + 36); yield* b.go(c.x + 64, { nojump: 1 }); yield* b.hop(x + 650); yield* b.go(x + 706); yield* b.hop(x + 760); yield* b.go(x + 780, { nojump: 1 }); yield* b.runJump(x + 784, 1, { keep: true }); yield* b.swing(1); yield* b.go(this.x1 - 20); });
    },
    /* IX: the switch is upstairs, or downstairs */
    shelf(L, T) {
      const { H, roof, beam, pin, lampc } = T;
      L.beat('the high shelf', (x, y) => {
        L.go(1460); roof(x, L.x, y); const c = L.crate(x + 250, y, 58, 58, { kind: 'toy', ch: 'E' }); L.box(x + 560, y - 200, 170, 200, 'wood'); L.deco(x + 560, y - 200, x + 730, y, k => { k.fillStyle = 'rgba(170,150,120,.13)'; for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) k.fillRect(x + 572 + j * 17, y - 186 + i * 64, 11, 42 + (j * 7 % 10)); }, 0); L.add(new E.Lever({ x: x + 640, y: y - 200, sig: 'shelf', mode: 'once' })); beam(x + 390, y, { when: 'shelf' }); L.box(x + 1020, y - 204, 70, 204, 'wood'); beam(x + 1180, y, { when: 'shelf' }); lampc(x + 140, y); lampc(x + 860, y); lampc(x + 1330, y); L.furn('horse', x + 90, y, .7); L.hint(x, x + 560, c); L.furn('table', x + 860, y - H, .8, -1, true); L.cam(x, L.x, { oy: -135, z: .98 });
      }, function* (b) { const { x, y } = this, c = near(b, E.Crate, x + 280); yield* b.crate(c, -1, x + 560 - 60); yield* b.hop(c.x + 28); yield* b.hop(x + 590); yield* b.use(x + 640); yield* b.go(x + 580, { nojump: 1 }); yield* b.go(x + 480, { nojump: 1, drop: 400 }); b.i.x = -1; yield* b.until(() => b.p.g < 0, 6); b.i.x = 0; yield* b.until(() => b.p.onGround, 4); b.i.x = 1; yield* b.until(() => b.p.x > x + 470, 5); yield* b.go(this.x1 - 20, { drop: 400 }); });
    },
    /* IX: sing the light on */
    lanterns(L, T) {
      const { H, roof, pin } = T;
      L.beat('the night-lights', (x, y) => {
        L.go(1520); roof(x, L.x, y); const bm = (q, s) => L.add(new E.Flip({ x: x + q, y0: y - H, y1: y, when: s })), lm = (q, h, s, n) => L.add(new E.Lamp({ x: x + q, y: y - h, sig: s, T: 5, r: 190, note: n, range: 420 })); lm(280, 130, 'n1', 0); bm(360, 'n1'); pin(x + 470, y, 270); lm(700, 130, 'n2', 2); bm(800, 'n2'); pin(x + 900, y, 60, true); pin(x + 960, y - 0, 0.1, true); lm(1010, 130, 'n3', 4); bm(1000, 'n3'); pin(x + 1080, y, 250); lm(1290, 130, 'n4', 5); bm(1380, 'n4'); L.boat(x + 900, y - 14); for (const q of [280, 700, 1010, 1290]) L.deco(x + q - 4, y - H, x + q + 4, y, c => { c.fillRect(x + q - 1, y - H, 2, H); }, -1); L.cam(x, L.x, { oy: -135, z: .98 });
      }, function* (b) { const { x } = this, W = b.W; yield* b.go(x + 300); for (const [s, q] of [['n1', 660], ['n2', 860], ['n3', 1290], ['n4', 1480]]) { yield* b.hum(); yield* b.until(() => W.sig[s], 3, s); yield* b.wait(.2); yield* b.go(x + q, { run: 1, drop: 400 }); yield* b.until(() => b.p.onGround, 3); } });
    },
    /* X: the ravine, by rope, in the wind */
    ravine(L) {
      L.beat('the ravine', (x, y) => {
        L.go(300); const px = L.x; L.pit(960, 900); L.go(320); for (const [a, l] of [[104, 330], [430, 330], [716, 330]]) L.add(new E.Rope({ x: px + a, y: y - 350, L: l, wind: t => 90 * max(0, sin(t * 1.1)) })); L.deco(px - 80, y - 400, px + 1040, y - 330, c => { c.lineCap = 'round'; c.lineWidth = 24; c.beginPath(); c.moveTo(px - 80, y - 352); c.lineTo(px + 1040, y - 362); c.stroke(); c.fillStyle = '#ccd5db'; c.fillRect(px - 80, y - 370, 1120, 6); }, 0); L.deco(px + 440, y - 370, px + 500, y + 60, c => { }, 0); L.box(px + 234, y - 20, 116, 900, 'snowstone'); L.box(px + 520, y - 40, 116, 920, 'snowstone'); L.cam(x + 80, L.x, { z: .82, oy: -160 }); L.boat(px + 283, y - 34);
      }, function* (b) { const px = this.x + 300; yield* b.go(px - 60); yield* b.runJump(px - 6, 1, { keep: true }); yield* b.swing(1, { a: .4 }); yield* b.go(px + 300, { nojump: 1 }); yield* b.runJump(px + 340, 1, { keep: true }); yield* b.swing(1, { a: .4 }); yield* b.go(px + 586, { nojump: 1 }); yield* b.runJump(px + 626, 1, { keep: true }); yield* b.swing(1, { a: .5 }); yield* b.go(this.x1 - 20); });
    },
    /* I: let the water do the lifting */
    tide(L) {
      L.beat('low tide', (x, y) => {
        L.roll(260, 3); const px = L.x, B = 232; L.cliff(B).go(620).cliff(-B - 34).roll(280, 4); L.grass(x, px, 14); L.grass(px + 626, L.x, 14); const w = L.water(px - 2, px + 622, y + 40, { rate: 74, fn: W => y + 40 + (B - 54) * G.smooth(0, 1, W.sig.tide || 0) }); const v = L.add(new E.Valve({ x: px - 46, y: y - 34, sig: 'tide', rate: .42, back: .05, base: 36 })); const c = L.crate(px + 300, y + 90, 74, 62, { kind: 'wood', float: true }); L.add(new E.Ladder({ x: px + 14, y0: y, y1: y + B - 8, exit: -1 })); L.rock(px + 150, y + B, 110, 44, 0, 3); L.rock(px + 470, y + B, 140, 50, -1, 4); L.reeds(px + 540, y + B, 90, 14, -1, 8); L.hint(x, px, v); L.hint(px, px + 620, c); L.boat(px + 420, y + B - 12); L.cam(x + 120, L.x - 40, { z: .86, oy: -120 }); L.art('post', px - 12, y, 44, 10, 0);
      }, function* (b) { const { y } = this, px = this.x + 260, c = near(b, E.Crate, px + 337); yield* b.hold(px - 66, () => b.W.sig.tide >= 1); yield* b.until(() => c.y > y + 160 && !c.wet || b.W.waters.some(w => w.x0 === px - 2 && w.y > y + 210), 6, 'ebb'); yield* b.go(px + 60, { nojump: 1, drop: 600 }); yield* b.crate(c, -1, px + 440); yield* b.hop(c.x + 37); yield* b.until(() => c.y < y + 14, 30, 'flood'); yield* b.go(c.x + 62, { nojump: 1 }); yield* b.hop(px + 650); yield* b.go(this.x1 - 20); });
    },
    /* II: a flower holds the stone up exactly as long as you need */
    bough(L, wood) {
      L.beat('the bough', (x, y) => {
        L.go(300).cliff(-150).go(260); const a = L.x; L.cliff(150).go(20); L.pit(110, 150); L.go(250).cliff(-282).go(300); if (wood) wood(x, L.x, y - 80, 33); const c = L.crate(x + 400, y - 150, 60, 60, { kind: 'stone', wt: 2 }); const f = L.add(new E.Bloom({ x: a + 60, y: y - 149, stem: 130, T: 5.4, w: 104 })); L.add(new E.Balance({ ax: a + 26, ay: y, bx: a + 260, by: y - 2, w: 100, range: 128, lo: 0, ret: true, top: y - 560 })); L.box(x + 300, y - 74, 1, 1, 'earth', { hide: true, pass: true }); L.grass(x, x + 296, 12); L.box(x + 236, y - 62, 60, 64, 'earth'); L.hint(x, a + 380, f); L.cam(x + 60, L.x - 60, { z: .9, oy: -170 });
      }, function* (b) { const { x, y } = this, a = x + 560.5, c = near(b, E.Crate, x + 430); yield* b.go(x + 385); yield* b.hum(); yield* b.until(() => b.W.ents.some(e => e instanceof E.Bloom && abs(e.x - a - 60) < 3 && e.o > .8), 3); yield* b.crate(c, -1, a + 44); yield* b.hop(c.x + 30); yield* b.go(a + 130, { nojump: 1, run: 1, drop: 400 }); yield* b.go(a + 310, { run: 1 }); yield* b.until(() => b.p.y < y - 124, 12, 'bough lift'); yield* b.go(a + 348, { nojump: 1, tol: 7 }); yield* b.hop(a + 420); yield* b.go(this.x1 - 20); });
    },
    /* IX: one block for the floor, one for the ceiling */
    blocks(L, T) {
      const { H, roof, pin, beam, lampc } = T;
      L.beat('two blocks', (x, y) => {
        L.go(860); roof(x, x + 1180, y); L.cliff(-206).go(760); roof(x + 1180, x + 1420, y - 206 + 60, 0); const c1 = L.crate(x + 180, y, 60, 60, { kind: 'toy', ch: 'E' }), c2 = L.add(new E.Crate({ x: x + 640, y: y - H, w: 60, h: 60, kind: 'toy', ch: 'N', g: -1 })); L.W.solids.pop(); roof(x + 1180, L.x, y - 206 + 40); lampc(x + 100, y); L.hint(x, x + 860, c1); L.cam(x, L.x, { oy: -150, z: .94 }); L.furn('chair', x + 420, y - H, .8, -1, true); L.furn('lampshade', x + 560, y, .8); L.boat(x + 670, y - H + 74); L.W.ents[L.W.ents.length - 1].draw = function (c) { if (!this.got) { c.translate(this.x, this.y - 12); c.scale(1, -1); G.A.paperBoat(c, 0, 0, 1); } };
      }, function* (b) { const { x } = this, c = near(b, E.Crate, x + 210, 60); yield* b.crate(c, -1, x + 860 - 62); yield* b.hop(c.x + 30); yield* b.hop(x + 890); yield* b.go(this.x1 - 20); });
    },
    /* X: light the way home, one lamp at a time */
    beacons(L) {
      L.beat('the beacons', (x, y) => {
        L.go(300); const g = []; for (const [w, d, k] of [[320, -40, 110], [280, 30, 124], [360, -70, 116], [300, 40, 120]]) { L.pit(k, 600); L.go(w, d); g.push(L.x - w / 2); } L.go(220); g.forEach((q, i) => L.add(new E.Lamp({ x: q, y: G.W_hx(L.W, q) - 130, post: 130, T: 9, r: 250, range: 460, note: i * 2, always: true }))); L.W.ents.slice(-4).forEach(e => e.left = 0); L.add(fn({ x: x + 900, far: true, up(dt, W) { const p = W.p.x; if (p > x - 60 && p < L_x + 60) W.fog = clamp(min((p - x) / 260, (L_x - p) / 240), 0, 1) * (1.25 - .2 * W.ents.filter(e => e instanceof E.Lamp && e.x > x && e.x < L_x && e.left > 0).length); } })); const L_x = L.x; L.cam(x, L.x, { z: .92, oy: -150 });
      }, function* (b) { yield* b.go(this.x + 280); yield* b.hum(); yield* b.go(this.x + 1000); yield* b.hum(); yield* b.go(this.x1 - 20); });
    },
  };
}
