// node tools/cave/solve.js : walks every state of the cave dungeon a player can reach, with the game's own rules, and checks that
// it can be finished, that the order is forced, and that no move traps the player for good. --plan prints the shortest run as JSON.
require("../../js/cave/rules.js"); const R = globalThis.CaveRules, { at, kind, key } = R, V = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const enc = (s) => [s.x, s.y, s.b.slice().sort().join("."), s.s, s.i, s.l, s.g].join("|");
function next(s, ban) {
  const out = [], here = at(s.x, s.y).id;
  const go = (n, x, y, why, d) => { n = { ...n, x, y }; const id = at(x, y).id; if (id !== here) n.b = R.blocksOf(n, id); out.push([n, { why, x, y, d }]); };
  for (const [dx, dy] of V) { const x = s.x + dx, y = s.y + dy, k = kind(s, x, y), d = [dx, dy];
    if (k === ".") go(s, x, y, "walk", d);
    else if (k === "B") { const n = R.push(s, x, y, dx, dy); if (n) go(n, x, y, "push", d); }
    else if (R.DIRS[k]) { const r = R.ride(s, x, y); if (r.land) go(s, ...r.land, "ride", d); }
    const u = at(x, y) && at(x, y).id === here && R.use(s, x, y); if (u && u.s && !(u.item && R.ITEM[u.item] & ban)) out.push([{ ...u.s, x: s.x, y: s.y }, { why: u.what, x, y, d, item: u.item }]);
    const v = R.vault(s, s.x, s.y, dx, dy); if (v) go(s, ...v, "vault", d); }
  return out; }
const goal = (s) => V.some(([a, b]) => (at(s.x + a, s.y + b) || {}).ch === "R");
function run(ban = 0) { const s0 = R.start(), e0 = enc(s0), seen = new Map([[e0, null]]), st = new Map([[e0, s0]]), rev = new Map(), q = [s0], wins = []; let win = null;
  for (let h = 0; h < q.length; h++) { const s = q[h], e = enc(s); if (goal(s)) { win = win || e; wins.push(e); } for (const [n, a] of next(s, ban)) { const k = enc(n); if (!rev.has(k)) rev.set(k, []); rev.get(k).push(e); if (!seen.has(k)) { seen.set(k, [e, a]); st.set(k, n); q.push(n); } } }
  return { seen, st, rev, win, wins }; }
const A = run(), plan = []; for (let k = A.win; k && A.seen.get(k); k = A.seen.get(k)[0]) plan.unshift(A.seen.get(k)[1]);
if (process.argv.includes("--plan")) { console.log(JSON.stringify(plan)); process.exit(A.win ? 0 : 1); }
let bad = !A.win; console.log("states", A.st.size, "| can finish:", !!A.win, "| shortest run:", plan.length, "moves,", plan.filter((p) => p.why === "push").length, "pushes"); console.log("order:", plan.filter((p) => !/walk|push/.test(p.why)).map((p) => (p.item ? { l: "LAMP", k: "BRONZE KEY", s: "STAFF", K: "SEAL KEY" }[p.item] : p.why)).join(" > "));
const N = ["lamp", "bronze key", "staff", "seal key"], WANT = { 1: "bronze key", 2: "lamp", 4: "lamp, bronze key", 8: "lamp, bronze key, staff" };
N.forEach((n, j) => { const b = 1 << j, Q = run(b), got = [...Q.st.values()].reduce((a, s) => a | s.i, 0), list = N.filter((_, i) => got & (1 << i)).join(", "); if (Q.win || list !== WANT[b]) bad = true; console.log(`without the ${n}: finish ${!!Q.win}, still reachable: ${list}`); });
// stuck for good = no way to the end even after "Restart this room" (its blocks go back and you stand at the way you came in)
const ok = new Set(A.wins), q = [...A.wins]; for (let h = 0; h < q.length; h++) for (const p of A.rev.get(q[h]) || []) if (!ok.has(p)) { ok.add(p); q.push(p); }
const sig = (s) => [at(s.x, s.y).id, s.s, s.i, s.l, s.g].join("|"), good = new Set([...ok].map((k) => sig(A.st.get(k)))); let reset = 0, stuck = 0; for (const [k, s] of A.st) if (!ok.has(k)) { reset++; if (!good.has(sig(s))) stuck++; }
console.log("need 'Restart this room':", reset, "| stuck for good:", stuck); process.exit(bad || stuck ? 1 : 0);
