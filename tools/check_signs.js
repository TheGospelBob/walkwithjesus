// Sign audit (Playwright, needs a local server on :8123): every village sign must have flat open ground
// in front (2 m), clear space behind and beside it, sit off the paths, and be reachable from the village.
// Run: node tools/check_signs.js   (prints each sign; "ok" or what blocks it and the nearest good spot)
const { chromium } = require('playwright');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  const errs=[]; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8123/index.html'); await p.evaluate(()=>{localStorage.setItem('wwj.save','{}'); localStorage.setItem('wwj.quality','5');}); await p.reload(); await sleep(1500);
  await p.evaluate(() => { VG.perf.warned = true;
    const ob = NazWorld.build; NazWorld.build = function (...a) { const r = ob.apply(this, a); const g = r.out.grid; if (!g.__wrapped) { g.__wrapped = true; window.__prev = new Map(); const os = g.solid;
      g.solid = (ax, az, bx, bz) => { if (Math.abs((bz - az) - 0.32) < 1e-6) { const c = g.cell; for (let j = Math.floor((az - g.z0) / c + 1e-6); j <= Math.ceil((bz - g.z0) / c - 1e-6) - 1; j++) for (let i = Math.floor((ax - g.x0) / c + 1e-6); i <= Math.ceil((bx - g.x0) / c - 1e-6) - 1; i++) { const k = j * g.W + i; if (!window.__prev.has(k)) window.__prev.set(k, g.top[k]); } } return os(ax, az, bx, bz); }; } return r; };
    Journals.create(1, 'Test'); document.querySelector('[data-action=continue]').hidden = false; document.querySelector('[data-action=continue]').click(); }); await sleep(10000);
  const r = await p.evaluate(() => {
    const g = VG.maps.out.grid, L = NazWorld.L, S = 1.1;
    const notes = VG.maps.out.spots.filter(s => s.note).map(s => ({ x: s.x, z: s.z - 0.4 }));
    const boxes = notes.map(n => [n.x - 0.82 * S, n.z - 0.36, n.x + 0.82 * S, n.z - 0.04]);
    const inBox = (x, z, bx) => { const c=g.cell, cx=g.x0+Math.floor((x-g.x0)/c)*c, cz=g.z0+Math.floor((z-g.z0)/c)*c; return cx < bx[2]-1e-6 && cx+c > bx[0]+1e-6 && cz < bx[3]-1e-6 && cz+c > bx[1]+1e-6; };
    const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
    const pathD = (x, z) => Math.min(...L.paths.flatMap(pl => pl.slice(1).map((q, i) => segD(x, z, pl[i], q))));
    const props = VG.api.props ? VG.api.props() : [];
    function check(x, z, self) {
      const own = [x - 0.82 * S, z - 0.36, x + 0.82 * S, z - 0.04];
      const selfCells = new Set(); { const bx = boxes[self], c = g.cell; for (let j = Math.floor((bx[1] - g.z0) / c + 1e-6); j <= Math.ceil((bx[3] - g.z0) / c - 1e-6) - 1; j++) for (let i = Math.floor((bx[0] - g.x0) / c + 1e-6); i <= Math.ceil((bx[2] - g.x0) / c - 1e-6) - 1; i++) selfCells.add(j * g.W + i); }
      const cellH = (px, pz) => { const c = g.cell, i = Math.floor((px - g.x0) / c), j = Math.floor((pz - g.z0) / c), k = j * g.W + i; if (selfCells.has(k) && window.__prev.has(k)) return window.__prev.get(k); return g.at(px, pz); };
      const h = (px, pz) => { let m = -1e9; for (const [a, b2] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) m = Math.max(m, cellH(px + a * 0.05, pz + b2 * 0.05)); return m; };
      const base = g.at(x, z + 0.8); if (!(base < 50)) return 'no ground';
      const bad = [];
      for (let px = x - 1.0; px <= x + 1.0001; px += 0.1) for (let pz = z - 0.55; pz <= z + 2.0001; pz += 0.1) {
        const v = h(px, pz); if (v == null) continue;
        if (v > 50 || Math.abs(v - base) > 0.12) { bad.push(pz < z ? 'footprint' : 'front'); }
      }
      // breathing room: nothing tall hugging the sides or back
      for (let px = x - 1.4; px <= x + 1.4001; px += 0.1) for (let pz = z - 0.9; pz <= z - 0.55; pz += 0.1) { const v = h(px, pz); if (v != null && (v > 50 || v - base > 0.3)) bad.push('behind'); }
      for (const pz0 of [z - 0.5, z, z + 0.5]) for (const px of [x - 1.4, x - 1.2, x + 1.2, x + 1.4]) { const v = h(px, pz0); if (v != null && (v > 50 || v - base > 0.3)) bad.push('side'); }
      const reach = self < 0 ? 400 : VG.reachCount({ map: 'out', x, z: z + 1.0, y: base, r: 0.3 }, 400); if (reach < 400) bad.push('enclosed');
      const pd = pathD(x, z - 0.2); if (pd < 1.6) bad.push('onpath');
      for (const pr of props) if (pr.map === 'out' && Math.hypot(pr.x - x, pr.z - (z + 0.6)) < 1.3) bad.push('prop');
      return bad.length ? [...new Set(bad)].join(',') : 'ok';
    }
    return notes.map((n, i) => {
      const now = check(n.x, n.z, i); let best = null;
      if (now !== 'ok') for (let rad = 0.25; rad <= 6 && !best; rad += 0.25) for (let a = 0; a < 32; a++) {
        const x = +(n.x + Math.cos(a / 32 * 6.283) * rad).toFixed(1), z = +(n.z + Math.sin(a / 32 * 6.283) * rad).toFixed(1);
        if (check(x, z, i) === 'ok') { best = [x, z, rad]; break; }
      }
      return { i, x: n.x, z: n.z, now, best };
    });
  });
  r.forEach(x => console.log(JSON.stringify(x)));
  console.log(errs.join('\n')); await b.close();
})();
