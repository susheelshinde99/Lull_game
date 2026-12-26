'use strict';
/* node test/e2e.js [firstChapter] [lastChapter] — the bot plays the real page, menus and cutscenes included */
const { chromium } = require('playwright'), path = require('path'), http = require('http'), fs = require('fs');
(async () => {
  const root = path.join(__dirname, '..'), srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0].replace(/\/$/, '/index.html'))); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(d); }); }).listen(0);
  const a = +(process.argv[2] || 1), z = +(process.argv[3] || 12), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 640, height: 360 } }), errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/font|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await pg.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction('window.G && G.game && G.game.W', null, { timeout: 20000, polling: 100 });
  await pg.addScriptTag({ content: '(()=>{const module={};' + fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8') + ';window.Bot=module.exports;})()' });
  const out = await pg.evaluate(([a, z]) => {
    const g = G.game, log = [], real = G.R.frame; G.R.preload = () => { }; G.R.frame = () => { }; let t = 0; const tick = () => { g.update(1 / 60); t++; }, prev = {}; let bot = null; g.auto = () => { const i = bot.i, o = { x: i.x || 0, up: !!i.up, down: !!i.down, jump: !!i.jump, grab: !!i.grab, jumpP: !!i.jump && !prev.jump, grabP: !!i.grab && !prev.grab, humP: !!i.hum && !prev.hum }; Object.assign(prev, i); return o; };
    if (a === 1) document.querySelector('#b-begin').click(); else g.play(a - 1, -1);
    for (let c = a - 1; c < z; c++) {
      let n = 0, calm = 0; while (calm < 20 && n < 60 * 60) { calm = g.mode === 'play' && g.ci === c && !g.cine && g.W.p.st !== 'cut' ? calm + 1 : 0; g.any = true; if (!bot) bot = { i: { x: 0 } }; tick(); n++; } if (n >= 3600) { log.push(`chapter ${c + 1} never started (mode ${g.mode}, ci ${g.ci}, cine ${g.cine})`); break; } const W = g.W, t0 = t, wait = n / 60; bot = new Bot(W); let bad = null, deaths0 = g.S.deaths;
      for (const bt of W.beats) { try { const s = bt.solve.call(bt, bot); let k = 0; while (!s.next().done) { tick(); if (++k > 60 * 120) throw Error('stuck'); if (g.S.deaths > deaths0) throw Error('died'); if (g.W !== W || g.mode !== 'play' || (c === 11 && g.cine)) break; } } catch (e) { bad = bt.name + ': ' + e.message; break; } bot.clear(); if (g.W !== W || W.ended) break; }
      log.push(`${c + 1} ${G.CH[c].name}: ${bad ? 'FAIL ' + bad : 'ok'} play ${((t - t0) / 3600).toFixed(2)} min, scenes before ${wait.toFixed(1)}s`); if (bad) break; bot.clear();
    }
    if (z === 12 && g.ci === 11) { let n = 0; while (g.mode !== 'credits' && n++ < 3600) tick(); log.push('credits: ' + (g.mode === 'credits') + ' · ' + document.querySelector('#cr-stats').textContent); g.any = false; for (let i = 0; i < 400; i++) tick(); g.any = true; for (let i = 0; i < 400; i++) tick(); log.push('back at title: ' + (g.mode === 'title')); }
    return { log, t: t / 3600, save: localStorage.getItem('lull.save') };
  }, [a, z]);
  console.log(out.log.join('\n')); console.log('total', out.t.toFixed(1), 'min of game time'); console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join(' | ') : 'no page errors'); await b.close(); srv.close();
})().catch(e => { console.error(e.message); process.exit(1); });
