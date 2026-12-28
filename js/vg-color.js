// Warm clay, the village's colours (Bobby, 2026-12-28: "it feels really washed out and not vibrant", then picked this look
// from three): honey-coloured earth, cream stone, natural greens and firmer shade.
//
//   LIGHT   less light from everywhere at once and a little more sun, so shade is shade (vg-core.js, light presets)
//   ground  how much of its own colour bare earth and grass keep, and a tint for earth, stone and grass (vg-core.js, groundDetail)
//   post    the finish at the top quality levels: more colour in dull things, greens and blues, and a gentle contrast curve
//
// The lower levels have no finish, so there the ground carries a little more of the colour. ?color=old shows the look before.
const VGColor = (() => {
  const old = /[?&]color=old/.test(location.search);
  const NOW = { sat: [0.7, 1], dirt: [1.14, 1.13, 1.12], stone: [1.14, 1.13, 1.12], grass: [1, 1, 1], a: [0, 0, 0, 0], b: [0, 1, 0], lift: 1.1 };
  const CLAY = { sat: [0.94, 1.15], dirt: [1.18, 1.13, 1.0], stone: [1.22, 1.2, 1.14], grass: [0.84, 1.07, 0.88], a: [0.24, 0.14, 0.4, 0.27], b: [0.3, 1.12, 0.1], lift: 0.5 };
  const L = old ? NOW : CLAY, V3 = (a) => ({ value: new THREE.Vector3(...a) });
  const ground = { uCgA: { value: new THREE.Vector2(...L.sat) }, uCgD: V3(L.dirt), uCgS: V3(L.stone), uCgG: V3(L.grass) };
  const post = { cA: { value: new THREE.Vector4(...L.a) }, cB: { value: new THREE.Vector4(...L.b, 0) } };
  let dusk = null, night = 0;
  // the hour's light presets, once, as the village is set up
  function light(P) {
    if (old) return;
    for (const k in P) { const out = !/^interior/.test(k), n = /ight$/.test(k); if (n) continue; P[k].hemi *= !out ? 0.92 : k === "dusk" ? 0.9 : 0.74; P[k].sunI *= 1.14; }
  }
  // once a frame: the low red sun colours the earth by itself, and the night keeps its soft dark
  function tick(hour, finish) {
    if (old) return;
    const d = hour === "dusk" ? 1 : 0, n = /ight$/.test(hour) ? 1 : 0, k = dusk === null ? 1 : 0.02;
    dusk = dusk === null ? d : dusk + (d - dusk) * k; night += (n - night) * k;
    ground.uCgA.value.set(L.sat[0] * (1 - 0.14 * dusk) * (finish ? 1 : 1.12), L.sat[1] * (finish ? 1 : 1.12));
    post.cA.value.set(L.a[0] * (1 - 0.3 * dusk), L.a[1], L.a[2], L.a[3] * (1 - 0.7 * night));
    post.cB.value.set(L.b[0], L.b[1], L.b[2] + 0.06 * dusk, 0);
  }
  return { ground, post, light, tick, jump: () => { dusk = null; }, lift: () => L.lift + (NOW.lift - L.lift) * night };
})();
