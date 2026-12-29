// Nazareth, built for the village engine (js/vg-core.js): a small hill village of a few hundred
// people. Flat-roofed stone houses with outside stairs, a central well, a little market, olive
// groves, terraced hills, a threshing floor, a sheep pasture and the brow of the hill (Luke 4:29).
// The layout follows Bobby's concept map (2026-12-09). Building placement is invented.
//
//   NazWorld.build(api)      builds the outdoor map and every room once
//   NazWorld.L               the layout (also used to paint the village map screen)
const NazWorld = (() => {
  const B = () => VG.Builder();
  const W = 96, D = 72;
  const GT = [0, 0, W, D];                 // ground texture covers the whole outdoor map
  const rnd = VG.rnd;

  // ------------------------------------------------------------ layout
  const L = {
    W, D,
    terraces: [
      { x0: 28, z0: 5, x1: 84, z1: 15, h: 1.0 },
      { x0: 36, z0: 1.5, x1: 78, z1: 8, h: 2.0 },
      { x0: 5, z0: 11, x1: 27, z1: 28, h: 1.0 },          // Mary's terrace
    ],
    ramps: [
      { x0: 52, z0: 15, x1: 54.5, z1: 18, h0: 1, h1: 0, axis: "z" },
      { x0: 60, z0: 8, x1: 62.5, z1: 10.5, h0: 2, h1: 1, axis: "z" },
      { x0: 27, z0: 21.5, x1: 30, z1: 24, h0: 1, h1: 0, axis: "x" },
      { x0: 12.5, z0: 28, x1: 15, z1: 31, h0: 1, h1: 0, axis: "z" },
    ],
    houses: [
      // Mary's house: built like the other homes (Bobby, 2026-12-12; it was the marys_house.glb model) with outside stairs
      // to the roof and a walled courtyard (oven, firewood, hand mill, jars) with a gate on the south side
      { id: "mary", name: "Mary's house", x0: 6.7, z0: 15.7, x1: 13.8, z1: 19.8, h: 3.5, base: 1, door: 8.9, stairs: "e", room: "mary", vine: true, lampDx: 1.2,
        court: true, noDoorJars: true, yard: { x0: 6.75, z0: 15.7, x1: 17.5, z1: 24.0, gate: [12.6, 14.9] } },
      { id: "nbr", x0: 20.5, z0: 13, x1: 25.5, z1: 18, h: 2.6, base: 1, door: 23, locked: "No one is home. The family must be out in the fields." },
      { id: "joseph", name: "Joseph's house", x0: 32, z0: 17, x1: 38, z1: 23, h: 2.9, door: 35, room: "joseph", stairs: "w" },
      { id: "syn", name: "Synagogue", x0: 58, z0: 16, x1: 68, z1: 23, h: 3.7, door: 63, color: "plasterW", locked: "The synagogue is quiet today. The village gathers here on the sabbath.", porch: true },
      { id: "family", name: "The family house", x0: 64, z0: 27, x1: 72, z1: 33, h: 2.8, door: 69, room: "family", upper: { x0: 64, z0: 27, x1: 68, z1: 30.5, h: 2.0 } },
      { id: "hA", x0: 29.5, z0: 30, x1: 35, z1: 35, h: 2.7, door: 32, upper: { x0: 29.5, z0: 30, x1: 32.5, z1: 32.8, h: 2.0 }, locked: "The door is barred. Someone inside calls, \"Not now, we're baking!\"" },
      { id: "potter", name: "The potter's house", x0: 28.5, z0: 41, x1: 35, z1: 46, h: 2.8, door: 31.5, room: "potter", color: "plasterR" },
      { id: "hC", x0: 38, z0: 47, x1: 43, z1: 52, h: 2.6, door: 40.5, locked: "No one answers." },
      { id: "weaver", name: "The weaver's house", x0: 53, z0: 28, x1: 59, z1: 33, h: 2.8, door: 56, room: "weaver", stairs: "e" },
      { id: "hE", x0: 56, z0: 54.4, x1: 61, z1: 59.2, h: 2.6, door: 58.5, upper: { x0: 58, z0: 54.4, x1: 61, z1: 57.2, h: 1.9 }, locked: "Only a cat looks out. Nobody is home." },
      { id: "hF", x0: 35, z0: 56, x1: 41, z1: 61, h: 2.7, door: 38, stairs: "e", locked: "The door is shut. You hear a baby crying inside." },
      { id: "hG", x0: 72, z0: 18, x1: 78, z1: 23, h: 2.8, door: 75, stairs: "e", locked: "No one answers.", color: "plasterR" },
      { id: "farm", name: "The farmhouse", x0: 13, z0: 41, x1: 21, z1: 47, h: 2.8, door: 17, room: "farm" },
    ],
    shop: { x0: 39.5, z0: 18, x1: 46, z1: 23, h: 2.5 },
    well: { x: 48, z: 38 },
    plaza: { x: 48, z: 38, r: 7.5 },
    paths: [
      [[48, 18], [48, 30.5]], [[48, 45.5], [48, 72]], [[29, 22.8], [36, 26], [44, 31.5]], [[40.5, 38], [27, 38], [17, 40], [17, 48]],
      [[55.5, 38], [78, 37]], [[52, 43], [62, 47]], [[63, 23.5], [58, 30.5]], [[69, 33.5], [66, 38]], [[35, 23.5], [42, 27]],
      [[31.5, 46.5], [34, 50], [40.5, 52.5]], [[38, 61.5], [44, 63], [48, 63]], [[58.5, 60.5], [52, 63], [48, 63]], [[75, 23.5], [74, 30], [72, 37]],
      [[13.75, 24.3], [13.8, 27], [13.8, 31], [17, 36], [27, 38]], [[53.3, 17.8], [53, 22], [49, 28]], [[23, 18.5], [21.6, 22.4], [19.6, 25.0], [14.6, 25.2]],
      [[56, 33.5], [52, 34]], [[12, 33], [17, 36]],
    ],
    market: { x0: 55, z0: 41, x1: 72, z1: 51 },
    // low stone yard walls in front of two more homes (the widow sits in hers); the house closes the north side
    yards: [
      // Mary's courtyard on her terrace (y0 1): the house closes the west end, her stairs the north-west, the gate faces the lane
      { x0: 6.75, z0: 15.7, x1: 17.5, z1: 24.0, y0: 1, t: 0.45, h: 0.95, gates: { n: [6.7, 15.3], w: [15.7, 19.8], s: [12.6, 14.9] } },
      { x0: 37.4, z0: 52, x1: 43.6, z1: 55.2, t: 0.45, h: 0.7, skip: "n", gates: { w: [51.9, 53.9], s: [39.0, 40.9] } },
      { x0: 34.4, z0: 61, x1: 42.2, z1: 64.6, t: 0.45, h: 0.7, skip: "n", gates: { e: [60.9, 63.7] } },
    ],
    // low dry-stone walls round the market, with a gateway on each side (Bobby's concept map, 2026-12-12)
    marketWall: { x0: 54, z0: 39.4, x1: 73.1, z1: 53.1, t: 0.5, h: 0.8, gates: { n: [61.8, 64.6], s: [62, 65.5], w: [42.4, 46.2], e: [44.5, 47.5] } },
    stalls: [
      { x: 58, z: 43, c: "cloth", goods: "figs" }, { x: 63, z: 42, c: "clothR", goods: "bread" }, { x: 68, z: 43, c: "clothB", goods: "pots" },
      { x: 60, z: 48.5, c: "clothB", goods: "olives" }, { x: 66, z: 48.5, c: "cloth", goods: "cloth" },
    ],
    pasture: { x0: 79, z0: 26, x1: 93, z1: 48, gate: [35, 38.5] },
    grove: { x0: 4, z0: 54, x1: 31, z1: 69 },
    threshing: { x: 11, z: 34, r: 2.8 },
    press: { x: 26, z: 50.5 },
    tower: { x: 73, z: 3, w: 2.6 },
    fields: [{ x0: 52, z0: 63, x1: 61.5, z1: 70, kind: "plough" }, { x0: 74, z0: 52, x1: 93, z1: 68, kind: "wheat" }, { x0: 30, z0: 6, x1: 50, z1: 13.5, kind: "vines" }, { x0: 62.5, z0: 63.2, x1: 72, z1: 70, kind: "garden" }],
    pots: [], stones: [[9, 40.5], [20.5, 55], [30, 57.5], [60.5, 64], [75, 49], [26, 31.5], [57, 46.5], [5.5, 47]],
    areas: [
      { name: "Village Well", x0: 41, z0: 31, x1: 55, z1: 45 },
      { name: "Marketplace", x0: 54, z0: 40, x1: 73, z1: 52 },
      { name: "Sheep Pasture", x0: 78, z0: 25, x1: 94, z1: 49 },
      { name: "Olive Grove", x0: 3, z0: 53, x1: 31, z1: 70 },
      { name: "Terraced Hills", x0: 28, z0: 1, x1: 85, z1: 15 },
      { name: "Carpenter's Shop", x0: 31, z0: 16, x1: 47, z1: 27 },
      { name: "Mary's House", x0: 5, z0: 11, x1: 27, z1: 28 },
      { name: "The Brow of the Hill", sub: "Luke 4:29", x0: 3, z0: 29, x1: 9, z1: 53 },
      { name: "Threshing Floor", x0: 7, z0: 30, x1: 16, z1: 38 },
      { name: "Synagogue", x0: 56, z0: 14, x1: 70, z1: 26 },
      { name: "South Road", sub: "Toward the Jezreel Valley", x0: 44, z0: 62, x1: 52, z1: 72 },
      { name: "Fields", x0: 52, z0: 52, x1: 94, z1: 71 },
    ],
    trees: [],
  };
  // olive and fig trees (no palms: olives, figs and vines suit these hills)
  (function plant() {
    const T = L.trees, add = (x, z, k = "olive", s = 1) => T.push({ x, z, k, s });
    { // the grove in neat rows (Bobby's concept map), with its own little jitter so the rest of the village keeps its random draws
      let sd = 11; const jr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let x = 6.5; x <= 29; x += 4.5) for (let z = 56.2; z <= 68.2; z += 4.0) { if (x < 10 && z > 63) continue; if (Math.hypot(x - 29.3, z - 54.5) < 2.4) continue; add(x + (jr() - 0.5) * 0.3, z + (jr() - 0.5) * 0.3, "olive", 0.9 + jr() * 0.25); }   // (none in front of the grove sign)
      for (let i = 0; i < 42; i++) rnd(); }
    add(9.5, 67.2, "olive", 1.15);                              // the dark corner of the grove (a page hides behind it)
    [[7.4, 13.2], [6.6, 26.2], [24, 25], [44, 26.5], [27, 33], [39.6, 32.8], [51, 31.2], [42, 45], [52, 52], [61, 37], [70, 37], [76, 31],
      [24, 44], [34, 53], [45, 57], [68.2, 55.6], [52, 25], [69, 25], [56, 14.5], [80, 14], [83, 20], [86, 52], [30, 64]].forEach(([x, z], i) => add(x, z, i % 3 === 1 ? "fig" : "olive", 0.85 + rnd() * 0.3));
    for (let x = 38; x <= 76; x += 5) { const tx = x + rnd(), tz = 3.5 + rnd();          // the upper terrace row
      if (Math.abs(tx - L.tower.x) < 2.6) add(79.2, 4.2, "olive", 0.8); else add(tx, tz, "olive", 0.8); }   // keep the watchtower door clear (Bobby, 2026-12-13)
    for (let x = 54; x <= 82; x += 4.5) add(x + rnd(), 11 + rnd() * 2, x % 9 < 4 ? "fig" : "olive", 0.8);
    [[90, 6], [92, 14], [91, 22], [94, 50], [4, 8], [6, 4], [92, 66], [93, 58], [2, 50]].forEach(([x, z]) => add(x, z, "olive", 1.1));
  })();
  // the hillside behind the back wall (Blender: structures/nazareth_backdrop): its olives, and the rocks along the wall's foot
  const BACK_TREES = [[86.79,-19.91,7.33,0.915],[31.75,-22.32,6.68,1.095],[-10.71,-13.85,5.21,0.876],[0.73,-33.62,9.32,1.017],[46.07,-9.17,3.45,1.118],[58.18,-27.08,7.66,0.992],[36.61,-15.05,4.97,0.963],[33.71,-3.89,1.55,1.07],[55.12,-23.55,6.78,0.894],[23.63,-6.41,2.0,1.101],[98.24,-34.62,9.27,1.158],[59.41,-32.14,9.67,0.96],[95.39,-8.36,2.62,1.098],[45.88,-30.62,9.36,0.922],[37.86,-8.63,3.06,0.948],[108.91,-27.61,7.04,0.92],[51.23,-27.04,8.17,0.907],[23.81,-20.63,6.44,1.087],[71.35,-34.48,11.98,1.03],[92.31,-22.28,7.2,0.97],[99.11,-7.41,2.42,0.869],[67.57,-7.18,2.74,0.943],[12.67,-8.48,2.56,0.961],[-14.01,-18.31,6.67,1.085],[24.52,-4.38,1.59,0.939],[22.17,-19.6,6.06,1.145],[51.25,-21.5,6.24,1.102],[-1.44,-5.51,1.95,1.101],[41.46,-23.51,7.19,1.047],[50.2,-15.85,5.3,0.911],[87.98,-26.88,8.93,0.915],[-4.24,-18.83,6.52,1.07],[106.43,-35.64,8.19,0.94],[78.54,-18.26,6.77,1.147],[4.33,-25.48,7.28,1.032],[32.75,-34.04,11.57,0.98],[20.36,-8.75,2.38,0.927]];          // x, z, ground height, size
  const BACK_ROCKS = [[-1.0,2.12,0.56],[0.74,1.82,0.84],[3.04,2.26,0.78],[4.79,2.1,0.48],[6.81,2.09,0.73],[8.87,2.02,0.99],[10.77,2.26,0.82],[12.96,2.27,0.57],[16.21,2.12,0.67],[18.05,1.85,0.76],[21.36,2.25,0.87],[23.35,2.21,0.67],[26.46,2.63,0.71],[29.63,2.13,1.33],[32.66,2.25,0.85],[35.75,2.65,0.85],[38.15,1.89,0.68],[40.98,2.52,1.13],[43.43,2.43,0.56],[46.29,1.94,0.66],[49.32,1.77,0.51],[51.15,1.79,0.67],[53.77,1.76,0.89],[56.55,1.88,1.34],[59.44,1.72,1.5],[62.0,1.79,0.63],[64.23,2.15,1.1],[66.71,2.64,1.42],[68.62,2.56,1.4],[71.15,2.01,0.91],[73.64,2.48,0.51],[75.76,2.18,0.81],[78.37,1.85,1.05],[80.34,2.18,0.98],[82.3,2.09,0.61],[85.65,1.9,0.57],[88.13,2.16,0.5],[91.45,2.23,0.61],[93.83,2.22,0.95],[95.78,2.57,0.8],[2.6,2.3,0.32],[3.5,2.9,0.24],[48.5,2.4,0.3],[92.8,2.5,0.32],[93.6,3.1,0.25]];          // x, z, radius
  for (const [x, z, y, s] of BACK_TREES) L.trees.push({ x, z, y, s, k: "olive", bg: true });

  // ------------------------------------------------------------ painted ground (also the map screen)
  let groundCanvas = null;
  function paintGround() {
    if (groundCanvas) return groundCanvas;
    const PX = 24, cv = document.createElement("canvas"); cv.width = W * PX; cv.height = D * PX;
    const g = cv.getContext("2d"), P = (v) => v * PX;
    // dry tan earth (Bobby's concept map, 2026-12-12): bare limestone soil with olive-green patches,
    // greener inside the village and in the pasture, sparser out toward the rocky edges
    g.fillStyle = "#c8a476"; g.fillRect(0, 0, cv.width, cv.height);
    const blob = (x, z, r, col) => { const gr = g.createRadialGradient(P(x), P(z), 0, P(x), P(z), P(r)); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(P(x - r), P(z - r), P(2 * r), P(2 * r)); };
    for (let i = 0; i < 520; i++) blob(rnd() * W, rnd() * D, 1.5 + rnd() * 4, ["rgba(214,178,128,.5)", "rgba(184,146,100,.4)", "rgba(226,196,150,.45)"][i % 3]);
    const inVil = (x, z) => x > 8 && x < 80 && z > 12 && z < 66;
    for (let i = 0; i < 260; i++) { const x = rnd() * W, z = rnd() * D; if (!inVil(x, z) && rnd() < 0.7) continue; blob(x, z, 1.4 + rnd() * 3.2, rnd() < 0.5 ? "rgba(148,160,78,.55)" : "rgba(128,150,70,.5)"); }
    // terraces a little greener; the pasture lush
    for (const t of L.terraces) { g.fillStyle = "rgba(140,150,74,.28)"; g.fillRect(P(t.x0), P(t.z0), P(t.x1 - t.x0), P(t.z1 - t.z0)); }
    const pa = L.pasture; g.fillStyle = "rgba(118,156,66,.75)"; g.fillRect(P(pa.x0), P(pa.z0), P(pa.x1 - pa.x0), P(pa.z1 - pa.z0));
    for (let i = 0; i < 90; i++) blob(pa.x0 + rnd() * (pa.x1 - pa.x0), pa.z0 + rnd() * (pa.z1 - pa.z0), 1 + rnd() * 2, "rgba(124,176,78,.5)");
    // fields
    for (const f of L.fields) {
      if (f.kind === "plough") { g.fillStyle = "#9a7650"; g.fillRect(P(f.x0), P(f.z0), P(f.x1 - f.x0), P(f.z1 - f.z0)); g.fillStyle = "rgba(60,40,20,.35)"; for (let z = f.z0 + 0.4; z < f.z1; z += 0.9) g.fillRect(P(f.x0), P(z), P(f.x1 - f.x0), P(0.25)); }
      if (f.kind === "wheat") { g.fillStyle = "#d8b860"; g.fillRect(P(f.x0), P(f.z0), P(f.x1 - f.x0), P(f.z1 - f.z0)); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(150,110,40,.5)" : "rgba(250,230,150,.6)"; g.fillRect(P(f.x0 + rnd() * (f.x1 - f.x0)), P(f.z0 + rnd() * (f.z1 - f.z0)), 3, 7); } }
      if (f.kind === "garden") { g.fillStyle = "#94704a"; g.fillRect(P(f.x0), P(f.z0), P(f.x1 - f.x0), P(f.z1 - f.z0)); }
      if (f.kind === "vines") { g.fillStyle = "rgba(120,96,60,.45)"; g.fillRect(P(f.x0), P(f.z0), P(f.x1 - f.x0), P(f.z1 - f.z0)); }
    }
    // the market ground and dirt aprons in front of houses
    const m = L.market; g.fillStyle = "rgba(214,186,140,.85)"; g.fillRect(P(m.x0), P(m.z0), P(m.x1 - m.x0), P(m.z1 - m.z0));
    for (const h of L.houses) { g.fillStyle = "rgba(214,184,140,.7)"; g.fillRect(P(h.x0 - 1.2), P(h.z0 - 0.8), P(h.x1 - h.x0 + 2.4), P(h.z1 - h.z0 + 2.4)); }
    // paths: soft edged, then a lighter core
    g.lineCap = g.lineJoin = "round";
    const stroke = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = P(w); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(P(x), P(z)) : g.moveTo(P(x), P(z)))); g.stroke(); };
    for (const p of L.paths) stroke(p, 3.4, "rgba(150,112,72,.42)");
    for (const p of L.paths) stroke(p, 2.5, "#d6b484");
    for (const p of L.paths) stroke(p, 1.3, "rgba(232,206,160,.6)");
    for (const p of L.paths) for (let i = 0; i < 40; i++) { const k = (rnd() * (p.length - 1)) | 0, u = rnd(); const x = p[k][0] + (p[k + 1][0] - p[k][0]) * u + (rnd() - 0.5) * 1.6, z = p[k][1] + (p[k + 1][1] - p[k][1]) * u + (rnd() - 0.5) * 1.6; g.fillStyle = "rgba(160,130,90,.5)"; g.fillRect(P(x), P(z), 4, 3); }
    // lanes and the well plaza get Bobby's spaced cobblestone (stones set in dirt) in the 3D view (groundDetail, data/tex/toy/cobble.jpg)
    // the plaza: packed earth with cobbles around the well
    const pl = L.plaza;
    let gr = g.createRadialGradient(P(pl.x), P(pl.z), P(1), P(pl.x), P(pl.z), P(pl.r)); gr.addColorStop(0, "#d8c4a0"); gr.addColorStop(0.85, "#dcc296"); gr.addColorStop(1, "rgba(220,194,150,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(P(pl.x), P(pl.z), P(pl.r), 0, 7); g.fill();
    for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = 1.6 + Math.sqrt(rnd()) * 4.2, x = pl.x + Math.cos(a) * r, z = pl.z + Math.sin(a) * r; g.fillStyle = rnd() < 0.5 ? "#bfa884" : "#e2d0ae"; VG.roundRect(g, P(x), P(z), P(0.55 + rnd() * 0.4), P(0.4 + rnd() * 0.3), 5); g.fill(); g.strokeStyle = "rgba(110,90,60,.35)"; g.lineWidth = 1.5; g.stroke(); }
    // threshing floor
    const th = L.threshing; g.fillStyle = "#cdbb98"; g.beginPath(); g.arc(P(th.x), P(th.z), P(th.r), 0, 7); g.fill(); g.strokeStyle = "#9a8668"; g.lineWidth = P(0.3); g.stroke();
    for (let i = 0; i < 160; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * th.r; g.fillStyle = "rgba(230,200,120,.6)"; g.fillRect(P(th.x + Math.cos(a) * r), P(th.z + Math.sin(a) * r), 6, 2); }
    // grass tufts and little flowers
    for (let i = 0; i < 1600; i++) { const x = rnd() * W, z = rnd() * D; g.fillStyle = ["rgba(110,130,56,.45)", "rgba(150,160,80,.45)", "rgba(196,180,110,.4)"][i % 3]; g.fillRect(P(x), P(z), 3, 5); }
    for (let i = 0; i < 90; i++) { const x = rnd() * W, z = rnd() * D; g.fillStyle = ["#f4eee0", "#f0c840", "#e88a9a", "#b8a0e0"][i % 4]; g.beginPath(); g.arc(P(x), P(z), 2.4, 0, 7); g.fill(); }
    groundCanvas = cv;
    return cv;
  }

  // ------------------------------------------------------------ props
  function tree(b, grid, t) {
    const s = t.s, x = t.x, z = t.z;
    if (t.k === "fig") {
      b.cbox("bark", x, 0, z, 0.38 * s, 1.1 * s, 0.38 * s);
      b.cbox("bark", x + 0.25 * s, 0.7 * s, z, 0.25 * s, 0.6 * s, 0.25 * s, { ry: 0.4 });
      const parts = [[0, 1.5, 0, 2.2, 1.0, 2.0], [0.5, 2.0, 0.3, 1.4, 0.8, 1.4], [-0.6, 1.9, -0.2, 1.3, 0.8, 1.3], [0.1, 2.4, -0.3, 1.2, 0.6, 1.1]];
      parts.forEach(([dx, y, dz, w, h, d], i) => b.cbox(i % 2 ? "leafF" : "leafD", x + dx * s, y * s, z + dz * s, w * s, h * s, d * s, { ry: rnd() * 0.6 }));
    } else {
      // olive: a twisted trunk and a silvery, ragged crown
      b.cbox("bark", x, 0, z, 0.42 * s, 0.7 * s, 0.42 * s, { ry: 0.3 });
      b.cbox("bark", x + 0.12 * s, 0.6 * s, z - 0.05, 0.34 * s, 0.7 * s, 0.34 * s, { ry: -0.4 });
      b.cbox("bark", x - 0.3 * s, 1.0 * s, z + 0.1, 0.22 * s, 0.6 * s, 0.22 * s, { ry: 0.8 });
      const n = 6;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd(), r = 0.55 * s; b.cbox(i % 2 ? "leafO" : "leaf", x + Math.cos(a) * r, (1.35 + rnd() * 0.5) * s, z + Math.sin(a) * r * 0.8, (0.9 + rnd() * 0.4) * s, (0.6 + rnd() * 0.3) * s, (0.9 + rnd() * 0.4) * s, { ry: rnd() }); }
      b.cbox("leafO", x, 1.95 * s, z, 1.1 * s, 0.55 * s, 1.0 * s, { ry: rnd() });
    }
    grid.solid(x - 0.35, z - 0.35, x + 0.35, z + 0.35);
  }
  // Bobby's clay olive tree (tree.glb, a Tripo model cut to 7.5k triangles) for every olive and fig: one instanced
  // draw per kind. Each tree gets its own height, spread, turn, slight lean and shade from its spot, so no two
  // match. Figs use the same tree with deeper, fresher green leaves. Only trees near Mary are drawn (like the people).
  // The tree model stands on a little dirt disc. Sink it to ground level and fade its rim into the grass,
  // so the trunk grows out of the ground instead of standing on a plate (Bobby, 2026-12-11)
  const TREE_GROUND = new THREE.Color("#7f7a2e");
  function groundBlend(m, H) {
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : "";
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      if (typeof VGWeather !== "undefined") VGWeather.sway(sh, H);          // the crowns move in the wind
      sh.uniforms.uTreeGround = { value: TREE_GROUND }; sh.uniforms.uTreeH = { value: H };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTreeL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTreeL = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTreeL;\nuniform vec3 uTreeGround;\nuniform float uTreeH;").replace("#include <color_fragment>", `#include <color_fragment>
      { float yl = vTreeL.y / uTreeH, rr = length(vTreeL.xz) / uTreeH;
        float f = (1.0 - smoothstep(0.025, 0.06, yl)) * smoothstep(0.11, 0.26, rr);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTreeGround, f); }`);
    };
    m.customProgramCacheKey = () => key + "tree1";
  }
  function modelTrees(out, g) {
    const geoOf = (name) => {
      const gl = Figures.get(name); if (!gl) return null; let src = null;
      gl.scene.updateMatrixWorld(true); gl.scene.traverse((n) => { if (n.isMesh && !src) src = n; });
      const geo = src.geometry.clone().applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
      const bb = geo.boundingBox; geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
      return { geo, mat: src.material, H: bb.max.y - bb.min.y };
    };
    const hi = geoOf("tree"), lo = geoOf("tree_lo") || hi, H = hi.H;
    const hash = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
    const sets = [];
    for (const kind of ["olive", "fig"]) {
      const list = L.trees.filter((t) => (kind === "fig") === (t.k === "fig")); if (!list.length) continue;
      const m = hi.mat.clone(); VG.seeThrough(m); groundBlend(m, H);          // olives and figs share one leaf green (Bobby, 2026-12-11), so they differ only in size and shape
      // the detailed tree is drawn; a 2.8k-triangle copy casts its shadow (layer 2 = the sun's shadow pass only),
      // and stands in for the drawn one too at the lower quality levels
      const im = new THREE.InstancedMesh(hi.geo, m, list.length), sh = new THREE.InstancedMesh(lo.geo, m, list.length);
      im.castShadow = false; im.receiveShadow = true; sh.castShadow = true; sh.receiveShadow = true; im.frustumCulled = sh.frustumCulled = false;
      sh.layers.set(2);
      const mats = list.map((t) => {
        const r1 = hash(t.x, t.z, 1), r2 = hash(t.x, t.z, 2), r3 = hash(t.x, t.z, 3), r4 = hash(t.x, t.z, 4), r5 = hash(t.x, t.z, 5);
        // each tree its own build: from tall and narrow to low and wide, with a slight lean, all in the same green
        const tall = 0.84 + r5 * 0.36, wide = 1 / Math.sqrt(tall);
        const y = t.bg ? t.y : Math.max(0, g.at(t.x, t.z)), h = 3.1 * t.s * (0.92 + r1 * 0.16) * tall * (kind === "fig" ? 0.9 : 1), k = h / H, kw = k * wide / tall;
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r3 - 0.5) * 0.1, r2 * Math.PI * 2, (r4 - 0.5) * 0.1));
        const mtx = new THREE.Matrix4().compose(new THREE.Vector3(t.x, y - 0.028 * h, t.z), q, new THREE.Vector3(kw * (0.94 + r3 * 0.14), k, kw * (0.94 + r4 * 0.14)));
        const c = 0.94 + r1 * 0.08; return { t, mtx, col: new THREE.Color(c, c, c), ball: VGView.ball(hi.geo, mtx) };
      });
      mats.forEach((o, i) => { for (const m of [im, sh]) { m.setMatrixAt(i, o.mtx); m.setColorAt(i, o.col); } }); im.count = sh.count = 0; out.group.add(im, sh);
      sets.push({ im, sh, mats });
    }
    // only the grid cell under the trunk (paths steer round it); the trunk itself blocks as a round solid added each
    // run in vg-nazareth. A 0.7 m box rounded out to 0.5 m cells stopped Mary up to a metre short of a trunk, an
    // invisible wall under the leaves (Bobby, by the watchtower, 2026-12-19).
    for (const t of L.trees) if (!t.bg) g.solid(t.x - 0.01, t.z - 0.01, t.x + 0.01, t.z + 0.01);
    // only the trees around Mary go to the GPU (a little past the edges of the view, for shadows and the camera's lag);
    // re-picked when she has moved a few steps or the quality level changes
    let lx = 1e9, lz = 1e9, lq = -1;
    const pick = (px, pz, low) => {
      lx = px; lz = pz;
      for (const s of sets) {
        s.near = []; const side = 26 * VG.api.spread();
        for (const o of s.mats) { const dx = o.t.x - px, dz = o.t.z - pz; if (dx > -side && dx < side && dz > -30 && dz < 16) s.near.push(o); }
        s.low = low; s.im.visible = !low; s.sh.layers.mask = low ? 5 : 4;              // low quality: the light copy is drawn as well (layers 0 + 2)
      }
      VGView.again();
    };
    // of those, the detailed trees the camera can see, and the light copies whose shadows reach into the view
    VGView.add(() => {
      if (!out.group.visible) return;
      for (const s of sets) {
        let n = 0, c = 0;
        for (const o of s.near) {
          const b = o.ball; if (!s.low && VGView.sees(b[0], b[1], b[2], b[3])) { s.im.setMatrixAt(n, o.mtx); s.im.setColorAt(n, o.col); n++; }
          if (VGView.shades(b[0], b[1], b[2], b[3])) { s.sh.setMatrixAt(c, o.mtx); s.sh.setColorAt(c, o.col); c++; }
        }
        VGView.sent(s.im, n); VGView.sent(s.sh, c); s.im.visible = n > 0; s.sh.visible = c > 0;
      }
    });
    pick(L.W / 2, L.D / 2, false);
    const prev = out.update;
    out.update = (dt, A) => {
      if (prev) prev(dt, A);
      const p = A.player, q = VG.perf ? VG.perf.level : 0;
      if (p && (Math.hypot(p.x - lx, p.z - lz) > 3 || q !== lq)) { lq = q; pick(p.x, p.z, q >= 4); }
    };
    out.treeSets = sets;
    out.allTrees = () => { for (const s of sets) { s.near = s.mats; s.low = false; s.im.visible = true; } lx = 1e9; VGView.again(); };   // for the map still; the next update re-picks
  }
  // fig leaves: the olive's grey-green turned a deeper, fresher green (trunk and soil untouched)
  // clay jars: Bobby's terracotta pot when it has loaded (turned by a hash of its place, so rows don't look stamped), else blocks
  const hasPot = () => typeof Figures !== "undefined" && Figures.ready("pot");
  function jar(b, x, y, z, s = 1, k = "clay") {
    if (hasPot()) { b.prop("pot", x, y, z, 0.68 * s, ((x * 12.9898 + z * 78.233) * 43758.5453) % 6.283); return; }
    b.cbox(k, x, y, z, 0.42 * s, 0.5 * s, 0.42 * s); b.cbox(k, x, y + 0.5 * s, z, 0.24 * s, 0.14 * s, 0.24 * s); b.cbox("clayL", x, y + 0.62 * s, z, 0.3 * s, 0.05 * s, 0.3 * s);
  }
  const fine = () => typeof VGProps !== "undefined" && VGProps.have;          // the finer props (js/vg-props.js)
  function basket(b, x, y, z, goods) {
    if (fine()) { b.prop("rich:basket", x, y, z, 1.08, (x * 7.3 + z * 3.1) % 6.283); if (goods && !VGProps.heap(b, x, y, z, goods)) b.cbox(goods, x, y + 0.24, z, 0.36, 0.14, 0.36); return; }
    b.cbox("straw", x, y, z, 0.6, 0.32, 0.6);
    if (goods) b.cbox(goods, x, y + 0.32, z, 0.48, 0.08, 0.48);
  }
  function crate(b, x, y, z, s = 1) { if (fine()) { b.prop("rich:crate", x, y, z, s, 0, { sx: 0.88, sz: 0.76 }); return; } b.cbox("wood", x, y, z, 0.7 * s, 0.55 * s, 0.6 * s); }
  function fence(b, grid, x0, z0, x1, z1, gap) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.2);
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
      if (gap && gap(x, z)) continue;
      b.cbox("woodD", x, 0, z, 0.16, 1.05, 0.16);
      if (i < n) { const u2 = (i + 1) / n, x2 = x0 + (x1 - x0) * u2, z2 = z0 + (z1 - z0) * u2; if (!(gap && gap(x2, z2))) { b.box("wood", Math.min(x, x2) - 0.06, 0.55, Math.min(z, z2) - 0.06, Math.max(x, x2) + 0.06, 0.66, Math.max(z, z2) + 0.06); b.box("wood", Math.min(x, x2) - 0.06, 0.88, Math.min(z, z2) - 0.06, Math.max(x, x2) + 0.06, 0.98, Math.max(z, z2) + 0.06); } }
    }
    // the top rail, as high as it looks and exactly as long: it used to block half a metre of the open gateway too
    const at = (i) => [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], open = (i) => !!(gap && gap(...at(i)));
    for (let i = 0; i <= n; i++) {
      if (open(i)) continue; const m = i < n && !open(i + 1) ? 4 : 1;
      for (let k = 0; k < m; k++) { const [x, z] = at(i + k / 4), [x2, z2] = m > 1 ? at(i + (k + 1) / 4) : [x, z]; grid.rect(Math.min(x, x2) - 0.08, Math.min(z, z2) - 0.08, Math.max(x, x2) + 0.08, Math.max(z, z2) + 0.08, 0.98); }
    }
  }
  // A run of dry-stone wall from the clay wall piece (1.5 m long): each piece stretched a little to fit, every other one turned
  // round and each a touch lighter or darker, so the run doesn't repeat. False when the pieces aren't there: then boxes stand in.
  const PIECE = 1.5, SHADES = ["#ffffff", "#f1ece4", "#fff6e6", "#e9e2d8"];
  function stoneRun(b, x0, z0, x1, z1, y, top) {
    if (typeof VGProps === "undefined" || !VGProps.have) return false;
    if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const along = x1 - x0 > z1 - z0, len = along ? x1 - x0 : z1 - z0, t = along ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(len / PIECE)), q = Math.round(x0 * 3 + z0 * 5);
    for (let i = 0; i < n; i++) {
      const m = (i + 0.5) * len / n, flip = (i * 5 + q) % 2 ? Math.PI : 0;
      b.prop("rich:wall", along ? x0 + m : (x0 + x1) / 2, y, along ? (z0 + z1) / 2 : z0 + m, 1, (along ? 0 : Math.PI / 2) + flip, { sx: len / n / PIECE * 1.015, sy: top / 0.95, sz: (t + 0.1) / 0.5, col: SHADES[Math.abs(i * 7 + q) % 4] });
    }
    return true;
  }
  function lowWall(b, grid, x0, z0, x1, z1, h = 0.7) {
    if (stoneRun(b, x0, z0, x1, z1, 0, h + 0.12)) { grid.rect(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), h + 0.12); return; }
    b.box("stone", x0, 0, z0, x1, h, z1, { s: 1.2 }); b.box("stone", x0 - 0.05, h, z0 - 0.05, x1 + 0.05, h + 0.12, z1 + 0.05, { s: 1.2 });
    grid.rect(x0, z0, x1, z1, h + 0.12);
  }

  // the market's walls: each side split at its gateway, a rougher capstone row, and a squat pier either side of each gate
  // dry-stone enclosures (market, house yards, the sheepfold): M = { x0, z0, x1, z1, t, h, gates: { n|s|w|e: [a, b] }, skip: "n" }
  // each side is split at its gateway; a skipped side is left open (a yard's house wall closes it)
  function wallSegs(M) {
    const t = M.t || 0.5, G = M.gates || {}, sk = M.skip || "", out = [];
    const side = (k, a0, a1, mk) => { if (sk.includes(k)) return; const gap = G[k]; if (gap) { if (gap[0] - a0 > 0.2) out.push(mk(a0, gap[0])); if (a1 - gap[1] > 0.2) out.push(mk(gap[1], a1)); } else out.push(mk(a0, a1)); };
    side("n", M.x0, M.x1, (a, b) => [a, M.z0, b, M.z0 + t]);
    side("s", M.x0, M.x1, (a, b) => [a, M.z1 - t, b, M.z1]);
    side("w", M.z0, M.z1, (a, b) => [M.x0, a, M.x0 + t, b]);
    side("e", M.z0, M.z1, (a, b) => [M.x1 - t, a, M.x1, b]);
    return out;
  }
  const marketWallSegs = () => wallSegs(L.marketWall);
  function dryWalls(b, g, M) {
    const h = M.h || 0.8, y = M.y0 || 0;
    for (const [x0, z0, x1, z1] of wallSegs(M)) {
      // lumpy stones: the top steps up and down a little along the wall, so it reads as dry-stone, not a kerb
      // (the side walls stop where the front and back walls begin, so two pieces never stand in one another at a corner)
      const c = (M.t || 0.5) * 0.92, sideways = z1 - z0 > x1 - x0, sk = M.skip || "";
      if (stoneRun(b, x0, sideways && z0 === M.z0 && !sk.includes("n") ? z0 + c : z0, x1, sideways && z1 === M.z1 && !sk.includes("s") ? z1 - c : z1, y, h + 0.1)) { g.rect(x0, z0, x1, z1, y + h + 0.1); continue; }
      const along = x1 - x0 > z1 - z0, len = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(len / 0.9));
      for (let i = 0; i < n; i++) {
        const a = (along ? x0 : z0) + len * i / n, c = (along ? x0 : z0) + len * (i + 1) / n, hh = h + (((i * 7 + Math.round(x0 * 3 + z0 * 5)) % 3) - 1) * 0.06;
        if (along) b.box("stone", a, y, z0, c + 0.01, y + hh, z1, { s: 1.2 }); else b.box("stone", x0, y, a, x1, y + hh, c + 0.01, { s: 1.2 });
      }
      b.box("stone", x0 - 0.05, y + h, z0 - 0.05, x1 + 0.05, y + h + 0.1, z1 + 0.05, { s: 1.2 });
      // exactly as high as it looks: Mary can hop up, stand on the capstones and drop down the other side. Any extra
      // height here is thin air she can stand on or bump into (Bobby's reports, 2026-12-19 and 20)
      g.rect(x0, z0, x1, z1, y + h + 0.1);
    }
    // gate piers
    const P = (x, z) => { if (typeof VGProps !== "undefined" && VGProps.have) { b.prop("rich:pier", x, y, z, 1, Math.round(x + z) % 4 * Math.PI / 2, { sx: 1.03, sy: (h + 0.45) / 1.3, sz: 1.03, col: "#ffffff" }); g.rect(x - 0.36, z - 0.36, x + 0.36, z + 0.36, y + h + 0.45); return; }
      b.cbox("stone", x, y, z, 0.72, h + 0.35, 0.72, { s: 1.2 }); b.cbox("stone", x, y + h + 0.35, z, 0.82, 0.1, 0.82, { s: 1.2 }); g.rect(x - 0.36, z - 0.36, x + 0.36, z + 0.36, y + h + 0.45); };
    const G = M.gates || {}, t2 = (M.t || 0.5) / 2;
    const inX = (x) => x > M.x0 + 0.3 && x < M.x1 - 0.3, inZ = (z) => z > M.z0 + 0.3 && z < M.z1 - 0.3;      // no pier where a gateway runs to a corner
    for (const x of G.n || []) if (inX(x)) P(x, M.z0 + t2); for (const x of G.s || []) if (inX(x)) P(x, M.z1 - t2); for (const z of G.w || []) if (inZ(z)) P(M.x0 + t2, z); for (const z of G.e || []) if (inZ(z)) P(M.x1 - t2, z);
  }
  // Things families keep by the front wall (invented set dressing): sacks of grain, cut wood, a tub of herbs, and a cart by the
  // market. Each only stands where the ground is still free, and nobody walks through it.
  function trimmings(b, g) {
    const put = (kind, x, z, s, ry, o, hw, hd, y = 0) => {
      for (let a = -hw; a <= hw + 0.01; a += hw / 2) for (let c = -hd; c <= hd + 0.01; c += hd / 2) if (Math.abs(g.fine.at(x + a, z + c) - y) > 0.12) return console.debug("no room for", kind, x, z);
      b.prop("rich:" + kind, x, y, z, s, ry, o); g.solid(x - hw, z - hd, x + hw, z + hd);
    };
    const H = (id) => L.houses.find((h) => h.id === id), wall = (id, side, kind) => {
      const h = H(id), x = side < 0 ? h.x0 + 0.75 : h.x1 - 0.75, z = h.z1, y = h.base || 0;
      if (kind === "sacks") put(kind, x, z + 0.42, 0.95, 0.1 * side, {}, 0.5, 0.26, y);
      if (kind === "firewood") put(kind, x, z + 0.42, 1.45, 0, { sz: 0.85 }, 0.42, 0.28, y);
      if (kind === "herbs") put(kind, x, z + 0.36, 0.85, Math.PI / 2, { sx: 0.7 }, 0.5, 0.22, y);
    };
    wall("farm", -1, "sacks"); wall("farm", 1, "firewood"); wall("potter", 1, "firewood"); wall("hA", 1, "herbs"); wall("weaver", -1, "herbs"); wall("family", -1, "sacks"); wall("joseph", 1, "firewood");
    wall("hC", -1, "herbs"); wall("hE", -1, "firewood"); wall("hF", -1, "sacks"); wall("hG", -1, "herbs"); wall("nbr", -1, "herbs"); wall("syn", 1, "herbs");
    for (const [x, z, ry] of L.carts || [[62.4, 44.6, 0.25], [23.6, 47.6, -0.2]]) put("cart", x, z, 1, ry, {}, 1.0, 0.5);
  }
  const marketWalls = (b, g) => dryWalls(b, g, L.marketWall);

  // A flat-roofed house with a parapet, beam ends, a wooden door that swings and (maybe) outside stairs to the roof.
  function house(api, out, h) {
    if (h.model && typeof Figures !== "undefined" && Figures.ready(h.model.name) && Figures.get(h.model.name).heights) return modelHouse(api, out, h);
    if (h.desert && typeof Figures !== "undefined" && Figures.ready("desert_house") && Figures.get("desert_house").heights) return desertHouse(api, out, h);
    const grid = out.grid, b = B(), y0 = h.base || 0, top = y0 + h.h, col = h.color || "plaster";
    const { x0, z0, x1, z1 } = h;
    // stone footing, cut away under the door so the door panel never shares a face with it (that flickered)
    { const g0 = h.door - 0.62, g1 = h.door + 0.62;
      b.box("stone", x0 - 0.1, y0 - 0.3, z0 - 0.1, g0, y0 + 0.42, z1 + 0.1, { s: 1.4 });
      b.box("stone", g1, y0 - 0.3, z0 - 0.1, x1 + 0.1, y0 + 0.42, z1 + 0.1, { s: 1.4 });
      b.box("stone", g0, y0 - 0.3, z0 - 0.1, g1, y0 + 0.42, z1 - 0.04, { s: 1.4, skip: "s" }); }
    b.box(col, x0, y0 + 0.42, z0, x1, top, z1, { skip: "b" });
    if (h.upper) { const u = h.upper; b.box(col, u.x0, top, u.z0, u.x1, top + u.h, u.z1, { skip: "b" }); b.box("roof", u.x0 + 0.2, top + u.h, u.z0 + 0.2, u.x1 - 0.2, top + u.h + 0.05, u.z1 - 0.2); }
    // grid: the footprint is the roof (people can walk on roofs they can reach). Set first, so the parapets, roof
    // jars and baskets below stay on the grid: it used to be written last and wiped them, so Mary could walk straight
    // off a roof (Bobby, 2026-12-19)
    grid.rect(x0, z0, x1, z1, top);
    // parapet with a gap where the stairs arrive. Solid on the grid: as a height (top + 1.6) she could climb it and stand on air (Bobby, 2026-12-19)
    // The gap is 1.6 m: at 1.3 the side parapet's grid cells and the back parapet's left only one 0.5 m cell open on
    // houses that sit on whole metres, too narrow to step through, so their roofs couldn't be reached (Bobby, 2026-12-19)
    const pw = 0.24, ph = 0.36, gapEnd = z0 + 1.6;
    const par = (ax, az, bx, bz) => { b.box(col, ax, top, az, bx, top + ph, bz); grid.rect(ax, az, bx, bz, VG.SOLID); };
    par(x0, z0, x1, z0 + pw); par(x0, z1 - pw, x1, z1);
    if (h.stairs === "w") { par(x0, gapEnd, x0 + pw, z1); } else par(x0, z0, x0 + pw, z1);
    if (h.stairs === "e") { par(x1 - pw, gapEnd, x1, z1); } else par(x1 - pw, z0, x1, z1);
    b.box("roof", x0 + pw, top - 0.02, z0 + pw, x1 - pw, top + 0.03, z1 - pw);
    // beam ends under the roof line, front and sides
    for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.95) b.cbox("wood", x, top - 0.55, z1 + 0.12, 0.17, 0.17, 0.26);
    for (let z = z0 + 0.6; z < z1 - 0.2; z += 1.1) { b.cbox("wood", x0 - 0.12, top - 0.55, z, 0.26, 0.17, 0.17); b.cbox("wood", x1 + 0.12, top - 0.55, z, 0.26, 0.17, 0.17); }
    // windows: small dark openings with a sill
    const win = (x, z, side) => {
      if (fine()) { const o = { sz: 0.42 }, y = y0 + 1.22, s = 1.02; if (side === "s") b.prop("rich:window", x, y, z1 - 0.04, s, 0, o); else b.prop("rich:window", side === "e" ? x1 - 0.04 : x0 + 0.04, y, z, s, side === "e" ? Math.PI / 2 : -Math.PI / 2, o); return; }
      if (side === "s") { b.box("dark", x - 0.3, y0 + 1.45, z1, x + 0.3, y0 + 1.95, z1 + 0.03); b.box("wood", x - 0.4, y0 + 1.38, z1, x + 0.4, y0 + 1.46, z1 + 0.12); }
      else { const xx = side === "e" ? x1 : x0 - 0.03; b.box("dark", xx, y0 + 1.45, z - 0.3, xx + 0.03, y0 + 1.95, z + 0.3); }
    };
    if (x1 - x0 > 5) win(h.vine && fine() ? h.door + 1.75 : h.door > (x0 + x1) / 2 ? x0 + 1.4 : x1 - 1.4, 0, "s");
    if (!h.stairs || h.stairs !== "e") win(0, (z0 + z1) / 2, "e");
    // door: frame, dark opening and a separate swinging panel
    const dx = h.door;
    b.box("wood", dx - 0.72, y0, z1, dx - 0.56, y0 + 2.05, z1 + 0.14); b.box("wood", dx + 0.56, y0, z1, dx + 0.72, y0 + 2.05, z1 + 0.14);
    b.box("wood", dx - 0.8, y0 + 2.0, z1, dx + 0.8, y0 + 2.2, z1 + 0.16);
    b.box("dark", dx - 0.56, y0 + 0.07, z1 - 0.04, dx + 0.56, y0 + 2.0, z1 + 0.01, { skip: "b" });
    b.box("stone", dx - 0.66, y0 - 0.05, z1 - 0.03, dx + 0.66, y0 + 0.07, z1 + 0.46, { skip: "b" });          // threshold stone
    const pivot = new THREE.Group(); pivot.position.set(dx - 0.56, y0, z1 + 0.06);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.98, 0.08), VG.mat("wood").clone());
    panel.position.set(0.56, 0.99, 0); panel.castShadow = true; pivot.add(panel);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.03), VG.mat("woodD")); bar.position.set(0.56, 1.4, 0.05); pivot.add(bar);
    const bar2 = bar.clone(); bar2.position.y = 0.5; pivot.add(bar2);
    if (fine()) { const d = VGProps.dim("door"), k = [1.12 / d[0], 1.98 / d[1], 0.2 / d[2]]; panel.geometry = VGProps.geo("door").clone().scale(...k); panel.material = VGProps.mat.clone(); panel.position.set(0.56, 0, 0.02); panel.receiveShadow = true; pivot.remove(bar, bar2); }
    pivot.userData.openSign = 1;
    // outside stairs along the side, rising toward the back, up to the roof
    if (h.stairs) {
      const e = h.stairs === "e", sx0 = e ? x1 : x0 - 1.1, sx1 = e ? x1 + 1.1 : x0;
      const zTop = z0 + 1.3, zBot = z1 + 0.2, n = Math.max(6, Math.round(h.h / 0.3));
      for (let i = 0; i < n; i++) {
        const za = zBot - (zBot - zTop) * (i + 1) / n, ht = y0 + h.h * (i + 1) / n;
        b.box(col, sx0, y0 - 0.2, za, sx1, ht, za + (zBot - zTop) / n + 0.01, { skip: "b" });
      }
      b.box(col, sx0, y0 - 0.2, z0, sx1, top, zTop, { skip: "b" });       // landing
      // on the grid the stairs are 1.0 m wide: at 1.1 the outer edge rounded out to a whole extra 0.5 m cell, an
      // invisible ledge beside the steps where Mary stood on air (Bobby's report, 2026-12-19)
      const gx0 = e ? x1 : x0 - 1.0, gx1 = e ? x1 + 1.0 : x0;
      grid.ramp(gx0, zTop, gx1, zBot, top, y0, "z");
      grid.rect(gx0, z0, gx1, zTop, top);
      // the stair edge: solid past the back so no one walks off the landing into the wall (solid, not a height:
      // at top + 1.2 it was low enough to hop onto from the landing and stand on air)
      grid.rect(gx0, z0 - 0.3, gx1, z0, VG.SOLID);
      // the ramp rounds out to whole 0.5 m cells and spilled over the roof's edge, so you could step off the roof
      // onto the stairs anywhere along that side: put the parapet back on top of it (only the landing stays open)
      grid.rect(e ? x1 - pw : x0, gapEnd, e ? x1 : x0 + pw, z1, VG.SOLID);
    }
    // roof clutter: a mat of drying figs or flax, jars, a basket
    const rb = (z0 + z1) / 2;
    if (rnd() < 0.7) b.box("straw", x0 + 0.8, top + 0.03, rb - 0.6, x0 + 2.2, top + 0.06, rb + 0.6);
    // pots and baskets are solid: nobody walks through them or balances on top (Bobby's reports, 2026-12-10/11)
    // the jar stands in the front corner away from the stairs: at the back corner it sat in the gap where the stairs
    // come onto the roof, so no one could get up there (Bobby's report, 2026-12-19)
    const jx = h.stairs === "e" ? x0 + 0.8 : x1 - 0.8, jz = h.stairs === "e" ? z1 - 0.8 : z0 + 0.8;
    jar(b, jx, top, jz, 0.9); grid.solid(jx - 0.25, jz - 0.25, jx + 0.25, jz + 0.25);
    if (rnd() < 0.5) { basket(b, x1 - 0.9, top, z1 - 0.9, "fruitG"); grid.solid(x1 - 1.2, z1 - 1.2, x1 - 0.6, z1 - 0.6); }
    // pots by the door and a vine
    if (h.court) court(b, grid, h, y0);
    if (!h.noDoorJars) jar(b, dx + 1.15, y0, z1 + 0.5, 1.1), out.grid.rect(dx + 0.85, z1 + 0.2, dx + 1.45, z1 + 0.8, VG.SOLID);
    if (!h.noDoorJars && rnd() < 0.6) { jar(b, dx - 1.2, y0, z1 + 0.45, 0.8, "clayL"); out.grid.rect(dx - 1.35, z1 + 0.25, dx - 1.05, z1 + 0.65, VG.SOLID); }
    if (h.vine && fine()) b.prop("rich:vine", x1 - 1.2, y0, z1 + 0.1, 0.84, 0, { sx: 0.8, sz: 0.3, sy: 1.12 });
    else if (h.vine) { for (let i = 0; i < 7; i++) b.cbox(i % 2 ? "leafF" : "leaf", x1 - 0.4 - i * 0.35, y0 + 1.6 + Math.sin(i) * 0.5 + i * 0.12, z1 + 0.06, 0.5, 0.45, 0.12); }
    if (h.porch) {
      for (let x = x0 + 1; x <= x1 - 1; x += 2) { b.cbox("plasterW", x, y0, z1 + 1.1, 0.4, 2.6, 0.4); grid.solid(x - 0.25, z1 + 0.85, x + 0.25, z1 + 1.35); }
      b.box("roof", x0 + 0.5, y0 + 2.6, z1, x1 - 0.5, y0 + 2.8, z1 + 1.5);
      b.box("stone", x0, y0, z1, x1, y0 + 0.18, z1 + 1.6);
    }
    if (h.upper) grid.rect(h.upper.x0, h.upper.z0, h.upper.x1, h.upper.z1, top + h.upper.h);
    const hg = new THREE.Group(); hg.add(pivot);
    const meshes = b.build(hg, { own: true }); meshes.push(panel);
    out.group.add(hg);
    out.fades.push({ x0, x1, z0, z1, h: top + (h.upper ? h.upper.h : 0), meshes });
    h.pivot = pivot; h.top = top;
    return h;
  }

  // Mary's courtyard: a clay bread oven with its firewood, a hand mill, water and oil jars in the corners, and figs
  // and flax drying on the roof. (Mary's own water jar by the door is the chapter's, so the house puts none there.)
  function court(b, grid, h, y0) {
    const S = (ax, az, bx, bz) => grid.rect(ax, az, bx, bz, VG.SOLID), top = y0 + h.h;
    if (fine()) b.prop("rich:oven", 16.3, y0, 17.25, 0.98, 0); else b.cbox("clay", 16.3, y0, 17.3, 1.1, 0.7, 1.1); if (!fine()) b.cbox("clayL", 16.3, y0 + 0.7, 17.3, 0.8, 0.22, 0.8); if (!fine()) b.cbox("dark", 16.3, y0 + 0.92, 17.3, 0.36, 0.03, 0.36);
    if (!fine()) b.cbox("dark", 16.3, y0 + 0.12, 17.86, 0.4, 0.34, 0.03); S(15.7, 16.7, 16.9, 17.9);
    if (fine()) b.prop("rich:firewood", 16.42, y0, 19.3, 1.5, Math.PI / 2, { sx: 1.05 });
    else for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) b.box(j % 2 ? "bark" : "woodD", 15.8 + j * 0.42 + i * 0.21, y0 + i * 0.2, 18.75, 16.18 + j * 0.42 + i * 0.21, y0 + 0.2 + i * 0.2, 19.85);
    S(15.8, 18.75, 17.05, 19.85);          // 0.9 m clear of the stairs: at 0.6 m whoever dropped off them was shut in behind the oven (Bobby, 2026-12-20)
    if (fine()) b.prop("rich:mill", 7.7, y0, 21.6, 1, 0.6); else b.cbox("stone", 7.7, y0, 21.6, 0.95, 0.24, 0.95); if (!fine()) b.cbox("rock", 7.7, y0 + 0.24, 21.6, 0.7, 0.16, 0.7); if (!fine()) b.box("woodD", 7.82, y0 + 0.4, 21.55, 7.9, y0 + 0.62, 21.63); S(7.2, 21.1, 8.2, 22.1);
    jar(b, 7.5, y0, 23.25, 1.2); jar(b, 8.3, y0, 23.35, 0.85, "clayL"); S(7.1, 22.85, 8.6, 23.65);
    jar(b, 16.75, y0, 23.2, 1.1); jar(b, 16.0, y0, 23.4, 0.8, "clayL"); S(15.7, 22.8, 17.1, 23.65);
    b.box("straw", h.x0 + 0.7, top + 0.03, h.z0 + 0.8, h.x0 + 2.6, top + 0.06, h.z0 + 2.2);
    for (let i = 0; i < 9; i++) b.cbox(i % 3 ? "fruitG" : "bread", h.x0 + 3.2 + (i % 3) * 0.3, top + 0.03, h.z0 + 1.1 + Math.floor(i / 3) * 0.3, 0.16, 0.08, 0.16);
  }

  // A house from a Blender model (Bobby's Tripo clay house) with its own walkable height grid. The grid is in
  // model units (y=0 the courtyard floor); each game cell takes the highest model cell under its middle 0.4 m,
  // so thin walls never fall between cells. Then the stairs become a smooth ramp, and parapets are raised out of
  // hopping reach so nobody tumbles off the roof. The door has no swinging panel (the model's door is carved).
  function modelHouse(api, out, h) {
    const M = h.model, gl = Figures.get(M.name), HJ = gl.heights, k = M.k, y0 = h.base || 0, grid = out.grid;
    const s = gl.scene.clone(true); s.scale.setScalar(k); s.position.set(M.x, y0 + 0.04, M.z);          // a hair above the terrace so its ground never shows through the courtyard floor
    const meshes = [];
    s.traverse((n) => { if (n.isMesh) { n.material = n.material.clone(); n.castShadow = true; n.receiveShadow = true; meshes.push(n); } });
    out.group.add(s);
    const W = (mx) => M.x + mx * k, Zw = (mz) => M.z + mz * k;          // model -> world
    const c = HJ.cell, HT = HJ.heights, roofTop = HJ.parapet;
    const sample = (x, z) => {
      const ax = (x - 0.2 - M.x) / k, bx = (x + 0.2 - M.x) / k, az = (z - 0.2 - M.z) / k, bz = (z + 0.2 - M.z) / k;
      const i0 = Math.max(0, Math.ceil((ax - HJ.x0) / c - 0.5)), i1 = Math.min(HJ.nx - 1, Math.floor((bx - HJ.x0) / c - 0.5));
      const j0 = Math.max(0, Math.ceil((az - HJ.z0) / c - 0.5)), j1 = Math.min(HJ.ny - 1, Math.floor((bz - HJ.z0) / c - 0.5));
      let m = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) m = Math.max(m, HT[j][i]);
      return m;
    };
    const roof = y0 + 4.7 * k;
    grid.rect(W(HJ.x0), Zw(HJ.z0), W(HJ.x0 + HJ.nx * c), Zw(HJ.z0 + HJ.ny * c), (x, z, old) => {
      const m = sample(x, z); if (m <= 0) return old;
      const mx = (x - M.x) / k, mz = (z - M.z) / k, B0 = HJ.block;
      const onRoof = mx > B0.x0 + 0.7 && mx < B0.x1 - 0.7 && mz > B0.z0 + 0.7 && mz < B0.z1 - 0.7;
      if (m > roofTop && !onRoof) return roof + 1.2;                      // parapets: too tall to hop onto
      if (m > 1.4 && m < 3) return Math.max(old, y0 + m * k + 0.35);      // courtyard walls: no hopping over them
      return Math.max(old, y0 + Math.min(m, 4.75) * k);                   // the roof's clay bumps, evened out
    });
    // the stairs: a smooth ramp, two cells wide, between solid walls, up to a flat top at the back; from there a
    // step west onto a ledge and another onto the roof (each step 0.22-0.3, within a stride)
    const S = HJ.stairs, q = (v) => Math.round(v * 2) / 2;
    const gx0 = q(W(S.x0)), gx1 = q(W(S.x1)), zTop = q(Zw(-3.4)), zBot = Zw(S.zBot), lz0 = q(Zw(S.landing.z0)), zFront = Zw(HJ.block.z1);
    const hTop = y0 + 4.0 * k;
    grid.ramp(gx0, zTop, gx1, zBot, hTop, y0 + S.hBot * k, "z");
    grid.rect(gx0, lz0, gx1, zTop, hTop);
    grid.rect(gx0 - 0.5, lz0, gx0, zTop, y0 + 4.4 * k);                   // the ledge onto the roof
    grid.rect(gx1, lz0, gx1 + 0.5, zFront, VG.SOLID);                     // outer stair wall
    grid.rect(gx0 - 0.5, zTop, gx0, zFront, VG.SOLID);                    // inner stair wall (the roof's parapet side)
    grid.rect(gx0 - 0.5, lz0 - 0.5, gx1 + 0.5, lz0, roof + 1.2);          // parapet behind the stair top
    out.fades.push({ x0: h.x0, x1: h.x1, z0: h.z0, z1: h.z1, h: roof + 0.5, meshes });
    h.pivot = null; h.top = roof; h.obj = s;
    return h;
  }

  // Bobby's desert house (structures/home_1): a two-storey clay house with outside stairs and a walled front yard.
  // Locked homes only: its back sits on the old house block and its yard runs south. The height grid (Blender,
  // heights / model depth, row 0 at the back) makes the walls solid and the yard floor walkable.
  function desertHouse(api, out, h) {
    const gl = Figures.get("desert_house"), HJ = gl.heights, D = 6.6, w = HJ.w * D, y0 = h.base || 0, grid = out.grid;
    const cx = (h.x0 + h.x1) / 2, zb = h.z0 - 0.4, lx = cx - w / 2;
    const s = Figures.propMesh("desert_house", 0.4091 * D);          // model height / depth = 0.409
    s.position.set(cx, y0, zb + D / 2); s.rotation.y = 0;
    const meshes = [];
    s.traverse((n) => { if (n.isMesh) { n.material = n.material.clone(); VG.seeThrough(n.material); meshes.push(n); } });
    out.group.add(s);
    // Each 0.5 m game cell looks at the model cells whose centres fall inside it: mostly wall is solid, otherwise
    // it's floor at the highest walkable height. (Writing model cells one by one let a yard floor cell overwrite the
    // thin wall next to it, so Mary walked through the walls. Bobby's report, 2026-12-12.)
    const c = HJ.cell * D, gc = grid.cell, acc = new Map();
    for (let j = 0; j < HJ.ny; j++) for (let i = 0; i < HJ.nx; i++) {
      const v = HJ.heights[j][i]; if (v < 0) continue;
      const x = lx + (i + 0.5) * c, z = zb + (j + 0.5) * c, hy = v * D;
      const gi = Math.floor((x - grid.x0) / gc), gj = Math.floor((z - grid.z0) / gc), k = gj * 100000 + gi;
      const a = acc.get(k) || { gi, gj, n: 0, wall: 0, top: -1e9 }; a.n++;
      if (hy > 0.55) a.wall++; else a.top = Math.max(a.top, y0 + hy);
      acc.set(k, a);
    }
    for (const a of acc.values()) {
      const x = grid.x0 + a.gi * gc, z = grid.z0 + a.gj * gc;
      grid.rect(x + 0.01, z + 0.01, x + gc - 0.01, z + gc - 0.01, a.wall / a.n >= 0.34 ? VG.SOLID : a.top);
    }
    // the door: the tall block's front, left of the side wing (column 23.5 of 44, row 20 of 48)
    h.door = lx + (23.5 / HJ.nx) * w; h.dz = zb + (20 / HJ.ny) * D; h.dy = y0 + 0.28;
    out.fades.push({ x0: lx, x1: lx + w, z0: zb, z1: zb + D * 0.72, h: y0 + 0.4091 * D + 0.3, meshes });
    h.pivot = null; h.obj = s;
    return h;
  }

  // a sloped wedge of ground for a ramp: its top uses the painted ground texture
  function earthRamp(r, gmat) {
    const pos = [], uv = [], idx = [];
    const H = (x, z) => (r.axis === "z" ? r.h0 + (r.h1 - r.h0) * (z - r.z0) / (r.z1 - r.z0) : r.h0 + (r.h1 - r.h0) * (x - r.x0) / (r.x1 - r.x0));
    const NX = r.axis === "x" ? 8 : 2, NZ = r.axis === "z" ? 8 : 2;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = r.x0 + (r.x1 - r.x0) * i / NX, z = r.z0 + (r.z1 - r.z0) * j / NZ;
      pos.push(x, H(x, z) + 0.005, z); uv.push(x / W, 1 - z / D);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d, a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry();
    // the open sides: earth cheeks that follow the slope down to the ground
    const top = idx.length, side = (x0, z0, x1, z1) => {   // a vertical face from (x0,z0) to (x1,z1) under the slope
      const n = 8, base = pos.length / 3;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n, u = (Math.abs(x1 - x0) > Math.abs(z1 - z0) ? x : z) / 1.6; pos.push(x, -0.6, z, x, H(x, z), z); uv.push(u, -0.6 / 1.6, u, H(x, z) / 1.6); }
      for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2); }   // both windings
    };
    if (r.axis === "z") { side(r.x0, r.z0, r.x0, r.z1); side(r.x1, r.z0, r.x1, r.z1); } else { side(r.x0, r.z0, r.x1, r.z0); side(r.x0, r.z1, r.x1, r.z1); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("bev", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 4).fill(0), 4));
    g.setIndex(idx); g.addGroup(0, top, 0); g.addGroup(top, idx.length - top, 1);
    // flat normals: up for the slope, sideways for the cheeks
    const nr = []; for (let i = 0; i < pos.length / 3; i++) nr.push(0, 1, 0);
    for (let i = (NX + 1) * (NZ + 1); i < pos.length / 3; i++) { if (r.axis === "z") nr.splice(i * 3, 3, pos[i * 3] < (r.x0 + r.x1) / 2 ? -1 : 1, 0, 0); else nr.splice(i * 3, 3, 0, 0, pos[i * 3 + 2] < (r.z0 + r.z1) / 2 ? -1 : 1); }
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3));
    const m = new THREE.Mesh(g, [gmat, VG.mat("hill")]); m.receiveShadow = true; m.castShadow = true; return m;
  }
  // The well's stone ring as one closed ten-sided wall. It used to be ten overlapping boxes: their tops shared one
  // plane with different texture coordinates (z-fighting that shimmered along the rim as the camera moved) and thin
  // end faces poked out at every outer corner (bright seams that flickered). Bobby's videos, 2026-12-19.
  function wellRing(x, z) {
    const N = 10, H = 0.85, AO = 1.25, AI = 0.75, s = 1, k = 1 / Math.cos(Math.PI / N);
    const pos = [], nrm = [], uv = [], bev = [], idx = [];
    const quad = (p, n, t) => { const b = pos.length / 3; for (let i = 0; i < 4; i++) { pos.push(...p[i]); nrm.push(...n); uv.push(...t[i]); bev.push(0, 0, 0, 0); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const V = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    const side = 2 * Math.tan(Math.PI / N);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, a0 = a - Math.PI / N, a1 = a + Math.PI / N, nx = Math.cos(a), nz = Math.sin(a);
      const ro = AO * k, ri = AI * k, uo = i * side * AO / s, ui = i * side * AI / s;
      // outer wall (faces out), inner wall (faces in), flat top: no two faces share a plane
      quad([V(a1, ro, 0), V(a0, ro, 0), V(a0, ro, H), V(a1, ro, H)], [nx, 0, nz], [[uo, 0], [uo + side * AO / s, 0], [uo + side * AO / s, H / s], [uo, H / s]]);
      quad([V(a0, ri, 0), V(a1, ri, 0), V(a1, ri, H), V(a0, ri, H)], [-nx, 0, -nz], [[ui, 0], [ui + side * AI / s, 0], [ui + side * AI / s, H / s], [ui, H / s]]);
      const T = [V(a0, ri, H), V(a1, ri, H), V(a1, ro, H), V(a0, ro, H)];
      quad(T, [0, 1, 0], T.map((q) => [q[0] / s, -q[2] / s]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("bev", new THREE.Float32BufferAttribute(bev, 4));
    g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, VG.solidMat("stone")); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function well(api, out) {
    const b = B(), { x, z } = L.well, g = out.grid;
    out.group.add(wellRing(x, z));
    b.cbox("dark", x, 0.2, z, 1.4, 0.55, 1.4); b.cbox("water", x, 0.25, z, 1.3, 0.3, 1.3);
    b.cbox("wood", x - 1.25, 0, z, 0.2, 2.3, 0.2); b.cbox("wood", x + 1.25, 0, z, 0.2, 2.3, 0.2);
    b.box("wood", x - 1.4, 2.2, z - 0.1, x + 1.4, 2.38, z + 0.1);
    b.cbox("woodD", x, 1.9, z, 0.5, 0.35, 0.35);
    b.box("woodD", x + 1.35, 1.9, z - 0.05, x + 1.7, 2.0, z + 0.05);          // the crank
    b.build(out.group, { solid: true });          // never cut by the see-through circle (it flickered on the posts and beam)
    // the bucket on its rope (animated when water is drawn)
    const rope = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), VG.solidMat("ropeV")); rope.position.set(x, 1.4, z); out.group.add(rope);
    const bucket = new THREE.Group(); const bm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), VG.solidMat("woodD")); bm.castShadow = true; bucket.add(bm); bucket.position.set(x, 1.0, z); out.group.add(bucket);
    g.circle(x, z, 1.35, VG.SOLID);
    jar(b, x + 1.9, 0, z - 0.9, 1.0); jar(b, x - 1.8, 0, z + 1.2, 0.9, "clayL"); b.build(out.group);
    g.rect(x + 1.6, z - 1.2, x + 2.2, z - 0.6, VG.SOLID); g.rect(x - 2.1, z + 0.9, x - 1.5, z + 1.5, VG.SOLID);
    return { rope, bucket };
  }

  // Market stalls shopped from the front (Bobby approved, LIVE build 2026-12-12ze; localStorage wwj.stalls = "old" brings back the old ones).
  // Bobby: shop from the FRONT, with the seller behind the counter, and lift the awnings so the camera sees the seller.
  // Counter at the front, the seller in a 1 m booth behind it, a goods shelf and side boards close the back so nobody
  // walks round behind. The awning is a lean-to: low at the back, lifted at the front (about 23 degrees), set back over
  // the seller, so even the steep High view looks under its front edge to the seller's face.
  const stallsNew = () => { try { const q = /[?&]stalls=(\w+)/.exec(location.search); if (q) localStorage.setItem("wwj.stalls", q[1]); return localStorage.getItem("wwj.stalls") !== "old"; } catch (_) { return true; } };
  const GATE = 7;          // ground tag at the sellers' gates: Mary can't go through (her noTag), the sellers can
  // the gates themselves, hinged at the front so each can swing on its own
  function stallGates(out) {
    out.stallGates = [];
    if (stallsNew()) for (const s of L.stalls) {
      const g = new THREE.Group(), b = new VG.Builder(); g.position.set(s.x + 1.3, 0, s.z - 0.47); g.userData.stall = s;
      for (const y of [0.1, 0.32, 0.54]) b.box("wood", -0.04, y, -1.0, 0.04, y + 0.16, 0);
      b.box("woodD", -0.06, 0.04, -0.12, 0.06, 0.74, 0); b.box("woodD", -0.06, 0.04, -1.0, 0.06, 0.74, -0.88);
      b.build(g); out.group.add(g); out.stallGates.push(g);
    }
  }
  function stall2(b, g, s) {
    const { x, z } = s;
    const goods = { figs: "fruitR", bread: "bread", pots: "clay", olives: "fruitG", cloth: "clothB" }[s.goods];
    // the counter (front), with a darker top plank the goods sit on
    b.box("wood", x - 1.2, 0, z - 0.45, x + 1.2, 0.8, z + 0.45); b.box("woodD", x - 1.25, 0.8, z - 0.5, x + 1.25, 0.86, z + 0.5);
    // side boards and the back shelf of spare stock: the booth is closed except across the counter
    // (the east side is a low gate on a hinge: the seller goes home through it at night, js/vg-night.js)
    b.box("wood", x - 1.4, 0, z - 1.5, x - 1.2, 0.7, z - 0.45);
    b.box("woodD", x - 1.4, 0, z - 1.85, x + 1.4, 0.06, z - 1.5); b.box("woodD", x - 1.4, 1.0, z - 1.85, x + 1.4, 1.06, z - 1.5);
    for (const sx of [-1.35, 1.35]) b.box("woodD", x + sx - 0.05, 0, z - 1.85, x + sx + 0.05, 1.06, z - 1.5);
    // poles: short at the back, tall at the front, lashed with rope
    const BACK = [z - 1.9, 2.12], FRONT = [z - 0.25, 2.82];
    for (const sx of [-1.3, 1.3]) for (const [pz, ph] of [BACK, FRONT]) { b.cbox("woodD", x + sx, 0, pz, 0.14, ph, 0.14); b.cbox("rope", x + sx, ph - 0.34, pz, 0.2, 0.22, 0.2); }
    // the lifted awning, and a striped fringe along its raised front edge
    const zb = z - 1.95, yb = 2.15, zf = z - 0.15, yf = 2.9, ang = Math.atan2(yf - yb, zf - zb), len = Math.hypot(zf - zb, yf - yb), cz = (zb + zf) / 2, cy = (yb + yf) / 2;
    b.box(s.c, x - 1.5, cy - 0.04, cz - len / 2, x + 1.5, cy + 0.04, cz + len / 2, { rx: -ang });
    for (let i = 0; i < 5; i++) b.box(i % 2 ? "clothW" : s.c, x - 1.5 + i * 0.6, yf - 0.22, zf - 0.02, x - 0.9 + i * 0.6, yf - 0.02, zf + 0.04);
    // goods on the counter, facing the shopper
    if (s.goods === "pots") { jar(b, x - 0.7, 0.86, z, 0.7); jar(b, x, 0.86, z, 0.85, "clayL"); jar(b, x + 0.7, 0.86, z, 0.7); }
    else if (s.goods === "cloth" && fine()) { for (const [dx, k, ry] of [[-0.75, 1, 0.1], [0, 0.82, -0.15], [0.72, 0.95, 0.06]]) b.prop("rich:cloth", x + dx, 0.86, z, 0.92, ry, { sy: k * 0.8 }); }
    else if (s.goods === "cloth") { b.box("clothR", x - 1.0, 0.86, z - 0.3, x - 0.2, 1.06, z + 0.3); b.box("clothB", x - 0.1, 0.86, z - 0.3, x + 0.6, 1.01, z + 0.3); b.box("clothW", x + 0.65, 0.86, z - 0.3, x + 1.1, 1.11, z + 0.3); }
    else for (let i = -1; i <= 1; i++) basket(b, x + i * 0.75, 0.86, z, goods);
    // spare stock on the back shelf
    for (let i = -1; i <= 1; i++) {
      if (s.goods === "pots") jar(b, x + i * 0.8, 1.06, z - 1.68, 0.55, i ? "clay" : "clayL");
      else if (s.goods === "cloth" && fine()) b.prop("rich:cloth", x + i * 0.8, 1.06, z - 1.68, 0.58, i * 0.1, { sx: 1.2 });
      else if (s.goods === "cloth") b.box(i ? "clothR" : "clothW", x + i * 0.8 - 0.3, 1.06, z - 1.8, x + i * 0.8 + 0.3, 1.3, z - 1.55);
      else basket(b, x + i * 0.8, 1.06, z - 1.68, goods);
    }
    // where the next stall stands close, the extra basket goes on the crate, so the way out of the gate stays free
    const tight = s.goods === "figs" || s.goods === "bread"; crate(b, x - 1.85, 0, z + 0.05); if (tight) basket(b, x - 1.85, 0.55, z + 0.05, goods); else basket(b, x + 1.75, 0, z + 0.15, goods);
    // the walk grid: counter, shelf, side boards and front poles are solid; the seller's booth stays open floor
    g.rect(x - 1.2, z - 0.45, x + 1.2, z + 0.45, VG.SOLID); g.rect(x - 1.4, z - 1.85, x + 1.4, z - 1.5, VG.SOLID);
    g.rect(x - 1.4, z - 1.5, x - 1.2, z - 0.45, VG.SOLID); g.rect(x + 1.1, z - 1.5, x + 1.65, z - 0.45, (a, c, o) => o, GATE);
    if (!tight) g.rect(x + 1.4, z - 0.15, x + 2.1, z + 0.5, 0.45); g.rect(x - 2.25, z - 0.25, x - 1.45, z + 0.35, tight ? 1.0 : 0.6);
  }

  function stall(b, g, s) {
    if (stallsNew()) return stall2(b, g, s);
    const { x, z } = s;
    b.box("wood", x - 1.2, 0, z - 0.5, x + 1.2, 0.8, z + 0.5);
    for (const [dx, dz] of [[-1.25, -0.6], [1.25, -0.6], [-1.25, 0.9], [1.25, 0.9]]) b.cbox("woodD", x + dx, 0, z + dz, 0.14, dz < 0 ? 2.3 : 2.0, 0.14);
    b.box(s.c, x - 1.45, 2.0, z - 0.85, x + 1.45, 2.08, z + 1.15, { ry: 0 });
    for (let i = 0; i < 5; i++) b.box(i % 2 ? "clothW" : s.c, x - 1.45 + i * 0.58, 1.86, z + 1.12, x - 0.87 + i * 0.58, 2.08, z + 1.2);
    for (const [dx, dz] of [[-1.25, -0.6], [1.25, -0.6], [-1.25, 0.9], [1.25, 0.9]]) b.cbox("rope", x + dx, (dz < 0 ? 2.3 : 2.0) - 0.34, z + dz, 0.2, 0.22, 0.2);          // rope lashing the awning to its poles
    const goods = { figs: "fruitR", bread: "bread", pots: "clay", olives: "fruitG", cloth: "clothB" }[s.goods];
    if (s.goods === "pots") { jar(b, x - 0.7, 0.8, z, 0.7); jar(b, x, 0.8, z, 0.85, "clayL"); jar(b, x + 0.7, 0.8, z, 0.7); }
    else if (s.goods === "cloth") { b.box("clothR", x - 1.0, 0.8, z - 0.3, x - 0.2, 1.0, z + 0.3); b.box("clothB", x - 0.1, 0.8, z - 0.3, x + 0.6, 0.95, z + 0.3); b.box("clothW", x + 0.65, 0.8, z - 0.3, x + 1.1, 1.05, z + 0.3); }
    else for (let i = -1; i <= 1; i++) basket(b, x + i * 0.75, 0.8, z, goods);
    basket(b, x + 1.7, 0, z + 0.2, goods); crate(b, x - 1.8, 0, z - 0.1);
    g.rect(x - 1.25, z - 0.65, x + 1.25, z + 0.55, VG.SOLID); g.rect(x + 1.35, z - 0.15, x + 2.05, z + 0.55, 0.45); g.rect(x - 2.2, z - 0.45, x - 1.4, z + 0.25, 0.6);
    g.solid(x - 1.35, z + 0.8, x - 1.15, z + 1.0); g.solid(x + 1.15, z + 0.8, x + 1.35, z + 1.0);
  }

  function shop(api, out) {
    const s = L.shop, b = B(), g = out.grid, h = s.h;
    b.box("stone", s.x0 - 0.1, -0.2, s.z0 - 0.1, s.x1 + 0.1, 0.25, s.z1 + 0.1, { s: 1.4 });
    b.box("plaster", s.x0, 0.25, s.z0, s.x1, h, s.z0 + 0.35);
    b.box("plaster", s.x0, 0.25, s.z0, s.x0 + 0.35, h, s.z1 - 1.5); b.box("plaster", s.x1 - 0.35, 0.25, s.z0, s.x1, h, s.z1 - 1.5);
    for (const x of [s.x0 + 0.2, s.x1 - 0.2]) b.cbox("woodD", x, 0.25, s.z1 - 0.2, 0.25, h - 0.25, 0.25);
    // an open roof of poles and a few reed mats, so you can see the work going on beneath
    for (let x = s.x0 - 0.2; x <= s.x1 + 0.2; x += 1.05) b.box("woodD", x, h, s.z0 - 0.2, x + 0.16, h + 0.14, s.z1 + 0.4);
    b.box("wood", s.x0 - 0.3, h - 0.1, s.z1 + 0.25, s.x1 + 0.3, h + 0.04, s.z1 + 0.45);
    b.box("thatch", s.x0 - 0.2, h + 0.14, s.z0 - 0.2, s.x1 + 0.2, h + 0.2, s.z0 + 1.6, { s: 1.2 });
    b.box("thatch", s.x1 - 2.2, h + 0.14, s.z0 + 1.6, s.x1 + 0.2, h + 0.2, s.z0 + 2.6, { s: 1.2 });
    // the workbench, a saw horse, beams and planks, tools on the back wall
    b.box("wood", s.x0 + 1.55, 0.25, s.z0 + 1.4, s.x0 + 4.2, 1.05, s.z0 + 2.3); b.box("woodD", s.x0 + 1.65, 0.25, s.z0 + 1.5, s.x0 + 1.85, 1.0, s.z0 + 2.2); b.box("woodD", s.x0 + 3.9, 0.25, s.z0 + 1.5, s.x0 + 4.1, 1.0, s.z0 + 2.2);
    b.box("wood", s.x0 + 2.0, 1.05, s.z0 + 1.6, s.x0 + 3.2, 1.12, s.z0 + 2.0);
    for (let i = 0; i < 4; i++) b.box("woodD", s.x0 + 1 + i * 0.9, 1.3, s.z0 + 0.36, s.x0 + 1.12 + i * 0.9, 1.9, s.z0 + 0.42);
    for (let i = 0; i < 5; i++) b.box("wood", s.x1 + 0.4, i * 0.24, s.z0 + 0.3, s.x1 + 0.7 + (i % 2) * 0.1, i * 0.24 + 0.22, s.z1 - 1.0);   // a stack of beams by the wall
    b.cbox("woodD", s.x0 + 5.0, 0.25, s.z0 + 2.4, 0.9, 0.6, 0.35); b.cbox("wood", s.x0 + 5.0, 0.85, s.z0 + 2.4, 1.6, 0.12, 0.3);  // saw horse with a plank
    for (let i = 0; i < 18; i++) b.cbox("straw", s.x0 + 1 + rnd() * 4.5, 0.26, s.z0 + 1 + rnd() * 3, 0.15, 0.02, 0.06, { ry: rnd() * 3 });   // shavings
    // a half-made door and a yoke leaning on the front post
    b.box("wood", s.x0 - 0.18, 0, s.z1 - 2.8, s.x0 - 0.03, 1.9, s.z1 - 1.6, { ry: 0 });
    b.build(out.group, { own: true }).forEach(() => {});
    g.rect(s.x0, s.z0, s.x1, s.z0 + 0.35, VG.SOLID); g.rect(s.x0, s.z0, s.x0 + 0.35, s.z1 - 1.5, VG.SOLID); g.rect(s.x1 - 0.35, s.z0, s.x1, s.z1 - 1.5, VG.SOLID);
    g.rect(s.x0 + 0.35, s.z0 + 0.35, s.x1 - 0.35, s.z1, 0.25);
    g.rect(s.x0 + 1.55, s.z0 + 1.4, s.x0 + 4.2, s.z0 + 2.3, VG.SOLID);          // the way round the bench is 1.2 m wide (it was barely wider than Mary: Bobby, 2026-12-19)
    g.rect(s.x0 + 4.4, s.z0 + 2.15, s.x0 + 5.8, s.z0 + 2.65, VG.SOLID);
    g.rect(s.x1, s.z0 + 0.3, s.x1 + 0.8, s.z1 - 1.0, 1.18);
    for (const x of [s.x0 + 0.2, s.x1 - 0.2]) g.solid(x - 0.2, s.z1 - 0.4, x + 0.2, s.z1);
    g.solid(s.x0 - 0.18, s.z1 - 2.8, s.x0, s.z1 - 1.6);          // flat against the wall, so the lane beside Joseph's house stays open
  }

  // ------------------------------------------------------------ the outdoor map
  function buildOutdoor(api) {
    const out = VG.addMap({ id: "out", interior: false, grid: VG.Grid(0, 0, W, D), bounds: { x0: 10, z0: 8, x1: W - 10, z1: D - 6 } });
    outMap = out; snap = null;
    const g = out.grid, b = B();
    out.areas = L.areas.slice().sort((a, c) => (a.x1 - a.x0) * (a.z1 - a.z0) - (c.x1 - c.x0) * (c.z1 - c.z0));
    out.title = null;
    out.home = { x: L.well.x, z: L.well.z + 4.5 };          // open ground in the middle of the village ("I'm stuck" measures from here)
    // ground: the painted texture on a big slab, and the land beyond the village
    const gtex = new THREE.CanvasTexture(paintGround()); gtex.colorSpace = THREE.SRGBColorSpace; gtex.anisotropy = 8;
    // a soft mask of the lanes (4 px a metre): the stone floor texture is laid along them in the 3D view
    const lc = document.createElement("canvas"); lc.width = W * 4; lc.height = D * 4;
    { const g = lc.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, lc.width, lc.height); g.lineCap = g.lineJoin = "round";
      for (const [w, col] of [[2.5, "rgba(255,255,255,.5)"], [1.9, "#fff"]]) { g.strokeStyle = col; g.lineWidth = w * 4; for (const p of L.paths) { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x * 4, z * 4) : g.moveTo(x * 4, z * 4))); g.stroke(); } } }
    const gmat = VG.groundDetail(new THREE.MeshStandardMaterial({ map: gtex, roughness: 1 }), { plaza: { x: L.plaza.x, z: L.plaza.z, r: L.plaza.r - 0.6 }, lanes: { canvas: lc, w: W, d: D } });   // lanes and the well plaza: Bobby's spaced cobblestone (2026-12-12)
    b.box(gmat, 0, -0.6, 0, W, 0, D, { ground: GT });
    const EDGE = typeof VGEdges !== "undefined" ? VGEdges.mode() : "", BANKS = typeof VGEdges !== "undefined" ? VGEdges.banksMode() : "";   // edge scenery mockups (not live)
    for (let i = L.trees.length - 1; i >= 0; i--) if (L.trees[i].edge) L.trees.splice(i, 1);
    let edgeRocks = [];
    if (EDGE) {
      const ter = VGEdges.terrain(EDGE, W, D); out.group.add(ter);
      const sc = VGEdges.scatter(EDGE, W, D, ter.userData.height); out.group.add(sc.grp);
      for (const t of sc.trees) L.trees.push({ ...t, edge: true });
      edgeRocks = sc.rock;
    }
    if (!EDGE) {
    const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), VG.hillDetail(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 })));
    far.rotation.x = -Math.PI / 2; far.position.set(W / 2, -0.62, D / 2); far.receiveShadow = true; out.group.add(far);
    const valley = new THREE.Mesh(new THREE.PlaneGeometry(200, 300), VG.hillDetail(new THREE.MeshStandardMaterial({ color: "#d8d0b8", roughness: 1 })));
    valley.rotation.x = -Math.PI / 2; valley.position.set(-100, -9, D / 2); out.group.add(valley);
    }
    // terraces with stone retaining walls (their tops share the painted ground)
    if (BANKS) for (const t of L.terraces) {
      const k = 0.28;               // the flat top stops where the rounded lip begins
      b.box(gmat, t.x0 + k, t.h - 0.01, t.z0 + k, t.x1 - k, t.h, t.z1 - k, { ground: GT, skip: "bnsew" });
      b.box("hill", t.x0 + 0.3, -0.6, t.z0 + 0.3, t.x1 - 0.3, t.h - 0.3, t.z1 - 0.3, { skip: "t", s: 1.6 });   // a hidden core
      out.group.add(VGEdges.banks(out, t, gmat, W, D, BANKS, L.terraces));
    }
    else for (const t of L.terraces) b.box("hill", t.x0, -0.6, t.z0, t.x1, t.h, t.z1, { skip: "t", s: 1.6 }), b.box(gmat, t.x0, t.h - 0.01, t.z0, t.x1, t.h, t.z1, { ground: GT, skip: "bnsew" });
    for (const t of L.terraces) g.rect(t.x0, t.z0, t.x1, t.z1, (x, z, old) => Math.max(old, t.h));
    for (const r of L.ramps) {
      g.ramp(r.x0, r.z0, r.x1, r.z1, r.h0, r.h1, r.axis);
      // a smooth packed-earth slope, not steps (Bobby: no stairs that look unreachable), with rough stone cheeks
      out.group.add(earthRamp(r, gmat));
    }
    // the edges of the world: the hill behind, the brow (a drop to the valley), rocks and trees
    if (!EDGE) b.box("hill", 0, -9, 0, 2.5, 0.6, D, { s: 2 }); g.rect(0, 0, 2.5, D, VG.SOLID);
    lowWall(b, g, 2.6, 29, 3.2, 53, 0.75);
    const back = typeof Figures !== "undefined" && Figures.ready("backdrop") ? Figures.get("backdrop") : null;
    if (back) {
      // the rocky hillside: a tiled cliff wall, an olive hillside rising behind it and a hazy range beyond (no steps, nothing to climb)
      const s = back.scene.clone(true);
      s.traverse((n) => { if (n.isMesh) { n.receiveShadow = true; n.castShadow = /rock_wall|boulder/.test(n.name); n.material = n.material.clone(); n.material.roughness = 0.9; VG.seeThrough(n.material); } });
      out.group.add(s);
      out.bounds.z0 = 4.5;          // let the camera come close enough to the wall to see the hillside over it
      // (the ones under the upper terrace are buried in it, so nothing may stop her there: Bobby's invisible barrier, 2026-12-28)
      const up = L.terraces[1]; for (const [x, z, r] of BACK_ROCKS) if (x + r * 0.7 < up.x0 || x - r * 0.7 > up.x1) g.solid(x - r * 0.7, z - r * 0.7, x + r * 0.7, z + r * 0.7);
    } else b.box("hill", 0, -0.6, 0, W, 3.4, 1.5, { s: 2 });
    g.rect(0, 0, W, 1.5, VG.SOLID);
    if (!EDGE) b.box("hill", W - 1.5, -0.6, 0, W, 2.0, D, { s: 2 }); g.rect(W - 1.5, 0, W, D, VG.SOLID);
    // boulders of the hills that reach over the village's edge: solid where they stand (Mary walked through them, Bobby 2026-12-19)
    for (const [x, , z, r] of edgeRocks) if (r > 0.35 && x > 1 && x < W && z > 4 && z < D + 1) g.circle(x, z, r * 0.95, VG.SOLID);
    g.rect(0, D - 0.8, 44.5, D, VG.SOLID); g.rect(51.5, D - 0.8, W, D, VG.SOLID);
    lowWall(b, g, 2.6, 70.5, 44, 71.2, 0.75); lowWall(b, g, 52, 70.5, 93, 71.2, 0.75);
    // the east and west edges of the village had nothing to show where the ground ends for her: the same low wall goes on there
    lowWall(b, g, 93.9, 4.5, 94.5, 70.5, 0.75); lowWall(b, g, 2.6, 4.5, 3.2, 29, 0.75); lowWall(b, g, 2.6, 53, 3.2, 70.5, 0.75);
    for (let i = 0; i < 26; i++) { const x = 1 + rnd() * 2, z = rnd() * D; const w = 1 + rnd(), h = 1.2 + rnd(), d = 1 + rnd(), ry = rnd(); if (!EDGE) b.cbox("hill", x, -1, z, w, h, d, { ry }); }
    for (let i = 0; i < 30; i++) { const x = rnd() * W, z = 0.5 + rnd(), w = 1.2 + rnd(), h = 3.5 + rnd(), ry = rnd() * 0.3; if (!back) b.cbox("hill", x, 0, z, w, h, 1, { ry }); }          // rnd() is still drawn so the rest of the village keeps its layout
    // the village
    for (const h of L.houses) house(api, out, h);
    shop(api, out);
    out.wellParts = well(api, out);
    for (const s of L.stalls) stall(b, g, s);
    stallGates(out);
    if (fine()) trimmings(b, g);
    if (typeof Figures !== "undefined" && Figures.ready("tree")) modelTrees(out, g); else for (const t of L.trees) if (!t.bg) tree(b, g, t);
    out.occluders = L.trees.filter((t) => !t.bg).map((t) => ({ x: t.x, z: t.z, r: 1.25 * t.s }));
    // pasture fence (a gate gap the sheep won't use)
    const pa = L.pasture;
    // a stone sheepfold (Bobby picked stone over a wooden fence: wood was scarce, folds were dry-stone)
    dryWalls(b, g, { x0: pa.x0 - 0.25, z0: pa.z0 - 0.25, x1: pa.x1 + 0.25, z1: pa.z1 + 0.25, t: 0.5, h: 0.85, gates: { w: pa.gate } });
    g.rect(pa.x0 - 0.4, pa.gate[0], pa.x0 + 0.4, pa.gate[1], (x, z, o) => o, 4);
    b.box("rock", 88, 0, 40, 91, 1.2, 43, { s: 1 }); g.rect(88, 40, 91, 43, 1.2);   // a big rock in the pasture
    for (let z = pa.z0 + 1; z < pa.z1; z += 7) { b.cbox("straw", pa.x1 - 2, 0, z, 1.4, 0.7, 1.2); g.rect(pa.x1 - 2.7, z - 0.6, pa.x1 - 1.3, z + 0.6, 0.7); }
    // farmyard: a courtyard fence, a clay oven (tabun), firewood, the olive press
    fence(b, g, 11.5, 47.5, 11.5, 53); fence(b, g, 11.5, 53, 24, 53, (x) => x > 16 && x < 18.5);
    if (fine()) b.prop("rich:oven", 13.5, 0, 50, 0.98, 0.5); else { b.cbox("clay", 13.5, 0, 50, 1.2, 0.8, 1.2); b.cbox("clayL", 13.5, 0.8, 50, 0.6, 0.2, 0.6); } g.rect(12.9, 49.4, 14.1, 50.6, VG.SOLID);
    for (let i = 0; i < 6; i++) b.box("bark", 21.5, i * 0.18, 49 + (i % 2) * 0.1, 23.5, i * 0.18 + 0.17, 49.8); g.rect(21.5, 49, 23.5, 49.8, 1.1);
    const pr = L.press; b.cbox("stone", pr.x, 0, pr.z, 2.4, 0.6, 2.4); b.cbox("rock", pr.x, 0.6, pr.z, 0.7, 1.1, 1.6, { ry: 0.3 }); b.box("wood", pr.x - 2.5, 1.2, pr.z - 0.1, pr.x + 0.2, 1.35, pr.z + 0.1);
    jar(b, pr.x + 1.6, 0, pr.z + 0.9); g.rect(pr.x - 1.2, pr.z - 1.2, pr.x + 1.2, pr.z + 1.2, VG.SOLID); g.rect(pr.x + 1.3, pr.z + 0.6, pr.x + 1.9, pr.z + 1.2, 0.7);
    // threshing floor rim stones
    const th = L.threshing; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; b.cbox("stone", th.x + Math.cos(a) * th.r, 0, th.z + Math.sin(a) * th.r, 0.5, 0.2, 0.5, { ry: a }); }
    b.box("straw", th.x - 1.2, 0, th.z - 0.4, th.x + 0.4, 0.35, th.z + 0.8); g.rect(th.x - 1.2, th.z - 0.4, th.x + 0.4, th.z + 0.8, 0.35);
    // the vineyard watchtower on the upper terrace (compare Isaiah 5:2, Mark 12:1)
    const tw = L.tower; b.box("rock", tw.x - tw.w / 2, 2, tw.z - tw.w / 2, tw.x + tw.w / 2, 5.2, tw.z + tw.w / 2, { s: 1.4 }); b.box("thatch", tw.x - tw.w / 2 - 0.2, 5.2, tw.z - tw.w / 2 - 0.2, tw.x + tw.w / 2 + 0.2, 5.5, tw.z + tw.w / 2 + 0.2);
    b.box("dark", tw.x - 0.4, 2, tw.z + tw.w / 2, tw.x + 0.4, 3.5, tw.z + tw.w / 2 + 0.02);
    g.rect(tw.x - tw.w / 2, tw.z - tw.w / 2, tw.x + tw.w / 2, tw.z + tw.w / 2, VG.SOLID);
    // vine rows on the lower terrace
    for (let z = 7; z < 13.6; z += 1.7) { const F = fine(); if (F) for (let x = 31, i = 0; x < 50; x += 1.55, i++) b.prop("rich:vine", x, 0, z, 0.62, i % 2 ? Math.PI : 0, { sx: 0.95 + (i * 7 % 5) * 0.05, sy: 0.95 + (i * 3 % 4) * 0.05, sz: 0.55 }); for (let x = 30.5; x < 50; x += 0.9) { const lh = rnd(); if (!F) b.cbox("leafF", x, 1.0, z, 0.8, 0.55 + lh * 0.2, 0.55); if (rnd() < 0.25 && !F) b.cbox("fruitR", x, 1.25, z + 0.3, 0.16, 0.2, 0.12); } if (F) { b.box("wood", 30.2, 1.05, z - 0.03, 50, 1.12, z + 0.03); for (let x = 30.3; x < 50.2; x += 3.27) b.cbox("wood", x, 0, z, 0.12, 1.5, 0.12); } else b.box("woodD", 30.2, 1.0, z - 0.04, 50, 1.62, z + 0.04); g.rect(30.2, z - 0.32, z < L.terraces[1].z1 ? L.terraces[1].x0 : 50, z + 0.32, VG.SOLID); }   // (the back row runs on under the upper terrace, where nothing shows) solid: at 2.4 m you could hop onto a row from the terrace above and stand on air
    // wheat (low, you can walk through it) and some stones on the ploughed field
    for (let i = 0; i < 700; i++) { const f = L.fields[1]; b.cbox("straw", f.x0 + rnd() * (f.x1 - f.x0), 0, f.z0 + rnd() * (f.z1 - f.z0), 0.08, 0.5 + rnd() * 0.25, 0.08); }
    // the vegetable garden: raised rows of tilled soil with lentils, onions and leeks (all grown in Galilee)
    let gs = 23; const gr = () => ((gs = (gs * 16807) % 2147483647) / 2147483647);   // its own random draws, so nothing else in the village moves
    for (const f of L.fields) if (f.kind === "garden") for (let z = f.z0 + 0.6, r = 0; z < f.z1 - 0.4; z += 1.25, r++) {
      b.box("soil", f.x0 + 0.3, 0, z - 0.32, f.x1 - 0.3, 0.14, z + 0.32, { s: 1 });
      for (let x = f.x0 + 0.7; x < f.x1 - 0.5; x += 0.55) {
        const k = r % 3, j = (gr() - 0.5) * 0.12;
        if (k === 0) b.cbox(gr() < 0.5 ? "leafF" : "leaf", x + j, 0.14, z, 0.32, 0.22, 0.32, { ry: gr() });                   // lentils: low bushy clumps
        else if (k === 1) { b.cbox("leafF", x + j, 0.14, z, 0.08, 0.42, 0.08); b.cbox("leafF", x + j + 0.1, 0.14, z + 0.06, 0.07, 0.34, 0.07); } // onions: thin upright leaves
        else b.cbox("leafD", x + j, 0.14, z, 0.16, 0.32, 0.16, { ry: 0.6 });                                                           // leeks
      }
    }
    // low stone walls around the fields and lanes
    lowWall(b, g, 51.5, 62, 72.5, 62.5); lowWall(b, g, 73.5, 51, 93, 51.5); lowWall(b, g, 4, 53, 12, 53.5); lowWall(b, g, 24, 53, 31, 53.5);
    lowWall(b, g, 27, 28.3, 27.5, 21.5, 0.6);
    marketWalls(b, g);
    for (const y of L.yards) dryWalls(b, g, y);
    // clutter: jars, baskets, carts, firewood, laundry
    // (jars here are props you can pick up and break: see L.pots, placed by the chapter)
    [[44, 33], [52.5, 33.5], [36, 36], [60, 36], [44.5, 44], [27.5, 40], [70, 34], [42, 24.5], [62, 25], [19, 22.3], [37.5, 24]].forEach(([x, z], i) => { if (i % 3 === 0) { const gy = Math.max(0, g.maxAt(x, z, 0.32)); if (gy > 50) return; /* touching a door jar: the basket went up into the sky and left a barrier */ basket(b, x, gy, z, i % 2 ? "fruitY" : "fruitG"); g.rect(x - 0.32, z - 0.32, x + 0.32, z + 0.32, VG.SOLID); } else L.pots.push({ x, z, s: 0.9 + (i % 2) * 0.2 }); });
    // a cart by the south road
    if (fine()) b.prop("rich:cart", 54.2, 0, 58.7, 1.18, Math.PI); else {
    b.box("wood", 53, 0.6, 58, 55.6, 0.8, 59.4); b.box("wood", 53, 0.8, 58, 55.6, 1.1, 58.1); b.box("wood", 53, 0.8, 59.3, 55.6, 1.1, 59.4);
    for (const zz of [57.9, 59.5]) { b.cbox("woodD", 54.3, 0, zz, 0.9, 0.9, 0.12); } b.box("wood", 50.8, 0.65, 58.6, 53, 0.75, 58.8); }
    if (fine()) { const c = VGProps.dim("cart"), hw = c[0] * 0.59, hd = c[2] * 0.59; g.solid(54.2 - hw, 58.7 - hd, 54.2 + hw, 58.7 + hd); } else g.rect(52.8, 57.8, 55.8, 59.6, VG.SOLID);
    b.build(out.group);
    // grass tufts as one instanced cloud: only where the ground is painted green, never on the paving or bare earth
    // (Bobby's screenshot, 2026-12-27: they stood on the cobbles by the well like little green posts)
    const gc = document.createElement("canvas"); gc.width = W * 2; gc.height = D * 2; const gq = gc.getContext("2d", { willReadFrequently: true }); gq.drawImage(gtex.image, 0, 0, gc.width, gc.height);
    const gpx = gq.getImageData(0, 0, gc.width, gc.height).data, green = (x, z) => { const i = (Math.min(gc.height - 1, z * 2 | 0) * gc.width + Math.min(gc.width - 1, x * 2 | 0)) * 4; return gpx[i + 1] > gpx[i] * 1.02; };
    const paved = (x, z) => Math.hypot(x - L.plaza.x, z - L.plaza.z) < L.plaza.r + 0.3 || L.paths.some((p) => p.some(([bx, bz], i) => {
      if (!i) return false; const [ax, az] = p[i - 1], dx = bx - ax, dz = bz - az, u = VG.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      return Math.hypot(x - ax - dx * u, z - az - dz * u) < 1.5; }));
    const tuft = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.32, 0.1), VG.mat("grassTuft"), 1400); let n = 0; const M = new THREE.Matrix4();
    for (let i = 0; i < 1400; i++) { const x = rnd() * W, z = rnd() * D; if (g.at(x, z) > 0.05) continue; M.makeRotationY(rnd() * 3); if (!green(x, z) || paved(x, z)) continue; M.setPosition(x, 0.12, z); tuft.setMatrixAt(n++, M); }
    tuft.count = n; tuft.receiveShadow = true; tuft.name = "tufts"; out.group.add(tuft);
    if (typeof VGWeather !== "undefined") { out.greenAt = green; out.pavedAt = paved; }          // where the meadow may grow
    return out;
  }

  // ------------------------------------------------------------ rooms: they float in the dark
  // A room: back area raised (where the family lived and slept), front floor lower (animals, work).
  function room(api, o) {
    const w = o.w, d = o.d, h = o.h || 2.9, m = VG.addMap({ id: o.id, interior: true, title: o.title, sub: o.sub, grid: VG.Grid(-1, -1, w + 2, d + 3) });
    const g = m.grid, b = B();
    g.rect(-1, -1, w + 1, d + 2, VG.SOLID);
    g.rect(0, 0, w, d + 1.2, 0);
    const pz = o.platform || 0, ph = 0.5;
    b.box("floor", 0, -0.3, 0, w, 0, d, { s: 2.4 });
    b.box("flags", 0.3, 0, d - 1.6, w - 0.3, 0.02, d - 0.2, { s: 1.6 });
    if (pz) {
      b.box("flags", 0, 0, 0, w, ph, pz, { s: 1.6 }); g.rect(0, 0, w, pz, ph);
      const sx = o.stepsX || w / 2;
      for (let i = 0; i < 2; i++) b.box("stone", sx - 0.9, 0, pz + i * 0.5, sx + 0.9, ph * (2 - i) / 3, pz + (i + 1) * 0.5, { s: 1 });
      g.ramp(sx - 0.9, pz, sx + 0.9, pz + 1.0, ph, 0.05, "z");
    }
    // walls: plaster inside, a dark wooden cap on top (the cut-away look)
    const cap = (x0, z0, x1, z1, hh) => b.box("woodD", x0 - 0.02, hh, z0 - 0.02, x1 + 0.02, hh + 0.12, z1 + 0.02);
    b.box("plasterW", -0.45, -0.3, -0.45, w + 0.45, h, 0); cap(-0.45, -0.45, w + 0.45, 0, h);
    b.box("plasterW", -0.45, -0.3, 0, 0, h, d + 0.45); cap(-0.45, 0, 0, d + 0.45, h);
    b.box("plasterW", w, -0.3, 0, w + 0.45, h, d + 0.45); cap(w, 0, w + 0.45, d + 0.45, h);
    const dx = o.doorX || w / 2, fh = 0.55;
    g.rect(0, d, dx - 0.75, d + 1.3, VG.SOLID); g.rect(dx + 0.75, d, w, d + 1.3, VG.SOLID);
    b.box("plasterW", 0, -0.3, d, dx - 0.75, fh, d + 0.45); cap(0, d, dx - 0.75, d + 0.45, fh);
    b.box("plasterW", dx + 0.75, -0.3, d, w, fh, d + 0.45); cap(dx + 0.75, d, w, d + 0.45, fh);
    b.box("wood", dx - 0.85, -0.3, d, dx - 0.75, fh + 0.3, d + 0.45); b.box("wood", dx + 0.75, -0.3, d, dx + 0.85, fh + 0.3, d + 0.45);
    b.box("stone", dx - 0.75, -0.3, d, dx + 0.75, 0.04, d + 0.6);
    // a window of daylight high on the back wall, and roof beams
    b.box("glow", w * 0.7 - 0.45, 1.7, 0.0, w * 0.7 + 0.45, 2.3, 0.03);
    b.box("wood", w * 0.7 - 0.55, 1.62, 0, w * 0.7 + 0.55, 1.7, 0.18);
    for (let x = 1.2; x < w - 0.5; x += 2.2) b.box("wood", x, h - 0.05, -0.45, x + 0.2, h + 0.12, 0.25);
    g.rect(-1, -1, w + 1, 0.05, VG.SOLID);
    m.exits = [{ x0: dx - 0.75, x1: dx + 0.75, z0: d + 0.35, z1: d + 3 }];
    m.cam = {};
    m.camBounds = { x0: w / 2 - Math.max(0, w / 2 - 5), x1: w / 2 + Math.max(0, w / 2 - 5), z0: d / 2 - Math.max(0, d / 2 - 3.5) + 0.5, z1: d / 2 + Math.max(0, d / 2 - 3.5) + 0.5 };
    // the lamp: one warm light per room
    const lamp = new THREE.PointLight("#ffb860", 0, 14, 1.6); lamp.position.set(o.lamp ? o.lamp[0] : w * 0.25, o.lamp ? o.lamp[1] : 1.6, o.lamp ? o.lamp[2] : 0.5); m.group.add(lamp);
    m.lamp = lamp;
    const flame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), VG.mat("glow")); flame.position.copy(lamp.position); m.group.add(flame); m.flame = flame;
    b.box("clay", lamp.position.x - 0.2, lamp.position.y - 0.12, lamp.position.z - 0.12, lamp.position.x + 0.2, lamp.position.y - 0.04, lamp.position.z + 0.12);
    b.box("dark", lamp.position.x - 0.3, lamp.position.y - 0.15, -0.02, lamp.position.x + 0.3, lamp.position.y + 0.4, 0.01);    // the niche
    m.update = (dt, A) => { const night = A.cur === m && /Night/.test(m.lightNameNow || ""); lamp.intensity = (m.lampOff ? 0 : 1) * (night ? 9 : 5) * (0.92 + Math.sin(A.t * 13) * 0.04 + Math.sin(A.t * 7.3) * 0.04); flame.visible = !m.lampOff; flame.scale.y = 1 + Math.sin(A.t * 17) * 0.15; };
    m.lightName = () => { m.lightNameNow = (api.state.night ? "interiorNight" : "interior"); return m.lightNameNow; };
    m.b = b; m.w = w; m.d = d; m.ph = ph; m.pz = pz;
    return m;
  }
  // furniture helpers for rooms (each blocks its own floor)
  const F = {
    bed(m, x, z, y = 0) {
      const b = m.b; b.box("wood", x - 0.55, y, z - 1.3, x + 0.55, y + 0.35, z + 1.0); b.box("clothW", x - 0.5, y + 0.35, z - 1.25, x + 0.5, y + 0.48, z + 0.95);
      b.box("wool", x - 0.52, y + 0.4, z - 0.2, x + 0.52, y + 0.52, z + 0.95); b.box("clothW", x - 0.35, y + 0.48, z - 1.2, x + 0.35, y + 0.62, z - 0.8);
      m.grid.rect(x - 0.6, z - 1.35, x + 0.6, z + 1.05, VG.SOLID);
    },
    mat(m, x, z, y, col = "clothR") { m.b.box("straw", x - 0.6, y, z - 1.0, x + 0.6, y + 0.06, z + 1.0); m.b.box(col, x - 0.5, y + 0.06, z - 0.2, x + 0.5, y + 0.12, z + 0.9); },
    jar(m, x, z, y = 0, s = 1) { jar(m.b, x, y, z, s); m.grid.rect(x - 0.25 * s, z - 0.25 * s, x + 0.25 * s, z + 0.25 * s, VG.SOLID); },
    bigJar(m, x, z) { const b = m.b; if (hasPot()) b.prop("pot", x, 0, z, 1.28, x * 2.1); else { b.cbox("clay", x, 0, z, 0.8, 1.0, 0.8); b.cbox("clay", x, 1.0, z, 0.5, 0.2, 0.5); b.cbox("clayL", x, 1.2, z, 0.62, 0.08, 0.62); } m.grid.rect(x - 0.45, z - 0.45, x + 0.45, z + 0.45, VG.SOLID); },
    chest(m, x, z, y = 0) { m.b.box("wood", x - 0.5, y, z - 0.3, x + 0.5, y + 0.55, z + 0.3); m.b.box("woodD", x - 0.52, y + 0.5, z - 0.32, x + 0.52, y + 0.6, z + 0.32); m.grid.rect(x - 0.55, z - 0.35, x + 0.55, z + 0.35, VG.SOLID); },
    shelf(m, x, y, n = 3) { m.b.box("wood", x - 0.9, y, 0.01, x + 0.9, y + 0.08, 0.35); for (let i = 0; i < n; i++) jar(m.b, x - 0.6 + i * 0.6, y + 0.08, 0.18, 0.55, i % 2 ? "clayL" : "clay"); },
    table(m, x, z, y = 0) { m.b.box("wood", x - 0.7, y + 0.35, z - 0.45, x + 0.7, y + 0.45, z + 0.45); m.b.box("woodD", x - 0.6, y, z - 0.35, x + 0.6, y + 0.35, z + 0.35); m.b.cbox("bread", x - 0.2, y + 0.45, z, 0.3, 0.08, 0.3); m.b.cbox("clay", x + 0.3, y + 0.45, z, 0.2, 0.18, 0.2); m.grid.rect(x - 0.75, z - 0.5, x + 0.75, z + 0.5, VG.SOLID); },
    loom(m, x, z, y = 0) {
      const b = m.b; b.box("woodD", x - 0.9, y, z - 0.1, x - 0.78, y + 2.0, z + 0.1); b.box("woodD", x + 0.78, y, z - 0.1, x + 0.9, y + 2.0, z + 0.1);
      b.box("wood", x - 0.95, y + 1.9, z - 0.1, x + 0.95, y + 2.02, z + 0.1); b.box("clothR", x - 0.72, y + 0.6, z - 0.02, x + 0.72, y + 1.85, z + 0.02);
      for (let i = 0; i < 7; i++) b.cbox("stone", x - 0.6 + i * 0.2, y + 0.25, z + 0.05, 0.12, 0.16, 0.08);
      m.grid.rect(x - 1.0, z - 0.25, x + 1.0, z + 0.25, VG.SOLID);
    },
    grind(m, x, z, y = 0) { m.b.cbox("stone", x, y, z, 0.9, 0.22, 0.9); m.b.cbox("rock", x, y + 0.22, z, 0.65, 0.16, 0.65); m.b.box("woodD", x + 0.12, y + 0.38, z - 0.04, x + 0.2, y + 0.6, z + 0.04); m.grid.rect(x - 0.45, z - 0.45, x + 0.45, z + 0.45, VG.SOLID); },
    manger(m, x, z) { const b = m.b; b.box("stone", x - 0.8, 0, z - 0.35, x + 0.8, 0.7, z + 0.35); b.box("straw", x - 0.65, 0.5, z - 0.22, x + 0.65, 0.72, z + 0.22); m.grid.rect(x - 0.85, z - 0.4, x + 0.85, z + 0.4, VG.SOLID); },
    straw(m, x, z, w = 1.4, d = 1.0) { m.b.box("straw", x - w / 2, 0, z - d / 2, x + w / 2, 0.08, z + d / 2); },
    basket(m, x, z, y = 0, goods) { basket(m.b, x, y, z, goods); m.grid.rect(x - 0.32, z - 0.32, x + 0.32, z + 0.32, VG.SOLID); },
    bench(m, x, z) { const b = m.b; b.box("wood", x - 1.2, 0.6, z - 0.4, x + 1.2, 0.75, z + 0.4); b.box("woodD", x - 1.1, 0, z - 0.3, x - 0.95, 0.6, z + 0.3); b.box("woodD", x + 0.95, 0, z - 0.3, x + 1.1, 0.6, z + 0.3); b.box("wood", x - 0.4, 0.75, z - 0.15, x + 0.5, 0.82, z + 0.15); m.grid.rect(x - 1.25, z - 0.45, x + 1.25, z + 0.45, VG.SOLID); },
    tools(m, x, y) { for (let i = 0; i < 5; i++) { m.b.box("woodD", x - 0.8 + i * 0.4, y, 0.02, x - 0.72 + i * 0.4, y + 0.6, 0.08); m.b.box("iron", x - 0.86 + i * 0.4, y + 0.5, 0.02, x - 0.66 + i * 0.4, y + 0.62, 0.1); } },
    // the potter's wheel: a heavy stone wheel near the floor, turned by foot, and a wooden one on top for the clay
    // (Jeremiah 18:3 has the potter working "on the wheels"). m.wheel's parts move while he works (vg-nazareth.js, potStep).
    wheel(m, x, z) {
      const b = m.b, T = THREE, cyl = (r0, r1, h, y, mat, g) => { const k = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 20), VG.mat(mat)); k.position.y = y; k.castShadow = k.receiveShadow = true; g.add(k); return k; };
      const spin = new T.Group(); spin.position.set(x, 0, z); m.group.add(spin);
      cyl(0.46, 0.48, 0.12, 0.12, "stone", spin); cyl(0.05, 0.05, 0.5, 0.32, "woodD", spin); cyl(0.31, 0.29, 0.07, 0.55, "wood", spin);
      const peg = new T.Mesh(new T.BoxGeometry(0.1, 0.03, 0.16), VG.mat("woodD")); peg.position.set(0.32, 0.19, 0); spin.add(peg);          // a mark on the stone, so you can see it turn
      // the clay itself: a lathe whose outline potStep moves from a lump to a jar
      const N = 12, geo = new T.LatheGeometry(Array.from({ length: N }, (_, i) => new T.Vector2(0.1, i * 0.02)), 18), wet = VG.mat("clayL").clone(); wet.roughness = 0.45; wet.side = T.DoubleSide;
      const clay = new T.Mesh(geo, wet); clay.position.y = 0.585; clay.castShadow = clay.receiveShadow = true; clay.frustumCulled = false; spin.add(clay);
      // his stool, a bowl of water, and a board where the finished pots dry
      b.cbox("wood", x, 0, z - 0.82, 0.5, 0.3, 0.34);
      const bowl = new T.Group(); bowl.position.set(x + 0.72, 0, z - 0.2); m.group.add(bowl); cyl(0.19, 0.12, 0.22, 0.11, "clay", bowl); cyl(0.16, 0.16, 0.02, 0.215, "water", bowl);
      b.box("wood", x - 1.35, 0.15, z - 0.75, x - 0.8, 0.22, z + 0.75); for (const q of [-0.55, 0.45]) b.box("woodD", x - 1.3, 0, z + q, x - 0.85, 0.15, z + q + 0.1);
      m.wheel = { x, z, spin, clay, N, done: [], dry: (() => { const d = VG.mat("clayL").clone(); d.side = T.DoubleSide; return d; })() };
      m.grid.rect(x - 0.5, z - 0.5, x + 0.5, z + 0.5, VG.SOLID); m.grid.rect(x + 0.55, z - 0.36, x + 0.88, z - 0.04, VG.SOLID); m.grid.rect(x - 1.35, z - 0.75, x - 0.8, z + 0.75, VG.SOLID);
    },
    ladder(m, x, y0, y1) { const b = m.b; b.box("wood", x - 0.35, y0, 0.05, x - 0.27, y1, 0.13); b.box("wood", x + 0.27, y0, 0.05, x + 0.35, y1, 0.13); for (let y = y0 + 0.3; y < y1; y += 0.35) b.box("wood", x - 0.3, y, 0.07, x + 0.3, y + 0.06, 0.12); },
    oven(m, x, z) { if (fine()) m.b.prop("rich:oven", x, 0, z, 0.8, 0); else m.b.cbox("clay", x, 0, z, 0.9, 0.7, 0.9); if (!fine()) m.b.cbox("dark", x, 0.7, z, 0.4, 0.04, 0.4); m.grid.rect(x - 0.5, z - 0.5, x + 0.5, z + 0.5, VG.SOLID); },
  };

  function buildRooms(api) {
    const R = {};
    // Mary's house: her loom, sleeping mats on the raised floor, the household water jar by the door
    let m = room(api, { id: "mary", title: "Mary's house", w: 9, d: 7, platform: 2.8, doorX: 4.5, lamp: [1.6, 1.6, 0.05] });
    F.mat(m, 1.3, 1.3, 0.5); F.mat(m, 2.8, 1.3, 0.5, "clothB"); F.chest(m, 7.6, 0.6, 0.5); F.shelf(m, 4.6, 1.6); F.basket(m, 6.3, 0.6, 0.5, "clothW");
    F.loom(m, 6.8, 4.2); F.bigJar(m, 2.2, 5.7); F.jar(m, 1.1, 5.9, 0, 0.8); F.grind(m, 7.6, 5.8); F.basket(m, 8.3, 3.6);
    m.b.build(m.group); R.mary = m;
    // Joseph's house: a simple bed (a raised wooden frame with a mat), his tools, a chest
    m = room(api, { id: "joseph", title: "Joseph's house", w: 8, d: 7, platform: 3.0, doorX: 4, lamp: [3.8, 1.6, 0.05] });
    F.bed(m, 1.4, 1.5, 0.5); F.chest(m, 6.6, 0.6, 0.5); F.tools(m, 5.8, 1.5); F.shelf(m, 3.0, 1.9, 2); F.jar(m, 7.3, 2.4, 0.5, 0.9);
    F.bench(m, 5.6, 4.6); F.jar(m, 1.0, 6.2); F.table(m, 2.2, 4.8);
    for (let i = 0; i < 4; i++) m.b.box("wood", 7.2, 0, 4.2 + i * 0.4, 7.7, 1.8 - i * 0.2, 4.45 + i * 0.4);
    m.grid.rect(7.1, 4.1, 7.8, 5.9, VG.SOLID);
    m.b.build(m.group); R.joseph = m;
    // the potter's house: a wheel, rows of new jars (a page is hidden among them)
    m = room(api, { id: "potter", title: "The potter's house", w: 9, d: 6.5, platform: 2.4, doorX: 4.5, lamp: [7.2, 1.6, 0.05] });
    F.wheel(m, 2.2, 4.4); for (let i = 0; i < 6; i++) F.jar(m, 5.2 + (i % 3) * 0.75, 3.6 + Math.floor(i / 3) * 0.8, 0, 0.9 + (i % 2) * 0.2);
    F.mat(m, 1.5, 1.2, 0.5); F.shelf(m, 4.2, 1.5); F.shelf(m, 4.2, 2.2, 3); F.basket(m, 8.4, 5.9);   // (was 8.2, 5.6: the gap to the jars was too narrow to walk through to the page; Bobby 2026-12-19)
    F.jar(m, 8.2, 1.0, 0.5, 1.2); F.jar(m, 7.4, 0.8, 0.5, 1.0);
    m.b.build(m.group); R.potter = m;
    // the weaver's house
    m = room(api, { id: "weaver", title: "The weaver's house", w: 8, d: 6.5, platform: 2.4, doorX: 4, lamp: [6.0, 1.6, 0.05] });
    F.loom(m, 2.2, 3.8); F.loom(m, 5.6, 3.8); F.basket(m, 7.2, 5.6, 0, "clothW"); F.basket(m, 0.8, 5.6, 0, "clothR"); F.mat(m, 1.4, 1.2, 0.5, "clothB"); F.chest(m, 6.8, 0.7, 0.5);
    m.b.build(m.group); R.weaver = m;
    // the family house: grinding stones, an oven, the animals' manger in the lower room
    m = room(api, { id: "family", title: "The family house", w: 10, d: 7.5, platform: 3.0, doorX: 6, stepsX: 6, lamp: [2.4, 1.6, 0.05] });
    F.grind(m, 2.0, 1.4, 0.5); F.grind(m, 3.4, 1.4, 0.5); F.mat(m, 7.8, 1.4, 0.5); F.mat(m, 9.0, 1.4, 0.5, "clothB"); F.shelf(m, 5.2, 1.6);
    F.manger(m, 1.4, 5.0); F.straw(m, 1.4, 6.3); F.oven(m, 9.0, 5.2); F.table(m, 3.6, 5.6); F.jar(m, 9.2, 6.7);
    m.b.build(m.group); R.family = m;
    // the farmhouse: animals below, a plough and storage jars
    m = room(api, { id: "farm", title: "The farmhouse", w: 10, d: 7, platform: 2.8, doorX: 5, lamp: [8.0, 1.6, 0.05] });
    F.manger(m, 2.0, 4.6); F.straw(m, 1.6, 6.0, 2.2, 1.2); for (let i = 0; i < 4; i++) F.jar(m, 6.8 + i * 0.75, 0.8, 0.5, 1.1);
    F.mat(m, 1.4, 1.3, 0.5); F.basket(m, 8.6, 5.8, 0, "fruitY"); F.basket(m, 7.8, 6.1, 0, "fruitG");
    m.b.box("wood", 9.0, 0.4, 3.6, 9.9, 0.5, 5.4); m.b.box("woodD", 9.6, 0.5, 3.8, 9.7, 1.4, 3.9); m.grid.rect(8.9, 3.5, 10, 5.5, VG.SOLID);
    m.b.build(m.group); R.farm = m;
    return R;
  }

  // ------------------------------------------------------------ doors between the village and the rooms
  function linkDoors(out, rooms) {
    for (const h of L.houses) {
      const z = h.dz != null ? h.dz : h.z1, d = { x: h.door, z: z + 0.15, y: h.dy != null ? h.dy : h.base || 0, face: Math.PI, door: h.pivot, openSign: 1, label: "Enter", r: 1.8, house: h };
      if (h.room && rooms[h.room]) {
        const r = rooms[h.room], dx = r.exits[0].x0 + 0.75;
        d.to = { map: h.room, x: dx, z: r.d - 0.2, face: Math.PI };
        r.exits[0].to = { map: "out", x: h.door, z: z + 0.95, face: 0, door: h.pivot };
        r.outside = { x: h.door, z: z + 1, face: 0 };
        h.label = h.name;
      } else d.locked = h.locked || "No one is home.";
      d.py = 2.4;
      out.doors.push(d);
    }
  }

  let built = false, OUT = null, ROOMS = null;
  function build(api) {
    if (built) return { out: OUT, rooms: ROOMS };
    OUT = buildOutdoor(api);
    ROOMS = buildRooms(api);
    linkDoors(OUT, ROOMS);
    built = true;
    return { out: OUT, rooms: ROOMS };
  }

  // ------------------------------------------------------------ painted toy map art (map screen and minimap)
  // One cached picture of the whole village in a chunky, hand-painted storybook style: thick soft outlines,
  // rounded blocks with lit rims, blob trees, stone terrace ledges. Our own style, drawn from the layout.
  let toyMap = null; const TPX = 12;
  // the map art: a still of the real village from above once it has been taken (on first opening the map), else the painted map
  let snap = null, outMap = null, snapBad = 0;
  const mapArt = () => snap || toyMapCanvas();
  // a touch brighter and softer than the raw render, closer to the clay concept map (no ctx.filter: Safari ignores it)
  function mapTone(raw) {
    const g = raw.getContext("2d"), im = g.getImageData(0, 0, raw.width, raw.height), a = im.data;
    for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i + 1], b = a[i + 2], l = 0.3 * r + 0.59 * gg + 0.11 * b; a[i] = (l + (r - l) * 0.95) * 1.05; a[i + 1] = (l + (gg - l) * 0.95) * 1.05; a[i + 2] = (l + (b - l) * 0.95) * 1.06; }
    g.putImageData(im, 0, 0); return raw;
  }
  function mapHide() { const A = VG.api; return [...(A.ents || []).map((e) => e.mesh), A.player && A.player.mesh, A.held && A.held.mesh]; }
  function snapMap() {
    if (snap || !outMap || !VG.snapTop || snapBad > 2) return;
    try {
      if (outMap.allTrees) outMap.allTrees();
      snap = mapTone(VG.snapTop({ x0: 0, z0: 0, w: W, d: D, px: 20, tilt: 0.38, show: outMap.group, hide: mapHide() }));
    } catch (e) { console.warn("map still failed", e); snap = null; snapBad++; }
  }
  function toyMapCanvas() {
    if (toyMap) return toyMap;
    const cv = document.createElement("canvas"); cv.width = W * TPX * 2; cv.height = D * TPX * 2; const g = cv.getContext("2d");
    g.setTransform(2, 0, 0, 2, 0, 0);             // drawn at 2x so the zoomed map stays crisp
    const LW = W * TPX, LH = D * TPX;
    const P = (v) => v * TPX, INK = "#5a3a22";
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.drawImage(paintGround(), 0, 0, LW, LH);
    // brush dabs so the ground reads as paint
    for (let i = 0; i < 2600; i++) { const x = r() * LW, y = r() * LH, l = r() < 0.5; g.fillStyle = l ? "rgba(255,250,215,.10)" : "rgba(70,60,20,.08)"; g.beginPath(); g.ellipse(x, y, 4 + r() * 7, 2 + r() * 3, r() * 0.6 - 0.3, 0, 7); g.fill(); }
    const rr = (x, y, w, h, rad) => { VG.roundRect(g, x, y, w, h, Math.min(rad, w / 2, h / 2)); };
    // terraces: a stone ledge along the downhill (south) edge, with a lit lip and chunky blocks
    for (const t of L.terraces) {
      const y = P(t.z1), x0 = P(t.x0), x1 = P(t.x1), hh = P(0.9 + t.h * 0.35);
      g.fillStyle = "rgba(60,40,20,.25)"; g.fillRect(x0, y + hh, x1 - x0, P(0.5));
      g.fillStyle = "#b89a6e"; g.fillRect(x0, y, x1 - x0, hh);
      for (let row = 0; row < 2; row++) for (let x = x0 + (row ? -P(0.5) : 0); x < x1; x += P(1.1)) {
        const a = Math.max(x, x0) + 1.5, b = Math.min(x + P(1.1), x1) - 1.5; if (b - a < 4) continue;
        g.fillStyle = (Math.floor(x / 7) + row) % 3 ? "#dcc49a" : "#cfb488"; rr(a, y + 2 + row * hh / 2, b - a, hh / 2 - 3, 4); g.fill();
      }
      g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x0, y, x1 - x0, hh);
      g.strokeStyle = "rgba(255,248,220,.75)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0 + 2, y + 1.5); g.lineTo(x1 - 2, y + 1.5); g.stroke();
      g.fillStyle = "rgba(255,240,190,.10)"; g.fillRect(x0, P(t.z0), x1 - x0, y - P(t.z0));
    }
    // the sheepfold, the house yards and the market: low stone walls
    for (const M of [{ x0: L.pasture.x0 - 0.25, z0: L.pasture.z0 - 0.25, x1: L.pasture.x1 + 0.25, z1: L.pasture.z1 + 0.25, gates: { w: L.pasture.gate } }, ...L.yards])
      for (const [x0, z0, x1, z1] of wallSegs(M)) { g.fillStyle = INK; rr(P(x0) - 2, P(z0) - 2, P(x1 - x0) + 4, P(z1 - z0) + 4, 4); g.fill(); g.fillStyle = "#dcc49a"; rr(P(x0), P(z0), P(x1 - x0), P(z1 - z0), 3); g.fill(); }
    // a chunky three-quarter block: shadow, front wall, roof with a lit rim, thick ink outline
    const block = (x0, z0, x1, z1, h, roof, wall, door) => {
      const lift = P(h * 0.38), X0 = P(x0), X1 = P(x1), Z0 = P(z0) - lift, Z1 = P(z1) - lift;
      g.fillStyle = "rgba(50,34,16,.32)"; rr(X0 + 7, P(z0) + 6, X1 - X0, P(z1 - z0), 10); g.fill();
      g.fillStyle = INK; rr(X0 - 2.5, Z0 - 2.5, X1 - X0 + 5, (Z1 - Z0) + lift + 5, 11); g.fill();
      g.fillStyle = wall; rr(X0, Z1 - 4, X1 - X0, lift + 4, 8); g.fill();
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(X0 + 4, Z1 + 2, X1 - X0 - 8, 3);
      if (door != null) { const dx = P(door); g.fillStyle = INK; rr(dx - 8, Z1 + lift * 0.28, 16, lift * 0.72 + 1, 6); g.fill(); g.fillStyle = "#8a5a34"; rr(dx - 5.5, Z1 + lift * 0.28 + 3, 11, lift * 0.72 - 3, 4); g.fill(); }
      const win = (X1 - X0) > P(5) ? [X0 + (X1 - X0) * 0.2, X1 - (X1 - X0) * 0.2] : [];
      for (const wx of win) if (door == null || Math.abs(wx - P(door)) > 22) { g.fillStyle = INK; rr(wx - 5, Z1 + lift * 0.3, 10, 10, 3); g.fill(); }
      g.fillStyle = roof; rr(X0, Z0, X1 - X0, Z1 - Z0, 9); g.fill();
      g.strokeStyle = "rgba(255,250,228,.8)"; g.lineWidth = 3; rr(X0 + 4, Z0 + 4, X1 - X0 - 8, Z1 - Z0 - 8, 6); g.stroke();
      g.fillStyle = "rgba(120,90,50,.16)"; rr(X0 + 9, Z0 + 9, X1 - X0 - 18, Z1 - Z0 - 18, 5); g.fill();
    };
    // a walled courtyard (Mary's house): low stone walls with a gap for the gate
    for (const h of L.houses) if (h.yard) {
      const y = h.yard, seg = (ax, az, bx, bz) => { for (const [w, c] of [[9, INK], [5, "#dcc49a"]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(P(ax), P(az)); g.lineTo(P(bx), P(bz)); g.stroke(); } };
      g.fillStyle = "rgba(226,200,150,.55)"; g.fillRect(P(y.x0), P(h.z1), P(y.x1 - y.x0), P(y.z1 - h.z1));
      seg(y.x0, h.z1 - 0.2, y.x0, y.z1); seg(y.x0, y.z1, y.gate[0], y.z1); seg(y.gate[1], y.z1, y.x1, y.z1); seg(y.x1, y.z1, y.x1, y.z0 + 0.6); seg(y.x1, y.z0 + 0.6, h.x1, y.z0 + 0.6);
    }
    for (const h of L.houses) block(h.x0, h.z0, h.x1, h.z1, h.h, h.color === "plasterR" ? "#efc8a6" : h.color === "plasterW" ? "#f8f0dc" : "#f2e2bc", h.color === "plasterR" ? "#d49c78" : "#d8bc8c", h.door);
    const sh = L.shop; block(sh.x0, sh.z0, sh.x1, sh.z1, sh.h, "#d6a866", "#a87c48", null);
    // the market walls
    for (const [x0, z0, x1, z1] of marketWallSegs()) { g.fillStyle = INK; rr(P(x0) - 2, P(z0) - 2, P(x1 - x0) + 4, P(z1 - z0) + 4, 4); g.fill(); g.fillStyle = "#dcc49a"; rr(P(x0), P(z0), P(x1 - x0), P(z1 - z0), 3); g.fill(); }
    // market stalls: striped awnings
    const awn = { cloth: ["#f4ecd8", "#d8b878"], clothR: ["#f4ecd8", "#c8584a"], clothB: ["#f4ecd8", "#5a7ab0"] };
    for (const st of L.stalls) {
      const x = P(st.x - 1.5), y = P(st.z - 1), w = P(3), h = P(2.1), c = awn[st.c] || awn.cloth;
      g.fillStyle = "rgba(50,34,16,.3)"; rr(x + 6, y + 6, w, h, 8); g.fill();
      g.fillStyle = INK; rr(x - 2.5, y - 2.5, w + 5, h + 5, 9); g.fill();
      g.save(); rr(x, y, w, h, 7); g.clip(); for (let i = 0; i < 6; i++) { g.fillStyle = c[i % 2]; g.fillRect(x + i * w / 6, y, w / 6 + 1, h); } g.restore();
      g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; rr(x + 3, y + 3, w - 6, h - 6, 5); g.stroke();
    }
    // the well: a chunky stone ring
    const wl = L.well, wx = P(wl.x), wz = P(wl.z), R = P(1.35);
    g.fillStyle = "rgba(50,34,16,.32)"; g.beginPath(); g.arc(wx + 6, wz + 6, R, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(wx, wz, R + 3, 0, 7); g.fill();
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#cdb48a" : "#e2cfa6"; g.beginPath(); g.moveTo(wx, wz); g.arc(wx, wz, R, i * 0.628 + 0.03, (i + 1) * 0.628 - 0.03); g.closePath(); g.fill(); }
    g.fillStyle = INK; g.beginPath(); g.arc(wx, wz, R * 0.6 + 2.5, 0, 7); g.fill();
    const wg = g.createRadialGradient(wx - 4, wz - 4, 2, wx, wz, R * 0.6); wg.addColorStop(0, "#7ac0e0"); wg.addColorStop(1, "#2a6a98"); g.fillStyle = wg; g.beginPath(); g.arc(wx, wz, R * 0.6, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.ellipse(wx - 5, wz - 5, 5, 2.5, -0.5, 0, 7); g.fill();
    // trees: blob canopies with an ink rim, a lit side and a soft shadow (drawn north to south so they overlap well)
    for (const t of L.trees.filter((t) => !t.bg).sort((a, b) => a.z - b.z)) {
      const x = P(t.x), y = P(t.z), s = P(1.3 * t.s), fig = t.k === "fig";
      const lobes = []; const n = 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t.x; lobes.push([x + Math.cos(a) * s * 0.45, y - s * 0.3 + Math.sin(a) * s * 0.38, s * (0.5 + r() * 0.12)]); }
      lobes.push([x, y - s * 0.35, s * 0.55]);
      g.fillStyle = "rgba(40,50,20,.34)"; g.beginPath(); g.ellipse(x + s * 0.25, y + s * 0.45, s * 1.0, s * 0.55, 0, 0, 7); g.fill();
      g.fillStyle = INK; rr(x - 4, y - 2, 8, s * 0.55 + 4, 3); g.fill(); g.fillStyle = "#8a5a34"; rr(x - 2, y, 4, s * 0.55, 2); g.fill();
      g.fillStyle = INK; for (const [lx, ly, lr] of lobes) { g.beginPath(); g.arc(lx, ly, lr + 3, 0, 7); g.fill(); }
      g.fillStyle = fig ? "#5a9a44" : "#86a85a"; for (const [lx, ly, lr] of lobes) { g.beginPath(); g.arc(lx, ly, lr, 0, 7); g.fill(); }
      g.fillStyle = fig ? "#78b85a" : "#a6c47a"; for (const [lx, ly, lr] of lobes) { g.beginPath(); g.arc(lx - lr * 0.22, ly - lr * 0.25, lr * 0.55, 0, 7); g.fill(); }
      g.fillStyle = "rgba(255,255,230,.5)"; g.beginPath(); g.arc(x - s * 0.35, y - s * 0.7, s * 0.14, 0, 7); g.fill();
      if (!fig) { g.fillStyle = "#4a5a2a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + (r() - 0.5) * s, y - s * 0.3 + (r() - 0.5) * s * 0.7, 1.8, 0, 7); g.fill(); } }
    }
    // sheep: fluffy blobs
    for (const [x, z] of [[83, 31], [86, 33], [88, 30], [84, 37], [89, 36], [86, 44]]) {
      const sx = P(x), sy = P(z);
      g.fillStyle = "rgba(40,50,20,.3)"; g.beginPath(); g.ellipse(sx + 3, sy + 7, 12, 5, 0, 0, 7); g.fill();
      g.fillStyle = INK; for (const [dx, dy] of [[-5, 0], [0, -3], [5, 0], [0, 3]]) { g.beginPath(); g.arc(sx + dx, sy + dy, 7.5, 0, 7); g.fill(); }
      g.fillStyle = "#fbf6ea"; for (const [dx, dy] of [[-5, 0], [0, -3], [5, 0], [0, 3]]) { g.beginPath(); g.arc(sx + dx, sy + dy, 5.5, 0, 7); g.fill(); }
      g.fillStyle = "#3a2a20"; rr(sx + 8, sy - 4, 7, 7, 3); g.fill();
    }
    return (toyMap = cv);
  }
  // ------------------------------------------------------------ the village map screen (View / M)
  // a little red anemone on the map: five petals round a dark heart
  function flowerMark(g, x, y, k) {
    g.save(); g.translate(x, y);
    g.fillStyle = "rgba(60,20,10,.35)"; g.beginPath(); g.ellipse(1.5 * k, 2 * k, 9 * k, 4.5 * k, 0, 0, 7); g.fill();
    g.fillStyle = "#d8282e"; g.strokeStyle = "#6a1010"; g.lineWidth = 1.2 * k;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.beginPath(); g.arc(Math.cos(a) * 4.2 * k, Math.sin(a) * 4.2 * k - 3 * k, 3.6 * k, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "#2a1414"; g.beginPath(); g.arc(0, -3 * k, 2.2 * k, 0, 7); g.fill();
    g.restore();
  }
  // the player's own pins: a round-headed map pin in one of six colours, numbered
  const PIN_COLS = ["#e0483c", "#3f8fd8", "#3ab86a", "#e8a030", "#a060d0", "#e070a8"];
  function pinMark(g, x, y, n, c, k = 1, alpha = 1) {
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(k, k);
    g.fillStyle = "rgba(30,15,5,.35)"; g.beginPath(); g.ellipse(3, 2, 9, 4, 0, 0, 7); g.fill();
    g.strokeStyle = "#3a2210"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -22); g.stroke();
    g.fillStyle = PIN_COLS[c % PIN_COLS.length]; g.strokeStyle = "#3a2210"; g.lineWidth = 3; g.beginPath(); g.arc(0, -32, 14, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.arc(-5, -37, 4.5, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = "900 15px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 0, -31);
    g.restore();
  }
  // the game's clay pieces, drawn on the map the way CSS border-image does it: corners keep their shape, the middle stretches
  const CLAY = {};
  function clay(name) { if (!CLAY[name]) { CLAY[name] = new Image(); CLAY[name].src = `data/clay/${name}.webp?v=1`; } return CLAY[name]; }
  const CUT = { slab: [84, "#f2e4bd"], btn: [66, "#f8ebca"], btngold: [66, "#f3b840"], note: [62, "#4e3323"] };
  function clayBox(g, name, x, y, w, h, e) {
    const im = clay(name), [c, fill] = CUT[name]; e = Math.min(e, w / 2, h / 2);
    g.fillStyle = "rgba(40,22,8,.28)"; VG.roundRect(g, x + 2, y + 5, w - 4, h - 2, e * 0.7); g.fill();
    g.fillStyle = fill; VG.roundRect(g, x + 3, y + 3, w - 6, h - 6, e * 0.6); g.fill();
    if (!im.complete || !im.naturalWidth) return;
    const W0 = im.naturalWidth, H0 = im.naturalHeight, sx = [0, c, W0 - c], sw = [c, W0 - 2 * c, c], sy = [0, c, H0 - c], sh = [c, H0 - 2 * c, c];
    const dx = [x, x + e, x + w - e], dw = [e, w - 2 * e, e], dy = [y, y + e, y + h - e], dh = [e, h - 2 * e, e];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (dw[i] > 0 && dh[j] > 0) g.drawImage(im, sx[i], sy[j], sw[i], sh[j], dx[i], dy[j], dw[i], dh[j]);
  }
  ["slab", "btn", "btngold", "note"].forEach(clay);
  function pinPop(g, info, P) {          // a ring that grows (dropped) or a pin that fades (taken away)
    const fx = info.pinFx; if (!fx) return; const a = (info.t - fx.t) / 0.6; if (a < 0 || a > 1) return;
    const p = P(fx.x, fx.z); g.save(); g.globalAlpha = 1 - a; g.strokeStyle = fx.gone ? "#fbf0d4" : "#ffe08a"; g.lineWidth = 4;
    g.beginPath(); g.ellipse(p.x, p.y, 12 + a * 40, 6 + a * 20, 0, 0, 7); g.stroke(); g.restore();
  }
  // the names on the map: [text, x, z, nudge down in 2D-map pixels, height above the ground in the diorama]
  const PLACES = [["MARY'S HOUSE", 12.1, 25.6, 26, 4], ["JOSEPH'S HOUSE", 35, 24, 24, 4], ["CARPENTER'S SHOP", 43, 17.6, -14, 3.5], ["SYNAGOGUE", 63, 15, -6, 5.5], ["VILLAGE WELL", 48, 41.5, 20, 2.6],
    ["MARKETPLACE", 63.5, 51.5, 16, 2.5], ["SHEEP PASTURE", 86, 47, -10, 1.5], ["OLIVE GROVE", 17, 62, 0, 3], ["TERRACED HILLS", 58, 6.5, 0, 4], ["THRESHING FLOOR", 11, 35.5, 0, 1.5], ["SOUTH ROAD", 48, 69, 0, 1],
    ["THE BROW", 6, 44, 0, 1.5], ["FARMHOUSE", 17, 48, 20, 4], ["FIELDS", 83, 60, 0, 1], ["POTTER", 31.8, 46.5, 22, 3.5], ["WEAVER", 56, 33.5, 22, 3.5]];
  const SPOTS = [["Neighbour's house", 23, 15.5, 14, 3.5], ["Baking house", 32.2, 32.5, 22, 3.5], ["The family house", 68, 30, 20, 3.5], ["Olive press", 26, 50.5, 18, 2], ["Watchtower", 73, 3, 26, 6],
    ["Clay ovens", 22, 45.6, 18, 1.6], ["Vineyard", 40, 9.5, 0, 2], ["Sheepfold gate", 79, 38, 0, 1.5], ["Wheat field", 83, 56, 0, 1], ["Ploughed field", 56.7, 66.5, 0, 1], ["Vegetable garden", 67.2, 66.5, 0, 1], ["Market stalls", 63, 45, -12, 3]];
  // ------------------------------------------------------------ the living diorama map (Bobby's pick, 2026-12-19)
  // vg-core draws the real village live through the map camera; this paints what sits on top of it:
  // place names, people, pins, the objective, a compass, an overview inset and the button bar.
  // info.proj(x, z, y) gives canvas pixels; info.view is the ground under the four screen corners.
  function drawDiorama(g, Wc, Hc, info, extra = {}) {
    snapMap();
    g.clearRect(0, 0, Wc, Hc);
    const P = info.proj, zoom = info.zoom || 1, fade = (a, b) => Math.max(0, Math.min(1, (zoom - a) / (b - a)));
    // a soft warm vignette and a thin clay frame, so it reads as a map and not as play
    const vg = g.createRadialGradient(Wc / 2, Hc / 2, Hc * 0.45, Wc / 2, Hc / 2, Hc * 1.05); vg.addColorStop(0, "rgba(40,20,0,0)"); vg.addColorStop(1, "rgba(40,20,0,.42)");
    g.fillStyle = vg; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = "#a8906a"; g.lineWidth = 32; g.strokeRect(0, 0, Wc, Hc); g.strokeStyle = "#ecd9ac"; g.lineWidth = 26; g.strokeRect(0, 0, Wc, Hc);
    const boxes = [], hit = (r) => boxes.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0);
    const on = (p, m = 40) => p.vis && p.x > -m && p.x < Wc + m && p.y > -m && p.y < Hc + m;
    // you are here and the goal claim their space first
    const you = P(info.x, info.z, 2.2), goal = extra.goalAt ? P(extra.goalAt.x, extra.goalAt.z, 1.6) : null;
    if (on(you)) boxes.push({ x0: you.x - 32, y0: you.y - 110, x1: you.x + 32, y1: you.y + 10 });
    if (goal && on(goal)) boxes.push({ x0: goal.x - 22, y0: goal.y - 60, x1: goal.x + 22, y1: goal.y });
    const tag = (text, p, small, alpha) => {
      g.save(); g.globalAlpha = alpha; g.font = small ? "800 18px Nunito, sans-serif" : "400 23px Lilita One, Nunito, sans-serif"; g.textAlign = "center";
      const w = g.measureText(text).width + 22; let cx = p.x, cy = p.y;
      for (const [dx, dy] of [[0, 0], [0, -30], [0, 30], [w * 0.5, 0], [-w * 0.5, 0], [0, -60]]) { const r = { x0: cx + dx - w / 2, y0: cy + dy - 22, x1: cx + dx + w / 2, y1: cy + dy + 12 }; if (!hit(r)) { cx += dx; cy += dy; break; } }
      boxes.push({ x0: cx - w / 2, y0: cy - 22, x1: cx + w / 2, y1: cy + 12 });
      clayBox(g, "btn", cx - w / 2 - 5, cy - 24, w + 10, 38, 15);
      g.fillStyle = small ? "#7a5432" : "#4a2c18"; g.fillText(text, cx, cy + (small ? 2 : 4)); g.restore();
    };
    // place names; closer in, the smaller spots, then the people by name
    for (const [t, x, z, , y] of PLACES) { const p = P(x, z, y); if (on(p)) tag(t, p, false, 1); }
    const near = fade(1.8, 2.4); if (near > 0) for (const [t, x, z, , y] of SPOTS) { const p = P(x, z, y); if (on(p)) tag(t, p, true, near); }
    const ppl = fade(3.2, 4); if (ppl > 0) for (const pe of extra.people || []) {
      if (!pe.name) continue; const p = P(pe.x, pe.z, 2.3); if (!on(p)) continue;
      g.save(); g.globalAlpha = ppl; g.font = "800 19px Nunito, sans-serif"; g.textAlign = "center"; g.lineWidth = 5; g.strokeStyle = "rgba(250,240,214,.95)"; g.strokeText(pe.name, p.x, p.y); g.fillStyle = "#3a2210"; g.fillText(pe.name, p.x, p.y); g.restore();
    }
    const ks = Math.min(1.6, 0.9 + zoom * 0.08);
    for (const [fx, fz] of extra.flowers || []) { const p = P(fx, fz, 0.3); if (on(p)) flowerMark(g, p.x, p.y, 1.4 * ks); }
    for (const sg of extra.signs || []) { const p = P(sg.x, sg.z, 1.6); if (on(p)) signMark(g, p.x, p.y, 1.5 * ks, sg.read); }
    for (const pn of extra.pins || []) { const p = P(pn.x, pn.z, 0); if (on(p, 60)) pinMark(g, p.x, p.y, pn.n, pn.c, ks * 1.25); }
    pinPop(g, info, (x, z) => P(x, z, 0));
    if (info.cross) {          // the drop point for A / Space: a small crosshair in the middle
      const cx = Wc / 2, cy = Hc / 2; g.save(); g.strokeStyle = "rgba(58,34,16,.75)"; g.lineWidth = 5;
      for (const c of ["rgba(58,34,16,.7)", "#fbf0d4"]) { g.strokeStyle = c; g.lineWidth = c === "#fbf0d4" ? 2 : 5; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.moveTo(cx - 20, cy); g.lineTo(cx - 6, cy); g.moveTo(cx + 6, cy); g.lineTo(cx + 20, cy); g.moveTo(cx, cy - 20); g.lineTo(cx, cy - 6); g.moveTo(cx, cy + 6); g.lineTo(cx, cy + 20); g.stroke(); }
      g.restore();
    }
    for (const m of extra.marks || []) {
      if (m.main && goal) { if (m.label && on(goal)) taskTag(g, m.label, goal.x, goal.y + 22, m.on, info.t); continue; }
      const p = P(m.x, m.z, 1.8); if (!on(p)) continue; const k = (m.on ? 1.25 + Math.sin(info.t * 4) * 0.1 : 1) * ks;
      if (m.on) { g.fillStyle = "rgba(240,150,40,.3)"; g.beginPath(); g.ellipse(p.x, p.y + 18, 20 * k, 10 * k, 0, 0, 7); g.fill(); }
      g.fillStyle = m.color || "#f0c040"; g.strokeStyle = "#5a3a10"; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y - 4 * k, 13 * k, 0, 7); g.fill(); g.stroke();
      g.font = `900 ${Math.round(18 * k)}px Nunito, sans-serif`; g.textAlign = "center"; g.fillStyle = "#3a2210"; g.fillText("!", p.x, p.y + 2 * k);
      if (m.label) taskTag(g, m.label, p.x, p.y + 16 * k, m.on, info.t);
    }
    if (goal && on(goal)) { const pulse = 1 + Math.sin(info.t * 4) * 0.12; star(g, goal.x, goal.y - 20, 17 * pulse * ks, "#3ac060", "#1a6a30"); }
    // you are here: a gold pin over her (or over the door of the house she's in)
    if (on(you, 0)) {
      g.fillStyle = "rgba(240,190,60,.35)"; const gp = P(info.x, info.z, 0); g.beginPath(); g.ellipse(gp.x, gp.y, 22 * ks, 11 * ks, 0, 0, 7); g.fill();
      g.save(); g.translate(you.x, you.y - 40 + Math.sin(info.t * 3) * 3); g.scale(ks, ks);
      g.fillStyle = "#f0c040"; g.strokeStyle = "#7a4a10"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 24, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(0, 40); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = extra.heroColor || "#3f6fae"; g.beginPath(); g.arc(0, -1, 15, 0, 7); g.fill(); g.fillStyle = "#f0d0b0"; g.fillRect(-7, -6, 14, 12); g.fillStyle = "#141414"; g.fillRect(-5, -2, 3, 3); g.fillRect(2, -2, 3, 3);
      g.font = "800 17px Nunito, sans-serif"; g.textAlign = "center"; const tw = g.measureText("YOU").width + 16;
      clayBox(g, "note", -tw / 2 - 4, -59, tw + 8, 32, 11); g.fillStyle = "#ffe08a"; g.fillText("YOU", 0, -36);
      g.restore();
    } else edgeArrow(g, Wc, Hc, you, extra.heroColor || "#3f6fae");
    // objective, top left
    const [sl, sr] = info.safe || [0, 0];
    g.save(); g.textAlign = "left"; g.translate(sl, 0);
    const ow = 420; clayBox(g, "slab", 40, 40, ow + 8, info.inside ? 158 : 132, 30);
    g.font = "900 17px Nunito, sans-serif"; g.fillStyle = "#a8562e"; g.fillText("NAZARETH  ·  " + (extra.hourName || "OBJECTIVE"), 66, 76);
    g.font = "400 24px Lilita One, Nunito, sans-serif"; g.fillStyle = "#4a2c18"; wrap(g, info.goal || "Explore the village", 66, 108, ow - 44, 28, 2);
    if (info.inside) { g.font = "800 17px Nunito, sans-serif"; g.fillStyle = "#7a5432"; g.fillText(`Now inside: ${info.inside}`, 66, 174); }
    g.restore();
    // compass (bottom left, clear of the sound button), and the overview inset top right once zoomed in
    compass(g, 124 + sl, Hc - 156, 50);
    const ins = fade(1.25, 1.6);
    if (ins > 0) {
      const mw = 280, mh = mw * D / W, mx = Wc - mw - 44 - sr, my = 150;
      g.save(); g.globalAlpha = ins;
      clayBox(g, "slab", mx - 16, my - 16, mw + 32, mh + 32, 28);
      g.drawImage(mapArt(), mx, my, mw, mh);
      const sx = mw / W, c = info.view || [];
      if (c.length === 4) { g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip(); g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.beginPath(); c.forEach((q, i) => (i ? g.lineTo : g.moveTo).call(g, mx + q.x * sx, my + q.z * sx)); g.closePath(); g.stroke(); g.restore(); }
      for (const pn of extra.pins || []) { g.fillStyle = PIN_COLS[pn.c % 6]; g.strokeStyle = "#3a2210"; g.lineWidth = 1.5; g.beginPath(); g.arc(mx + pn.x * sx, my + pn.z * sx, 4, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = extra.heroColor || "#3f6fae"; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(mx + info.x * sx, my + info.z * sx, 5, 0, 7); g.fill(); g.stroke();
      g.restore();
    }
    // zoom level, bottom right
    g.save(); g.textAlign = "center"; g.font = "900 19px Nunito, sans-serif"; const zt = `Zoom ${zoom > 1.04 ? zoom.toFixed(1).replace(".0", "") : "1"}×`;
    const zw = 150; clayBox(g, "btn", Wc - zw - 44 - sr, Hc - 154, zw, 48, 18);
    g.fillStyle = "#4a2c18"; g.fillText(zt, Wc - zw / 2 - 44 - sr, Hc - 124); g.restore();
    controlBar(g, Wc, Hc, info);
  }
  // an arrow at the screen edge pointing to where she is, when she's out of view
  function edgeArrow(g, Wc, Hc, p, col) {
    const cx = Wc / 2, cy = Hc / 2; let dx = p.x - cx, dy = p.y - cy; if (!p.vis) { dx = -dx; dy = -dy; }
    const m = Math.max(Math.abs(dx) / (Wc / 2 - 70), Math.abs(dy) / (Hc / 2 - 70)) || 1, x = cx + dx / m, y = cy + dy / m, a = Math.atan2(dy, dx);
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#f0c040"; g.strokeStyle = "#7a4a10"; g.lineWidth = 3; g.beginPath(); g.moveTo(22, 0); g.lineTo(-12, -16); g.lineTo(-12, 16); g.closePath(); g.fill(); g.stroke();
    g.rotate(-a); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore();
  }
  // the bottom bar: each button as the device in use shows it (B / ○ / A on pads, key caps and the mouse on a computer)
  function controlBar(g, Wc, Hc, info) {
    const dev = Input.device(), pad = dev === "pad", touch = dev === "touch", back = info.fromPause ? "Back to menu" : "Back to game";
    const pt = pad ? Input.padType() : "kbd";
    const PAD = { xbox: { a: "A", b: "B", x: "X", y: "Y" }, ps: { a: "✕", b: "○", x: "□", y: "△" }, switch: { a: "B", b: "A", x: "Y", y: "X" } }[pt] || { a: "A", b: "B", x: "X", y: "Y" };
    const items = touch ? [["tap", "✕", back], ["key", "Drag", "Move map"], ["key", "Pinch", "Zoom"], ["key", "Hold", "Pin"]] : pad
      ? [["face", PAD.b, back, true], ["stick", "L", "Move"], ["stick", "R", "Zoom"], ["face", PAD.a, "Pin"], ["face", PAD.x, "Find me"], ["face", PAD.y, "Goal"]]
      : [["key", "Esc", back, true], ["key", "Drag", "Move", false, true], ["key", "Wheel", "Zoom", false, true], ["key", "Right-click", "Pin", false, true], ["key", "C", "Find me"], ["key", "G", "Goal"]];
    buttonBar(g, Wc / 2, Hc - 76, items, pt);
  }
  function drawMap(g, Wc, Hc, info, extra = {}) {
    snapMap();
    g.clearRect(0, 0, Wc, Hc);
    // wooden frame and parchment
    g.fillStyle = "#4a2e1c"; VG.roundRect(g, 40, 30, Wc - 80, Hc - 60, 34); g.fill();
    g.fillStyle = "#6a4428"; VG.roundRect(g, 54, 44, Wc - 108, Hc - 88, 28); g.fill();
    g.strokeStyle = "#c89a58"; g.lineWidth = 4; VG.roundRect(g, 66, 56, Wc - 132, Hc - 112, 24); g.stroke();
    const px0 = 84, py0 = 74, pw = Wc - 168, ph = Hc - 148;
    const pg = g.createRadialGradient(Wc / 2, Hc / 2, 100, Wc / 2, Hc / 2, Wc * 0.6); pg.addColorStop(0, "#f2e2bc"); pg.addColorStop(1, "#d8c090");
    g.fillStyle = pg; VG.roundRect(g, px0, py0, pw, ph, 18); g.fill();
    // corner studs
    for (const [x, y] of [[70, 60], [Wc - 70, 60], [70, Hc - 60], [Wc - 70, Hc - 60]]) { g.fillStyle = "#c89a58"; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.fillStyle = "#3a7a8a"; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
    // the village in its own window right of the sidebar; zoom > 1 shows a closer view centred on (cx, cz)
    const VX = 430, VY = 132, VW = Wc - 100 - VX, VH = Hc - 118 - VY;
    const k0 = Math.min(VW / W, VH / D), vw = W * k0, vh = D * k0, vx = VX + (VW - vw) / 2, vy = VY + (VH - vh) / 2;
    const zoom = info.zoom || 1, k = k0 * zoom;
    const cx = info.cx != null ? info.cx : W / 2, cz = info.cz != null ? info.cz : D / 2;
    const ox = vx + vw / 2 - cx * k, oy = vy + vh / 2 - cz * k;
    const X = (x) => ox + x * k, Y = (z) => oy + z * k;
    g.save(); VG.roundRect(g, vx, vy, vw, vh, 22); g.clip();
    g.fillStyle = "#a8b862"; g.fillRect(vx, vy, vw, vh);
    g.drawImage(mapArt(), X(0), Y(0), W * k, D * k);
    // labels: placed one by one, each nudged clear of the pin, the goal star and the labels before it
    const yx = X(info.x), yy = Y(info.z), bob = Math.sin(info.t * 5) * 5;
    const boxes = [{ x0: yx - 30, y0: yy - 106, x1: yx + 30, y1: yy + 12 }];
    const gs = extra.goalAt ? { x: X(extra.goalAt.x) + 34, y: Y(extra.goalAt.z) - 26 } : null;
    if (gs) boxes.push({ x0: gs.x - 20, y0: gs.y - 20, x1: gs.x + 20, y1: gs.y + 20 });
    const hit = (r) => boxes.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0);
    const label = (text, x, z, dy = 0, small = false, alpha = 1) => {
      g.save(); g.globalAlpha = alpha;
      g.font = small ? "700 16px Nunito, sans-serif" : "700 21px Cinzel, serif"; g.textAlign = "center"; const w = g.measureText(text).width + 18;
      let cx = X(x), cy = Y(z) + dy;
      const tries = [[0, 0], [0, 28], [0, -28], [w * 0.45, 0], [-w * 0.45, 0], [w * 0.45, -20], [-w * 0.45, 20], [0, 56], [0, -56]];
      for (const [ddx, ddy] of tries) { const r = { x0: cx + ddx - w / 2 - 3, y0: cy + ddy - 20, x1: cx + ddx + w / 2 + 3, y1: cy + ddy + 11 }; if (!hit(r)) { cx += ddx; cy += ddy; break; } }
      boxes.push({ x0: cx - w / 2 - 3, y0: cy - 20, x1: cx + w / 2 + 3, y1: cy + 11 });
      g.fillStyle = "rgba(50,30,14,.35)"; VG.roundRect(g, cx - w / 2 + 3, cy - 14, w, 25, 10); g.fill();
      g.fillStyle = "#5a3a22"; VG.roundRect(g, cx - w / 2 - 2.5, cy - 19.5, w + 5, 30, 12); g.fill();
      g.fillStyle = "#fbf0d4"; VG.roundRect(g, cx - w / 2, cy - 17, w, 25, 10); g.fill();
      g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(cx - w / 2 + 8, cy - 14, w - 16, 2.5);
      g.fillStyle = small ? "#5a3a1a" : "#4a2e1a"; g.fillText(text, cx, cy + (small ? 2 : 4));
      g.restore();
    };
    for (const [t, x, z, dy] of PLACES) label(t, x, z, dy);
    // closer in, smaller places appear, then the people of the village
    const near = Math.max(0, Math.min(1, (zoom - 1.5) / 0.4));
    if (near > 0) {
      for (const [t, x, z, dy] of SPOTS) label(t, x, z, dy, true, near);
    }
    const close2 = Math.max(0, Math.min(1, (zoom - 2.3) / 0.4));
    if (close2 > 0) for (const pe of extra.people || []) {
      g.save(); g.globalAlpha = close2; const px = X(pe.x), py = Y(pe.z);
      g.fillStyle = "#3a2210"; g.beginPath(); g.arc(px, py, 7.5, 0, 7); g.fill(); g.fillStyle = pe.color || "#d8b880"; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill();
      if (pe.name) { g.font = "800 14px Nunito, sans-serif"; g.textAlign = "center"; g.lineWidth = 4; g.strokeStyle = "rgba(250,240,214,.9)"; g.strokeText(pe.name, px, py - 12); g.fillStyle = "#3a2210"; g.fillText(pe.name, px, py - 12); }
      g.restore();
    }
    // anemones still hidden, once the watchtower's lookout has shown them (js/vg-tower.js)
    for (const [fx, fz] of extra.flowers || []) flowerMark(g, X(fx), Y(fz), 1.4);
    // signposts (Nazareth notes)
    for (const sg of extra.signs || []) signMark(g, X(sg.x), Y(sg.z), 1.5, sg.read);
    for (const pn of extra.pins || []) pinMark(g, X(pn.x), Y(pn.z), pn.n, pn.c, 1.1);
    pinPop(g, info, (x, z) => ({ x: X(x), y: Y(z) }));
    // task markers
    // task markers: a pin per active task with its name; the task being guided pulses (the main story uses the star)
    for (const m of extra.marks || []) {
      const mx = X(m.x), my = Y(m.z);
      if (m.main && gs) { if (m.label) taskTag(g, m.label, gs.x, gs.y + 30, m.on, info.t); continue; }
      const k = m.on ? 1.25 + Math.sin(info.t * 4) * 0.1 : 1;
      if (m.on) { g.fillStyle = "rgba(240,150,40,.3)"; g.beginPath(); g.ellipse(mx, my, 20 * k, 10 * k, 0, 0, 7); g.fill(); }
      g.fillStyle = m.color || "#f0c040"; g.strokeStyle = "#5a3a10"; g.lineWidth = 3; g.beginPath(); g.arc(mx, my - 18 * k, 13 * k, 0, 7); g.fill(); g.stroke();
      g.font = `900 ${Math.round(18 * k)}px Nunito, sans-serif`; g.textAlign = "center"; g.fillStyle = "#3a2210"; g.fillText("!", mx, my - 12 * k);
      if (m.label) taskTag(g, m.label, mx, my + 16, m.on, info.t);
    }
    // goal star
    if (gs) { const pulse = 1 + Math.sin(info.t * 4) * 0.12; star(g, gs.x, gs.y, 15 * pulse, "#3ac060", "#1a6a30"); }
    // you are here: the pin, with its own small tag on top so it never sits on a place name
    g.fillStyle = "rgba(240,190,60,.35)"; g.beginPath(); g.ellipse(yx, yy, 22 + Math.sin(info.t * 5) * 4, 12, 0, 0, 7); g.fill();
    g.save(); g.translate(yx, yy - 46 + bob);
    g.fillStyle = "#f0c040"; g.strokeStyle = "#7a4a10"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 24, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(0, 40); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = extra.heroColor || "#3f6fae"; g.beginPath(); g.arc(0, -1, 15, 0, 7); g.fill(); g.fillStyle = "#f0d0b0"; g.fillRect(-7, -6, 14, 12); g.fillStyle = "#141414"; g.fillRect(-5, -2, 3, 3); g.fillRect(2, -2, 3, 3);
    g.font = "800 17px Nunito, sans-serif"; g.textAlign = "center"; const tw = g.measureText("YOU").width + 16;
    clayBox(g, "note", -tw / 2 - 4, -59, tw + 8, 32, 11); g.fillStyle = "#ffe08a"; g.fillText("YOU", 0, -36);
    g.restore();
    g.restore();      // end of the map window clip
    g.strokeStyle = "#5a3a22"; g.lineWidth = 6; VG.roundRect(g, vx, vy, vw, vh, 22); g.stroke();
    g.strokeStyle = "rgba(255,244,214,.55)"; g.lineWidth = 2.5; VG.roundRect(g, vx + 6, vy + 6, vw - 12, vh - 12, 17); g.stroke();
    if (zoom > 1) { // a small overview in the corner showing which part you're looking at
      const mw = 190, mh = mw * D / W, mx = vx + vw - mw - 16, my = vy + 16;
      g.fillStyle = "#5a3a22"; VG.roundRect(g, mx - 4, my - 4, mw + 8, mh + 8, 10); g.fill();
      g.drawImage(mapArt(), mx, my, mw, mh);
      const sx = mw / W, rx = (vx - ox) / k, rz = (vy - oy) / k, rw = vw / k, rh = vh / k;
      g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.strokeRect(mx + rx * sx, my + rz * sx, rw * sx, rh * sx);
      g.fillStyle = extra.heroColor || "#3f6fae"; g.beginPath(); g.arc(mx + info.x * sx, my + info.z * sx, 4, 0, 7); g.fill();
    }
    // title plaque, objective, compass, controls
    g.fillStyle = "#5a3820"; VG.roundRect(g, Wc / 2 - 300, 26, 600, 92, 18); g.fill(); g.strokeStyle = "#c89a58"; g.lineWidth = 4; VG.roundRect(g, Wc / 2 - 290, 34, 580, 76, 14); g.stroke();
    g.font = "700 50px Cinzel, serif"; g.fillStyle = "#f6e6c0"; g.fillText("MAP: NAZARETH", Wc / 2, 90);
    // left sidebar: objective, signs left, compass, zoom help (never over the map window)
    const SX = 96, SW = 300;
    g.fillStyle = "rgba(90,56,32,.92)"; VG.roundRect(g, SX, 150, SW, 236, 14); g.fill(); g.strokeStyle = "#c89a58"; g.lineWidth = 3; g.stroke();
    g.textAlign = "left"; g.font = "800 19px Nunito, sans-serif"; g.fillStyle = "#f0c75e"; g.fillText("CURRENT OBJECTIVE:", SX + 20, 184);
    g.font = "700 22px Cinzel, serif"; g.fillStyle = "#fbf1dc"; wrap(g, (info.goal || "Explore the village").toUpperCase(), SX + 20, 216, SW - 40, 26, 4);
    if (info.inside) { g.font = "italic 700 18px Nunito, sans-serif"; g.fillStyle = "#e8d8b8"; g.fillText(`Now inside: ${info.inside}`, SX + 20, 330); }
    if (extra.signs) { const left = extra.signs.filter((x) => !x.read).length; signMark(g, SX + 36, 366, 1.4, false); g.textAlign = "left"; g.font = "700 18px Nunito, sans-serif"; g.fillStyle = "#f0dcb0"; g.fillText(left ? `${left} sign${left > 1 ? "s" : ""} to read` : "All signs read", SX + 60, 366); }
    compass(g, SX + SW / 2, 540, 62);
    g.fillStyle = "rgba(90,56,32,.92)"; VG.roundRect(g, SX, 660, SW, 172, 14); g.fill(); g.strokeStyle = "#c89a58"; g.lineWidth = 3; g.stroke();
    const dev = Input.device(), pad = dev === "pad", touch = dev === "touch";
    g.textAlign = "left"; g.font = "800 19px Nunito, sans-serif"; g.fillStyle = "#f0c75e"; g.fillText(`ZOOM  ${zoom > 1.04 ? zoom.toFixed(1).replace(".0", "") + "x" : "1x"}  (up to 10x)`, SX + 20, 694);
    // zoom meter
    const zm = Math.log(zoom) / Math.log(10); g.fillStyle = "rgba(0,0,0,.35)"; VG.roundRect(g, SX + 20, 708, SW - 40, 12, 6); g.fill(); g.fillStyle = "#f0c75e"; VG.roundRect(g, SX + 20, 708, Math.max(12, (SW - 40) * zm), 12, 6); g.fill();
    g.font = "700 18px Nunito, sans-serif"; g.fillStyle = "#fbf1dc";
    const tips = touch ? ["Pinch to zoom, drag to look around", "Tap ◎ to find you, ★ for the goal"] : pad ? ["Zoom in close to see every pot,", "cobble and doorway."] : ["Drag with the mouse to move the map.", "Wheel zooms where you point.", "Double-click to zoom in."];
    tips.forEach((ln, i) => g.fillText(ln, SX + 20, 752 + i * 26));
    if (extra.footnote) { g.font = "italic 600 16px Nunito, sans-serif"; g.fillStyle = "#6a4a2a"; wrap(g, extra.footnote, SX, 866, SW, 20, 3); }
    controlBar(g, Wc, Hc, info);
    return { k0, vx, vy, vw, vh };
  }
  // a row of button glyphs with what they do: round face buttons coloured like the pad's own, key caps for the keyboard
  const FACE = { xbox: { A: "#6fd36a", B: "#ff6a5e", X: "#5aa8ff", Y: "#ffd24a" }, ps: { "✕": "#8ab4f8", "○": "#ff6a6a", "□": "#e88ad8", "△": "#5ad8b0" }, switch: {} };
  function buttonBar(g, cx, cy, items, pt) {
    g.save(); g.textBaseline = "middle";
    const parts = items.map(([kind, k, text, hot, mouse]) => {
      g.font = "900 19px Nunito, sans-serif"; const kw = kind === "face" || kind === "stick" || kind === "tap" ? 42 : g.measureText(k).width + (mouse ? 46 : 26);
      g.font = "800 22px Nunito, sans-serif"; return { kind, k, text, hot, mouse, kw, w: kw + 12 + g.measureText(text).width };
    });
    const gap = 34, total = parts.reduce((a, p) => a + p.w, 0) + gap * (parts.length - 1) + 56, h = 64, x0 = cx - total / 2;
    clayBox(g, "slab", x0, cy - h / 2 - 4, total, h + 8, 26);
    let x = x0 + 28;
    for (const p of parts) {
      if (p.kind === "face" || p.kind === "stick" || p.kind === "tap") {
        const r = 20, gx = x + r;
        const gr = g.createRadialGradient(gx - 6, cy - 7, 2, gx, cy, r); gr.addColorStop(0, "#4a4650"); gr.addColorStop(1, "#1c1a20"); g.fillStyle = gr;
        g.beginPath(); g.arc(gx, cy, r, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = 1.5; g.stroke();
        if (p.kind === "stick") { g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); g.arc(gx, cy, r - 6, 0, 7); g.stroke(); }
        g.fillStyle = p.kind === "face" ? ((FACE[pt] || {})[p.k] || "#fff") : "#fff"; g.font = `900 ${p.kind === "stick" ? 15 : 20}px Nunito, sans-serif`; g.textAlign = "center"; g.fillText(p.k, gx, cy + 1);
      } else if (p.kind === "pair") {
        const [l, r] = p.k.split(" "); let px = x;
        for (const t of [l, r]) { g.font = "900 15px Nunito, sans-serif"; const w = Math.max(34, g.measureText(t).width + 16); g.fillStyle = "#26232a"; VG.roundRect(g, px, cy - 16, w, 32, 11); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(t, px + w / 2, cy + 1); px += w + 6; }
        p.kw = px - x - 6; 
      } else {
        g.fillStyle = "#9a8a6a"; VG.roundRect(g, x, cy - 17, p.kw, 38, 8); g.fill(); g.fillStyle = "#f3e6c8"; VG.roundRect(g, x, cy - 19, p.kw, 36, 8); g.fill();
        g.fillStyle = "#2a2018"; g.font = "900 18px Nunito, sans-serif"; g.textAlign = "center";
        if (p.mouse) { mouseIcon(g, x + 16, cy - 1); g.fillText(p.k, x + 16 + (p.kw - 16) / 2 + 2, cy); } else g.fillText(p.k, x + p.kw / 2, cy);
      }
      g.textAlign = "left"; g.font = "800 22px Nunito, sans-serif"; g.fillStyle = p.hot ? "#a8562e" : "#4a2c18"; g.fillText(p.text, x + p.kw + 12, cy + 1);
      x += p.w + gap;
    }
    g.restore();
  }
  function mouseIcon(g, x, y) { g.save(); g.strokeStyle = "#2a2018"; g.lineWidth = 2; VG.roundRect(g, x - 6, y - 10, 12, 20, 6); g.stroke(); g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y - 3); g.stroke(); g.restore(); }
  // ------------------------------------------------------------ the corner minimap: a close view around the player, north up
  // a small name tag under a task pin on the map (the guided task's tag is gold)
  function taskTag(g, text, x, y, on) {
    g.save(); g.font = "900 15px Nunito, sans-serif"; g.textAlign = "center";
    const w = g.measureText(text).width + 18;
    clayBox(g, on ? "btngold" : "btn", x - w / 2 - 3, y - 4, w + 6, 29, 12);
    g.fillStyle = "#3a2210"; g.fillText(text, x, y + 15); g.restore();
  }
  function drawMini(g, Wc, Hc, info, extra = {}) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, Wc, Hc);
    const ks = Wc / 200; g.setTransform(ks, 0, 0, ks, 0, 0); Hc = Hc / ks; Wc = 200;          // drawn at 2x for a crisp small map
    const ppu = 4.8;                             // px per world unit: about 40 x 30 units in view
    g.clearRect(0, 0, Wc, Hc);
    g.save(); VG.roundRect(g, 0, 0, Wc, Hc, 14); g.clip();
    g.fillStyle = "#8a8450"; g.fillRect(0, 0, Wc, Hc);
    const cx = Wc / 2, cy = Hc / 2, X = (x) => cx + (x - info.x) * ppu, Y = (z) => cy + (z - info.z) * ppu;
    g.drawImage(mapArt(), X(0), Y(0), W * ppu, D * ppu);
    for (const [fx, fz] of extra.flowers || []) flowerMark(g, X(fx), Y(fz), 0.6);
    for (const sg of extra.signs || []) signMark(g, X(sg.x), Y(sg.z), 0.62, sg.read);
    for (const pn of extra.pins || []) pinMark(g, X(pn.x), Y(pn.z), pn.n, pn.c, 0.5);
    // quest givers and other marks
    for (const m of extra.marks || []) { const mx = X(m.x), my = Y(m.z); g.fillStyle = m.color || "#f0c040"; g.beginPath(); g.arc(mx, my, 5, 0, 7); g.fill(); g.strokeStyle = "#3a2210"; g.lineWidth = 1.5; g.stroke(); }
    // the goal: a star, or an arrow on the rim pointing to it
    if (extra.goalAt) {
      let gx = X(extra.goalAt.x), gy = Y(extra.goalAt.z); const pad = 12;
      const inside = gx > pad && gx < Wc - pad && gy > pad && gy < Hc - pad;
      if (inside) star(g, gx, gy, 8 + Math.sin(info.t * 5), "#3ac060", "#1a6a30");
      else {
        const a = Math.atan2(gy - cy, gx - cx), s = Math.min((Wc / 2 - pad) / Math.abs(Math.cos(a) || 1e-6), (Hc / 2 - pad) / Math.abs(Math.sin(a) || 1e-6));
        gx = cx + Math.cos(a) * s; gy = cy + Math.sin(a) * s;
        g.save(); g.translate(gx, gy); g.rotate(a); g.fillStyle = "#3ac060"; g.strokeStyle = "#1a6a30"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -7); g.lineTo(-3, 0); g.lineTo(-6, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
      }
    }
    // the player: a dot with a facing wedge (face 0 = +z = down on the map)
    g.save(); g.translate(cx, cy); g.rotate(-(info.face || 0));
    g.fillStyle = "rgba(255,240,180,.45)"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 18, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = extra.heroColor || "#3f6fae"; g.strokeStyle = "#fff8e0"; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, 5.5, 0, 7); g.fill(); g.stroke();
    g.restore();
    g.strokeStyle = "#c89a58"; g.lineWidth = 3; VG.roundRect(g, 1.5, 1.5, Wc - 3, Hc - 3, 13); g.stroke();
    g.font = "700 11px Cinzel, serif"; g.fillStyle = "#fff3d6"; g.textAlign = "center"; g.fillText("N", Wc / 2, 13);
    if (info.inside) { g.fillStyle = "rgba(20,14,10,.72)"; g.fillRect(0, Hc - 22, Wc, 22); g.font = "700 12px Nunito, sans-serif"; g.fillStyle = "#fff3d6"; g.fillText(info.inside, Wc / 2, Hc - 7); }
  }
  // a little signpost marker; unread ones get a gold badge
  function signMark(g, x, y, sc, read) {
    g.save(); g.translate(x, y); g.scale(sc, sc);
    g.fillStyle = "#3a2412"; g.fillRect(-1.5, -4, 3, 12); VG.roundRect(g, -10, -14, 20, 11, 3); g.fill();
    g.fillStyle = read ? "#b8946a" : "#d8a860"; VG.roundRect(g, -8.5, -12.5, 17, 8, 2); g.fill();
    if (!read) { g.fillStyle = "#5a3a10"; g.beginPath(); g.arc(9, -16, 6.5, 0, 7); g.fill(); g.fillStyle = "#ffd65a"; g.beginPath(); g.arc(9, -16, 5, 0, 7); g.fill(); g.fillStyle = "#5a3a10"; g.fillRect(8, -19.5, 2, 4.5); g.fillRect(8, -13.8, 2, 2); }
    g.restore();
  }
  function wrap(g, text, x, y, maxW, lh, maxLines = 2) {
    const words = text.split(" "); let line = "", n = 0;
    for (const w of words) { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines) return; } else line = t; }
    g.fillText(line, x, y);
  }
  function star(g, x, y, r, fill, stroke) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath();
    g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 3; g.stroke();
  }
  function compass(g, x, y, r) {
    g.fillStyle = "rgba(250,240,214,.8)"; g.beginPath(); g.arc(x, y, r + 12, 0, 7); g.fill(); g.strokeStyle = "#8a6a3a"; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a + 0.5) * r * 0.25, y + Math.sin(a + 0.5) * r * 0.25); g.lineTo(x + Math.cos(a - 0.5) * r * 0.25, y + Math.sin(a - 0.5) * r * 0.25); g.closePath(); g.fillStyle = i === 0 ? "#b8343a" : "#3a5a7a"; g.fill(); }
    g.font = "400 22px Lilita One, Nunito, sans-serif"; g.fillStyle = "#4a2c18"; g.textAlign = "center";
    g.fillText("N", x, y - r - 16); g.fillText("S", x, y + r + 30); g.fillText("E", x + r + 26, y + 8); g.fillText("W", x - r - 26, y + 8);
  }

  return { build, L, drawMap, drawDiorama, drawMini, F, jar, paintGround };
})();
