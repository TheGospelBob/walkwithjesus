// Cloud saves, played through with pretend devices against a practice Firestore (the Firebase emulator with tools/firestore.rules).
//   npx firebase emulators:start --only firestore --project walk-with-jesus2027   (port 8085), then   node tools/test_cloud.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const HOST = process.argv[2] || "http://127.0.0.1:8085", src = ["journals", "cloud"].map((n) => fs.readFileSync(path.join(root, "js", n + ".js"), "utf8"));
function device() {
  class Storage { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i]; } }
  const ls = new Storage();
  const D = { online: true, calls: 0 }, noop = () => {}, on = {}, win = { WWJ_CLOUD_HOST: HOST, localStorage: ls, crypto, TextEncoder, AbortController, addEventListener: noop };
  win.fetch = (...a) => { D.calls++; return D.online ? fetch(a[0], { ...a[1], referrerPolicy: undefined, cache: undefined, credentials: undefined, keepalive: false }) : Promise.reject(new Error("no internet")); };
  const c = vm.createContext({ window: win, localStorage: ls, Storage, crypto, TextEncoder, AbortController, fetch: win.fetch, console, setTimeout: (f, t) => { const h = setTimeout(f, t); h.unref && h.unref(); return h; }, clearTimeout, setInterval: noop, CustomEvent: class { constructor(t) { this.type = t; } }, document: { hidden: false, addEventListener: noop, dispatchEvent: noop, createElement: () => ({}) } });
  vm.runInContext(src[0] + "\n" + src[1] + "\nthis.J = Journals; this.C = Cloud;", c); const make = c.J.create; c.J.create = (...x) => { const t = Date.now(); while (Date.now() < t + 2); make(...x); };   // people don't start two journals in one millisecond
  c.C.setQuiet(() => D.front !== false);
  return Object.assign(D, { J: c.J, C: c.C, ls, play: (f) => { const s = JSON.parse(ls.getItem("wwj.save") || "{}"); s.village = s.village || {}; f(s.village); ls.setItem("wwj.save", JSON.stringify(s)); }, slot: (n) => JSON.parse(ls.getItem("wwj.journal." + n)), list: () => c.J.list().map((j) => j.empty ? "-" : (j.name || "?") + ":" + j.coins).join(" ") });
}
let bad = 0, n = 0; const is = (what, got, want) => { n++; const a = JSON.stringify(got), b = JSON.stringify(want); if (a !== b) { bad++; console.log("FAIL", what, "\n   got ", a, "\n   want", b); } else console.log("ok  ", what); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const all = {
  async first() {
    const A = device(), B = device(); A.J.create(1, "Hannah"); A.play((v) => { v.coins = 14; v.day = { v: 1, pos: { x: 1 } }; }); A.ls.setItem("wwj.joseph", '{"part":"dream","best":["yoke"],"calm":true}'); A.ls.setItem("wwj.flight.bank", '{"bank":120}'); A.ls.setItem("wwj.flight.done", "1"); A.ls.setItem("wwj.flight.music", "0"); A.ls.setItem("wwj.fisher", '{"part":1,"best":61,"set":{"x":1}}');
    const code = await A.C.start(); is("a code has four words and four numbers", /^([a-z]+-){4}\d{4}$/.test(code), true); is("typed loosely, it still reads", A.C.clean(" " + code.replace(/-/g, " ").toUpperCase()), code);
    const seen = await B.C.look(code); is("found on a new device", [seen.journals.length, seen.journals[0].coins, seen.chapters], [1, 14, 3]); is("no name leaves the device", JSON.stringify(seen).includes("Hannah"), false);
    await B.C.link(code); is("journal arrives, without its name", B.list(), "?:14 - -"); is("Joseph's progress arrives", JSON.parse(B.ls.getItem("wwj.joseph")).part, "dream"); is("his motion setting does not", "calm" in JSON.parse(B.ls.getItem("wwj.joseph")), false);
    is("cart coins arrive", B.ls.getItem("wwj.flight.bank"), '{"bank":120}'); is("plain values arrive as they were", B.ls.getItem("wwj.flight.done"), "1"); is("sound settings do not", B.ls.getItem("wwj.flight.music"), null); is("fisher arrives without settings", B.ls.getItem("wwj.fisher"), '{"part":1,"best":61}');
    B.J.load(1); B.play((v) => { v.coins = 20; }); await B.C.sync(true); await A.C.sync(true); is("played on B, seen on A, name kept", A.list(), "Hannah:20 - -"); is("the live save follows", JSON.parse(A.ls.getItem("wwj.save")).village.coins, 20);
    const c0 = A.calls; await A.C.sync(true); is("nothing new costs one read, no write", A.calls - c0 <= 2, true);
    is("a wrong code finds nothing", await B.C.look("olive lamp river dove 0000") , null); is("a made-up word is refused", B.C.clean("olive lamp river dog 4827"), null);
  },
  async conflict() {
    const A = device(), B = device(); A.J.create(1, "Levi"); A.play((v) => { v.coins = 1; }); const code = await A.C.start(); await B.C.link(code); B.J.load(1);
    A.online = false; A.play((v) => { v.coins = 9; }); is("no internet: not copied", [await A.C.sync(false), A.C.state], [false, "wait"]); B.play((v) => { v.coins = 14; }); await B.C.sync(true);
    A.online = true; await A.C.sync(true); is("played on both: the player is asked", A.C.asked.map((a) => [a.cloud.coins, a.local.coins]), [[14, 9]]); is("and nothing changed yet", A.list(), "Levi:9 - -");
    is("the other goes to journal 2", await A.C.choose(A.C.asked[0].id, "cloud"), 2); is("both are kept", A.list(), "Levi:14 Levi:9 -"); is("nothing left to ask", A.C.asked.length, 0);
    await A.C.sync(true); is("still settled after another look", [A.C.asked.length, A.list()], [0, "Levi:14 Levi:9 -"]); await B.C.sync(true); is("the other device agrees", [B.C.asked.length, B.list()], [0, "?:14 ?:9 -"]);
    // and again, keeping this device's one, with the journals full
    A.J.create(3, "Asher"); A.play((v) => { v.coins = 3; }); await A.C.sync(true); await B.C.sync(true); is("a third journal travels", B.list(), "?:14 ?:9 ?:3");
    A.J.load(1); B.J.load(1); A.play((v) => { v.coins = 50; }); await A.C.sync(true); B.play((v) => { v.coins = 60; }); await B.C.sync(true); is("asked again", B.C.asked.length, 1); is("no empty journal: kept as a spare", await B.C.choose(B.C.asked[0].id, "local"), 0);
    is("B plays its own", B.list(), "?:60 ?:9 ?:3"); is("the spare is there", B.C.spares.map((s) => s.coins), [50]); await A.C.sync(true); is("A follows", [A.C.asked.length, A.list()], [0, "Levi:60 Levi:9 Asher:3"]);
    A.J.erase(2); await A.C.sync(true); is("erased on A", A.list(), "Levi:60 - Asher:3"); await B.C.sync(true); is("erased on B too", B.list(), "?:60 - ?:3"); is("the spare comes back", await A.C.bring(A.C.spares[0].id), 2); is("into the empty journal", [A.list(), A.C.spares.length], ["Levi:60 ?:50 Asher:3", 0]);
  },
  async playing() {
    const A = device(), B = device(); A.J.create(1, "Eli"); A.play((v) => { v.coins = 1; }); const code = await A.C.start(); await B.C.link(code); B.J.load(1);
    B.front = false; A.play((v) => { v.coins = 2; }); A.J.create(2, "Jonah"); A.play((v) => { v.coins = 7; }); await A.C.sync(true);
    await B.C.sync(true); is("nothing changes under a running game", B.list(), "?:1 - -"); B.play((v) => { v.coins = 5; }); await B.C.sync(false); is("nor when it saves", B.list(), "?:5 - -"); B.front = true; await B.C.sync(true); is("back at the title: asked", [B.C.asked.length, B.list()], [1, "?:5 ?:7 -"]);
    A.J.erase(2); A.J.create(2, "New"); A.play((v) => { v.coins = 0; }); await A.C.sync(true); await B.C.sync(true); is("a journal started over replaces the old one", B.list(), "?:5 ?:0 -"); await B.C.choose(B.C.asked[0].id, "cloud"); is("then settled", B.list(), "?:2 ?:0 ?:5");
  },
  async full() {
    const A = device(), B = device(); for (const [i, n] of ["a", "b", "c"].entries()) { A.J.create(i + 1, n); A.play((v) => { v.coins = i + 1; }); } for (const [i, n] of ["x", "y"].entries()) { B.J.create(i + 1, n); B.play((v) => { v.coins = 10 + i; }); await wait(3); }
    const code = await A.C.start(), r = await B.C.link(code); is("five journals into three places", [B.list(), r.note], ["?:1 ?:2 ?:3", "moved"]); is("B's own two are safe as spares", B.C.spares.map((s) => s.coins).sort(), [10, 11]);
    await A.C.sync(true); is("A sees them too", A.C.spares.length, 2); is("no room: nothing comes back", await A.C.bring(A.C.spares[0].id), 0);
  },
  async codes() {
    const A = device(), B = device(); A.J.create(1, "Martha"); A.play((v) => { v.coins = 4; }); const one = await A.C.start(); await B.C.link(one); const two = await A.C.change(); is("the new code is different", one !== two, true); is("the old one finds nothing", await B.C.look(one), null);
    await B.C.sync(true); is("a device with the old code is told", [B.C.state, B.C.on()], ["gone", false]); is("and keeps its journals", B.list(), "?:4 - -"); await B.C.link(two); is("the new code joins it again, without a double", [B.C.state, B.list()], ["ok", "?:4 - -"]);
    await A.C.turn(false); A.play((v) => { v.coins = 8; }); is("off: nothing is sent", [await A.C.sync(false), (await B.C.look(two)).journals[0].coins], [false, 4]); await A.C.turn(true); is("on again: it catches up", (await B.C.look(two)).journals[0].coins, 8);
    await A.C.erase(); is("the cloud copy is gone", await B.C.look(two), null); is("the journals here stay", [A.list(), A.C.code], ["Martha:8 - -", ""]);
    A.online = false; let e = ""; try { await A.C.start(); } catch (x) { e = x.kind; } is("no code without internet", [e, A.C.on()], ["offline", false]);
  },
  async race() {
    const A = device(), B = device(); A.J.create(1, "p"); A.play((v) => { v.coins = 1; }); const code = await A.C.start(); await B.C.link(code); A.J.create(2, "q"); A.play((v) => { v.coins = 2; }); B.J.create(3, "r"); B.play((v) => { v.coins = 3; });
    await Promise.all([A.C.sync(true), B.C.sync(true)]); await A.C.sync(true); await B.C.sync(true); is("both at once: no journal lost", [A.list(), B.list()], ["p:1 q:2 ?:3", "?:1 ?:2 r:3"]);
    A.J.erase(3); A.J.erase(2); await A.C.sync(true); A.J.create(2, "s"); A.play((v) => { v.coins = 22; }); B.J.create(2, "t"); B.play((v) => { v.coins = 33; }); await A.C.sync(true); await B.C.sync(true); await A.C.sync(true); is("same place on both: each finds room", A.list().split(" ").map((x) => +x.split(":")[1]).sort((a, b) => a - b), [1, 22, 33]);
  },
};
(async () => { for (const [k, f] of Object.entries(all)) { console.log("--", k); try { await f(); } catch (e) { bad++; console.log("FAIL", k, e.stack.split("\n").slice(0, 6).join("\n")); } } console.log(bad ? `${bad} of ${n} FAILED` : `all ${n} passed`); process.exit(bad ? 1 : 0); })();
