// The cave dungeon as plain data and rules on a strict tile grid (10 x 8 tiles a room, walls included).
// No drawing in here, so the same file runs the game (js/cave/game.js) and the solver (tools/cave/solve.js).
//   # wall   . floor   ~ deep water (falls back to the room's entrance)   > < ^ v fast water (carries you along)
//   1 bridge down while the sluice is at 0   2 bridge down while it is at 1   L sluice lever
//   B block   P pressure plate   G barred gate (open once every plate in the room holds a block)
//   O Gospel Bob   R the fallen stones in front of him (the end: clear them)
//   b brazier   l lamp   k bronze key   s staff   K seal key   * the spring   @ start
//   D bronze-key door   C cedar door (opens when every brazier in the room is lit)   S seal-key door
(function (root) {
  const W = 10, H = 8;
  const ROOMS = {
    staff: { name: "The Shepherd's Store", at: [0, 0], map: [
      "##########",
      "#s.G.....#",
      "####.B...#",
      "#...~~...#",
      "#.P.~~...#",
      "#........#",
      "#........#",
      "######CC##"] },
    upper: { name: "The Upper Chamber", at: [1, 0], map: [
      "##########",
      "##....#OO#",
      "#.~**~#RR#",
      "#.~~~~...#",
      "#........#",
      "#........#",
      "##......##",
      "####SS####"] },
    channel: { name: "The Fast Channel", at: [2, 0], map: [
      "##########",
      "#K.#~~...#",
      "#..G22..L#",
      "####~~#..#",
      "#>>>>>>>~#",
      "#P.......#",
      "#......B.#",
      "####..####"] },
    braziers: { name: "The Hall of Braziers", at: [0, 1], map: [
      "######CC##",
      "#b.22....#",
      "###~~...b#",
      "#....L...D",
      "#........D",
      "#B>>>>>v##",
      "#.......b#",
      "##########"] },
    entrance: { name: "The Cistern Steps", at: [1, 1], map: [
      "####SS####",
      "#~~~.....#",
      "#.~~..l..#",
      "D.11......",
      "D.11......",
      "#.~~.....#",
      "#~~~.....#",
      "####@.####"] },
    quarry: { name: "The Old Quarry", at: [2, 1], map: [
      "####..####",
      "#LG...~~.#",
      "###...~~.#",
      "....B.22k#",
      "..#...22.#",
      "#..B..~~.#",
      "#P...P~~.#",
      "##########"] },
  };
  const GRID = {}; for (const id in ROOMS) GRID[ROOMS[id].at.join()] = id;
  const at = (x, y) => { const id = GRID[Math.floor(x / W) + "," + Math.floor(y / H)]; if (!id) return null; const o = ROOMS[id].at; return { id, ch: ROOMS[id].map[y - o[1] * H][x - o[0] * W] }; };
  const find = (id, ch) => { const o = ROOMS[id].at, r = []; ROOMS[id].map.forEach((l, y) => [...l].forEach((c, x) => { if (c === ch) r.push([x + o[0] * W, y + o[1] * H]); })); return r; };
  const DIRS = { ">": [1, 0], "<": [-1, 0], "^": [0, -1], v: [0, 1] };
  const key = (x, y) => y * 100 + x, xy = (k) => [k % 100, Math.floor(k / 100)];
  // ---- the state: x,y tile | b blocks in this room | s sluice 0/1 | i things (bits) | l lit braziers (bits) | g rooms whose plates are held (bits)
  const LAMP = 1, KEY = 2, STAFF = 4, SEAL = 8, BRONZE_OPEN = 16, SEAL_OPEN = 32, ITEM = { l: LAMP, k: KEY, s: STAFF, K: SEAL };
  const blocks0 = {}, plates = {}, braziers = {}; for (const id in ROOMS) { blocks0[id] = find(id, "B").map((p) => key(...p)); plates[id] = find(id, "P").map((p) => key(...p)); braziers[id] = find(id, "b").map((p) => key(...p)); }
  const ALLB = Object.values(braziers).flat(), GATED = Object.keys(plates).filter((i) => plates[i].length);
  const start = () => { const [x, y] = find("entrance", "@")[0]; return { x, y, b: blocks0.entrance.slice(), s: 0, i: 0, l: 0, g: 0 }; };
  const solved = (s, id) => GATED.includes(id) && !!(s.g & (1 << GATED.indexOf(id)));
  const blocksOf = (s, id) => (solved(s, id) ? plates[id] : blocks0[id]).slice();        // where a room's blocks are when you walk in
  const isLit = (s, k) => !!(s.l & (1 << ALLB.indexOf(k)));
  const cedarOpen = (s) => braziers.braziers.every((k) => isLit(s, k));
  // what a tile is right now:  # solid   . walkable   B block   ~ deep   ><^v fast water   D S C a closed door
  function kind(s, x, y) {
    const t = at(x, y); if (!t) return "#"; const c = t.ch;
    if (s.b.includes(key(x, y))) return "B";
    if ("#bL*ORlksK".includes(c)) return "#";
    if (c === "G") return solved(s, t.id) ? "." : "#";
    if (c === "1") return s.s === 0 ? "." : "~"; if (c === "2") return s.s === 1 ? "." : "~";
    if (c === "D") return s.i & BRONZE_OPEN ? "." : "D"; if (c === "S") return s.i & SEAL_OPEN ? "." : "S"; if (c === "C") return cedarOpen(s) ? "." : "C";
    return "~<>^v".includes(c) ? c : ".";
  }
  // pushing the block at x,y one tile along dx,dy: the new state, or null when it won't go.
  // A block on a plate has settled in; blocks stay in their room, off doors, bridges and doorways to the side.
  function push(s, x, y, dx, dy) {
    const id = at(x, y).id, bx = x + dx, by = y + dy, u = at(bx, by);
    if (!s.b.includes(key(x, y)) || plates[id].includes(key(x, y)) || !u || u.id !== id || kind(s, bx, by) !== "." || !".PB".includes(u.ch)) return null;
    const b = s.b.map((q) => (q === key(x, y) ? key(bx, by) : q)), g = plates[id].length && plates[id].every((p) => b.includes(p)) ? s.g | (1 << GATED.indexOf(id)) : s.g;
    return { ...s, b, g };
  }
  // the tiles the fast water carries you over, and where it lets you out (land: null when it drops you in deep water)
  function ride(s, x, y) { const path = []; let k = kind(s, x, y), n = 0; while (DIRS[k] && n++ < 30) { path.push([x, y]); x += DIRS[k][0]; y += DIRS[k][1]; k = kind(s, x, y); } return { path, land: k === "." ? [x, y] : null, end: [x, y] }; }
  // over one tile of water with the staff: the landing tile, or null
  function vault(s, x, y, dx, dy) { if (!(s.i & STAFF) || !"~<>^v".includes(kind(s, x + dx, y + dy))) return null; const a = at(x, y), t = at(x + 2 * dx, y + 2 * dy); return t && t.id === a.id && kind(s, x + 2 * dx, y + 2 * dy) === "." ? [x + 2 * dx, y + 2 * dy] : null; }
  // using what stands on tile x,y (from the tile beside it): { s: new state, what } or { need } or null
  function use(s, x, y) {
    const t = at(x, y); if (!t) return null; const c = t.ch;
    if (c === "L") return { what: "lever", s: { ...s, s: 1 - s.s } };
    if (c === "b") { const k = key(x, y); if (isLit(s, k)) return null; return s.i & LAMP ? { what: "light", s: { ...s, l: s.l | (1 << ALLB.indexOf(k)) } } : { what: "light", need: "lamp" }; }
    if (ITEM[c]) { const gone = c === "k" ? KEY | BRONZE_OPEN : c === "K" ? SEAL | SEAL_OPEN : ITEM[c]; return s.i & gone ? null : { what: "take", item: c, s: { ...s, i: s.i | ITEM[c] } }; }
    if (c === "D" && !(s.i & BRONZE_OPEN)) return s.i & KEY ? { what: "bronze", s: { ...s, i: (s.i & ~KEY) | BRONZE_OPEN } } : { what: "bronze", need: "key" };
    if (c === "S" && !(s.i & SEAL_OPEN)) return s.i & SEAL ? { what: "seal", s: { ...s, i: (s.i & ~SEAL) | SEAL_OPEN } } : { what: "seal", need: "sealkey" };
    if (c === "C" && !cedarOpen(s)) return { what: "cedar", need: "fire" };
    if (c === "R") return { what: "stones" };
    if (c === "*") return { what: "spring" };
    return null;
  }
  root.CaveRules = { W, H, ROOMS, at, find, DIRS, key, xy, start, kind, push, ride, vault, use, blocksOf, solved, isLit, cedarOpen, plates, braziers, ALLB, GATED, LAMP, KEY, STAFF, SEAL, BRONZE_OPEN, SEAL_OPEN, ITEM };
})(typeof window !== "undefined" ? window : globalThis);
