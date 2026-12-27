// Eight little wood carvings hidden through the chapter, two in each part. Tap one, or walk or hop into it. A found one is
// kept in the save and doesn't come back. They are imagined, and the end card says so.
const JosephFinds = (() => {
  const K = JosephKit, v3 = K.v3, LIST = [["lamb", "lamb"], ["lamp", "oil lamp"], ["donkey", "donkey"], ["tree", "olive tree"], ["star", "star"], ["dove", "dove"], ["fish", "fish"], ["boat", "boat"]];
  let G, mat, live = [], glint, t = 0;
  const add = (g, m, x, y, z, a, b, c) => { m.position.set(x, y, z); m.rotation.set(a || 0, b || 0, c || 0); g.add(m); return m; };
  // each is about .3 across and stands on y = 0, cut in plain facets as if with a knife
  const ball = (rx, ry, rz) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat); m.scale.set(rx, ry, rz); return m; }, peg = (a, b, h, n) => new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n || 6), mat), block = (w, h, d) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  const MAKE = {
    lamb(g) { add(g, ball(.125, .085, .075), 0, .155, 0); add(g, ball(.055, .05, .045), .135, .225, 0); add(g, ball(.02, .035, .015), .12, .24, .045); add(g, ball(.02, .035, .015), .12, .24, -.045); for (const x of [-.07, .07]) for (const z of [-.035, .035]) add(g, peg(.017, .02, .1), x, .05, z); add(g, ball(.03, .025, .025), -.135, .17, 0); },
    lamp(g) { add(g, peg(.07, .085, .025, 10), 0, .012, 0); add(g, ball(.115, .06, .09), 0, .075, 0); add(g, ball(.06, .032, .035), .125, .095, 0, 0, 0, .3); add(g, new THREE.Mesh(new THREE.TorusGeometry(.04, .013, 6, 10), mat), -.125, .095, 0); add(g, ball(.018, .055, .018), .17, .17, 0); },
    donkey(g) { add(g, ball(.125, .07, .065), 0, .185, 0); for (const x of [-.08, .08]) for (const z of [-.032, .032]) add(g, peg(.016, .02, .14), x, .07, z); add(g, ball(.04, .09, .038), .115, .255, 0, 0, 0, -.5); add(g, ball(.07, .035, .034), .175, .31, 0, 0, 0, -.45); add(g, ball(.012, .05, .016), .13, .37, .024); add(g, ball(.012, .05, .016), .13, .37, -.024); add(g, peg(.008, .012, .12), -.135, .16, 0, 0, 0, -.35); },
    tree(g) { add(g, peg(.09, .1, .025, 9), 0, .012, 0); add(g, peg(.026, .042, .15), 0, .09, 0, 0, 0, .12); add(g, ball(.095, .075, .075), -.045, .215, 0); add(g, ball(.085, .07, .07), .065, .225, .015); add(g, ball(.075, .06, .06), 0, .295, -.01); },
    star(g) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .068 : .15; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } const q = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .014, bevelSegments: 1 }); q.center(); add(g, peg(.055, .065, .025, 9), 0, .012, 0); add(g, new THREE.Mesh(q, mat), 0, .15, 0); },
    dove(g) { add(g, peg(.05, .06, .025, 9), 0, .012, 0); add(g, peg(.012, .014, .07), 0, .05, 0); add(g, ball(.105, .06, .055), 0, .125, 0, 0, 0, .25); add(g, ball(.04, .04, .036), .098, .195, 0); add(g, ball(.026, .01, .01), .145, .19, 0); add(g, ball(.075, .014, .04), -.125, .105, 0, 0, 0, .15); for (const z of [-1, 1]) add(g, ball(.07, .03, .012), -.015, .145, z * .055, z * .2, 0, .4); },
    fish(g) { add(g, peg(.05, .06, .025, 9), 0, .012, 0); add(g, peg(.012, .014, .06), 0, .05, 0); add(g, ball(.13, .07, .04), .015, .135, 0); const w = new THREE.Mesh(new THREE.CylinderGeometry(.075, .012, .1, 3), mat); w.scale.z = .35; add(g, w, -.145, .135, 0, 0, 0, Math.PI / 2); add(g, ball(.045, .03, .014), .01, .2, 0, 0, 0, .3); },
    boat(g) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat), d = peg(1, 1, 1, 9); h.scale.set(.17, .095, .075); add(g, h, 0, .1, 0); d.scale.set(.17, .012, .075); add(g, d, 0, .1, 0); add(g, peg(.009, .011, .22), 0, .2, 0); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.13, .02); s.lineTo(0, .17); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false }); add(g, new THREE.Mesh(q, mat), .012, .125, -.007); },
  };
  function init(game) { G = game; mat = new THREE.MeshLambertMaterial({ color: 0xb57a42, emissive: 0x2c1a08, flatShading: true }); }
  function mesh(id) { const g = new THREE.Group(), m = new THREE.Group(); MAKE[id](m); g.add(m); g.body = m; return g; }
  const has = (id) => G.save.finds.includes(id);
  // hides one in a part. `near` is how close Joseph has to come; the part calls touch(x, y, z) with where he is
  function hide(root, id, x, y, z, o) {
    if (has(id)) return null; o = o || {}; const m = mesh(id), f = { id, m, near: o.near || 0, flat: !!o.flat, on: true, t: -1, at: v3(x, y, z), size: o.size || 1, spin: !!o.spin, light: K.sprite("rgba(255,226,150,.95)", .5) };
    m.scale.setScalar(f.size); m.rotation.y = o.turn === undefined ? -.5 : o.turn; m.position.copy(f.at); f.light.position.set(x + .1 * f.size, y + .24 * f.size, z + .14); f.light.material.opacity = 0; root.add(m, f.light); f.root = root; live.push(f); return f;
  }
  // one he went past waits for him again farther on
  function move(id, x, y, z) { const f = live.find((q) => q.id === id); if (!f || f.t >= 0) return; f.at.set(x, y, z); f.m.position.copy(f.at); f.light.position.set(x + .1 * f.size, y + .24 * f.size, z + .14); }
  function clear() { live.forEach((f) => { f.root.remove(f.m, f.light); f.light.material.dispose(); }); live = []; }
  const seen = (f) => { if (f.t >= 0 || !f.on) return null; const p = G.toScreen(f.at.clone().setY(f.at.y + .15 * f.size)); return p.x > 10 && p.x < innerWidth - 10 && p.y > 10 && p.y < innerHeight - 6 ? p : null; };
  function take(f) { if (f.t >= 0) return; f.t = 0; f.light.material.opacity = 0; if (!has(f.id)) G.save.finds.push(f.id); G.keep(); JosephSound.found(); G.buzz(40); const n = G.save.finds.length; G.award("find", n === LIST.length ? "All 8 carvings found!" : `You found the wooden ${LIST.find((q) => q[0] === f.id)[1]}!`, `${n} of ${LIST.length} carvings`); document.querySelector("#award .fd").style.setProperty("--i", LIST.findIndex((q) => q[0] === f.id)); G.good(true); }
  // a finger on it, or the F key and the X button for one in view
  function tap(pt) { let b = null, d = 46; for (const f of live) { const p = seen(f); if (!p) continue; const q = pt ? Math.hypot(p.x - pt.x, p.y - pt.y) : 0; if (q < d) { d = q; b = f; } } if (b) take(b); return !!b; }
  function touch(x, y, z) { for (const f of live) if (f.near && f.t < 0 && f.on && Math.hypot(x - f.at.x, f.flat ? 0 : y - f.at.y, z - f.at.z) < f.near) take(f); }
  function update(dt) { t += dt; for (const f of live) { if (f.t < 0) { f.m.visible = f.on; const k = (t + f.at.x) % 2.6; f.light.visible = f.on && k < .7; f.light.material.opacity = f.light.visible ? Math.sin(k / .7 * Math.PI) * .9 : 0; if (f.light.visible) f.light.scale.setScalar((.2 + .34 * Math.sin(k / .7 * Math.PI)) * Math.max(1, f.size)); if (f.spin && !G.calm) f.m.rotation.y += dt * .8; continue; } if (f.t > 1.2) { f.m.visible = false; continue; } f.t += dt; const u = Math.min(1, f.t / 1.2), e = 1 - Math.pow(1 - u, 3); f.m.position.set(f.at.x, f.at.y + e * .55, f.at.z + e * .25); f.m.rotation.y += dt * (G.calm ? 1 : 5); f.m.scale.setScalar(f.size * (1 + .7 * e) * (u > .8 ? Math.max(.01, (1 - u) / .2) : 1)); } }
  return { LIST, init, mesh, hide, move, clear, tap, touch, update, get live() { return live; } };
})();
