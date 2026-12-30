// The Flight to Egypt: three small goals at a time, the stars they earn, and what the gathered lamps can get for the cart.
// Everything is earned by playing and kept in this browser.
const FlightGoals = (() => {
  const KEY = "wwj.flight.cart", num = (n) => n.toLocaleString("en-US");
  // sum: adds up over many runs; the rest must be done within one
  const GOALS = {
    lamps: { say: (n) => `Collect ${num(n)} lamps in one run`, n: [80, 150, 220, 300, 380, 450] },
    jars: { say: (n) => `Smash ${n} jars`, n: [3, 5, 10, 20, 30], sum: true },
    clean: { say: (n) => `Go ${num(n)}m without a crash`, n: [300, 600, 900, 1200, 1600, 2000] },
    close: { say: (n) => `Make ${n} close calls`, n: [2, 5, 10, 20, 30], sum: true },
    food: { say: (n) => `Gather provisions ${n} times`, n: [2, 5, 8, 12], sum: true },
    light: { say: (n) => `Build your light to x${n}`, n: [3, 4, 5], end: true },
    bridge: { say: () => "Cross the rope bridge without a crash", n: [1], end: true },
    far: { say: (n) => `Reach ${num(n)}m`, n: [1000, 1700, 2400, 3200, 4000] },
    storm: { say: () => "Come through the sandstorm without a crash", n: [1], end: true },
  };
  const ORDER = Object.keys(GOALS);
  const ITEMS = [
    { id: "shield", name: "Stronger shield", steps: [["Takes two crashes", 250], ["Takes three crashes", 700]] },
    { id: "light", name: "Guiding Light", steps: [["Lasts 11 seconds", 200], ["Lasts 14 seconds", 550]] },
    { id: "blue", name: "Blue blanket", steps: [["Woven, for the back of the cart", 150]], wear: "blanket" },
    { id: "red", name: "Red blanket", steps: [["Woven, for the back of the cart", 350]], stars: 4, wear: "blanket" },
    { id: "star", name: "Star lantern", steps: [["Hangs in place of the old one", 600]], stars: 8, wear: "lamp" },
  ];
  let D = { bank: 0, stars: 0, at: {}, now: [], own: {}, wear: {} }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.now)) D = { ...D, ...s }; } catch (_) { /* storage off, or nothing kept yet */ }
  D.now = D.now.filter((g) => GOALS[g.id]);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (_) { /* storage off */ } };
  const need = (id) => { const g = GOALS[id], t = D.at[id] || 0; if (t < g.n.length) return g.n[t]; const top = g.n[g.n.length - 1]; return Math.round(top * (1 + .4 * (t - g.n.length + 1)) / (g.sum ? 1 : 20)) * (g.sum ? 1 : 20); };
  const open = (id) => !(GOALS[id].end && (D.at[id] || 0) >= GOALS[id].n.length);
  // finished goals make way for new ones when the next run begins
  function fresh() {
    D.now = D.now.filter((g) => !g.done); let i = D.turn || 0, guard = 0; while (D.now.length < 3 && guard++ < 30) { const id = ORDER[i++ % ORDER.length]; if (open(id) && !D.now.some((g) => g.id === id)) D.now.push({ id, n: need(id), v: 0, done: false }); } D.turn = i % ORDER.length; for (const g of D.now) if (!GOALS[g.id].sum) g.v = 0; save();
  }
  // v: the best so far in this run, or how many more to add. Gives back the goal when it has just been met
  function tell(id, v) { const g = D.now.find((q) => q.id === id && !q.done); if (!g) return null; g.v = GOALS[id].sum ? g.v + v : Math.max(g.v, v); if (g.v < g.n) return null; g.v = g.n; g.done = true; D.at[id] = (D.at[id] || 0) + 1; D.stars++; save(); return GOALS[id].say(g.n); }
  const list = () => D.now.map((g) => ({ text: GOALS[g.id].say(g.n), v: Math.floor(g.v), n: g.n, done: g.done })), level = (id) => D.own[id] || 0;
  function offer(it) { const l = level(it.id), full = l >= it.steps.length, s = it.steps[Math.min(l, it.steps.length - 1)]; return { full, text: s[0], cost: s[1], locked: !full && (it.stars || 0) > D.stars, can: !full && D.bank >= s[1] && (it.stars || 0) <= D.stars, worn: !!it.wear && D.wear[it.wear] === it.id }; }
  function press(id) { const it = ITEMS.find((q) => q.id === id), o = offer(it); if (o.full) { if (!it.wear) return false; D.wear[it.wear] = o.worn ? null : id; save(); return true; } if (!o.can) return false; D.bank -= o.cost; D.own[id] = level(id) + 1; if (it.wear) D.wear[it.wear] = id; save(); return true; }
  if (D.now.length < 3) fresh();
  return { ITEMS, fresh, tell, list, level, offer, press, save, add(n) { D.bank += n; save(); }, get bank() { return D.bank; }, get stars() { return D.stars; }, get wear() { return D.wear; } };
})();
