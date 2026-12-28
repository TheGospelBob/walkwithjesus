// Colour looks for the village (Bobby, 2026-12-28: "it feels really washed out and not vibrant"). MOCKUP ONLY, not live.
// VGColor.set("clay" | "bright" | "gold" | "now") switches while the game runs; "now" is the live game, untouched.
//
//   ground: how much colour bare earth and grass keep, and a tint for earth, stone and grass
//   light:  multipliers on the hour's fill light and sun, and colours to lean them toward
//   post:   the finish: vibrance, extra green, extra blue, contrast; green cooler, brightness, orange held back; lift = how far deep shade is opened up
const VGColor = (() => {
  const V3 = (a) => new THREE.Vector3(...a), V4 = (a) => new THREE.Vector4(...a);
  const NOW = { sat: [0.7, 1], dirt: [1.14, 1.13, 1.12], stone: [1.14, 1.13, 1.12], grass: [1, 1, 1], hemi: 1, sun: 1, a: [0, 0, 0, 0], b: [0, 1, 0], lift: 1.1, tint: {} };
  const LOOKS = {
    now: NOW,
    clay: { ...NOW, sat: [0.94, 1.15], dirt: [1.18, 1.13, 1.0], stone: [1.22, 1.2, 1.14], grass: [0.84, 1.07, 0.88], hemi: 0.74, sun: 1.14, a: [0.24, 0.14, 0.4, 0.27], b: [0.3, 1.12, 0.1], lift: 0.5 },
    bright: { ...NOW, sat: [0.98, 1.15], dirt: [1.4, 1.31, 1.12], stone: [1.36, 1.36, 1.32], grass: [0.84, 1.17, 0.9], hemi: 0.95, sun: 1.16, sunC: ["#fff4e0", 0.4], skyC: ["#b0d0ff", 0.3], a: [0.36, 0.14, 0.8, 0.24], b: [0.45, 1.16, 0.08], lift: 0.7 },
    gold: { ...NOW, sat: [1.0, 1.25], dirt: [1.18, 1.02, 0.86], stone: [1.24, 1.15, 1.0], grass: [0.9, 1.14, 0.66], hemi: 0.64, sun: 1.26, sunC: ["#ffb45e", 0.35], skyC: ["#8fa0f0", 0.45], a: [0.2, 0.12, 0.4, 0.32], b: [0.2, 1.14, 0.1], lift: 0.5 },
  };
  const ground = { uCgA: { value: new THREE.Vector2() }, uCgD: { value: V3([1, 1, 1]) }, uCgS: { value: V3([1, 1, 1]) }, uCgG: { value: V3([1, 1, 1]) } };
  const post = { cA: { value: V4([0, 0, 0, 0]) }, cB: { value: V4([0, 1, 0, 0]) } };
  let name = "now", base = null;
  function put(L) { ground.uCgA.value.set(...L.sat); ground.uCgD.value.set(...L.dirt); ground.uCgS.value.set(...L.stone); ground.uCgG.value.set(...L.grass); post.cA.value.set(...L.a); post.cB.value.set(L.b[0], L.b[1], L.b[2] || 0, 0);
    if (L !== NOW && VG.lightNow && VG.lightNow() === "dusk") { ground.uCgA.value.x *= 0.86; post.cA.value.x *= 0.7; post.cB.value.z += 0.06; } }          // the low red sun colours the earth by itself
  function set(n, o) {
    const L = o ? { ...NOW, ...o } : LOOKS[n]; if (!L) return; name = n; put(L);
    const P = VG.LIGHT; base ||= JSON.parse(JSON.stringify(P));
    for (const k in P) {
      const B = base[k], T = P[k], out = !/^interior/.test(k), night = /ight$/.test(k), w = (c, to) => (to && out && !night ? "#" + new THREE.Color(c).lerp(new THREE.Color(to[0]), to[1]).getHexString() : c);
      T.hemi = B.hemi * (out && !night ? L.hemi : 1 + (L.hemi - 1) * 0.3); T.sunI = B.sunI * L.sun; T.sun = w(B.sun, L.sunC); T.sky = w(B.sky, L.skyC);
    }
    post.lift = L.lift;
  }
  ground.uCgA.value.set(...NOW.sat); ground.uCgD.value.set(...NOW.dirt); ground.uCgS.value.set(...NOW.stone); post.lift = 1.1; const lift = () => post.lift;
  return { LOOKS, ground, post: { cA: post.cA, cB: post.cB }, set, lift, get name() { return name; } };
})();
