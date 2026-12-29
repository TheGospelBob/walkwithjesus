// Cloud Steps, the rules: how Joseph hops, how each cloud behaves and what way lies ahead. Nothing here draws or makes a
// sound; step() returns what happened and steps.js shows it. The whole game sits in one plain object, so a test can copy
// it and look ahead.
//   story:   a set order of ideas, five verse stars, a low road and two high roads, then a climb up to the name JESUS
//   endless: the ideas come in any order, faster and faster, until two falls (seven perfect landings in a row earn another lift)
const CloudWay = (() => {
  const GRAV = 15, JUMP = 5.3, FLOAT = 4, RISE = .3, GLIDE = 1.35, WINGS = .95, SPRING = 8.2, HI = 1.6, WALK = 2.9, STARS = 5, MELT = 1.15, MIDDLE = 7;
  const left = (c) => c.x - c.w / 2, right = (c) => c.x + c.w / 2, mix = (a, b, k) => a + (b - a) * k, clamp = (a, b, x) => Math.max(a, Math.min(b, x)), ease = (k) => { k = clamp(0, 1, k); return k * k * (3 - 2 * k); };
  const rnd = (w) => (w.seed = (w.seed * 16807) % 2147483647) / 2147483647, between = (w, a, b) => a + (b - a) * rnd(w);
  const pace = (w, x) => w.endless ? WALK + 2.2 * (1 - Math.exp(-Math.max(0, x) / 480)) : WALK + Math.min(.3, Math.max(0, x) * .002);
  const say = (w, type, o) => { w.out.push(Object.assign({ type }, o)); };

  // ---- laying the way. Gaps grow with his speed, so the same thumb works all the way
  const fast = (w) => pace(w, w.X) / WALK;
  function put(w, c) { c = Object.assign({ id: w.ids++, y: c.base, x0: c.x, dip: 0, vd: 0, sink: 0, type: "", hi: false, sway: 0, amp: 0, ph: between(w, 0, 6), up: 1, glow: 0, used: false, gone: 0 }, c); w.clouds.push(c); return c; }
  function low(w, gap, wide, dy, type, o) { const s = fast(w), x0 = w.X + gap * s, W = wide * Math.pow(s, .7) * (w.endless ? 1 - .26 * (1 - Math.exp(-w.X / 450)) : 1); w.Y += dy || 0; const c = put(w, Object.assign({ x: x0 + W / 2, w: W, base: w.Y, type: type || "" }, o)); w.X = right(c); w.end = c; return c; }
  function high(w, x0, wide, base) { return put(w, { x: x0 + wide / 2, w: wide, base, hi: true }); }
  // small stars along the hop from a to b; h is how high the hop goes
  function arc(w, a, b, h, n) { const x0 = right(a) - .3, x1 = left(b) + .5; for (let i = 0; i < n; i++) { const k = (i + .5) / n; w.beads.push({ x: mix(x0, x1, k), y: mix(a.base, b.base, k) + .95 + h * 4 * k * (1 - k), got: 0 }); } }
  function row(w, c, n) { for (let i = 0; i < n; i++) w.beads.push({ x: mix(left(c) + .7, right(c) - .6, n > 1 ? i / (n - 1) : .5), y: c.base + .8, got: 0 }); }
  // a place where a verse star may wait
  function slot(w, a, b, up) { w.slots.push({ x: (right(a) + left(b)) / 2, y: Math.max(a.base, b.base) + up, k: w.k }); }
  const tip = (w, x, id) => { if (!w.endless) w.tips.push({ x, id }); };
  // under a high road the low one goes on, and its last cloud reaches past the end of the high one
  function under(w, to, stars) { while (w.X < to - 1.2) { const a = w.end, b = low(w, between(w, 1, 1.35), between(w, 3, 3.4), 0); if (stars) row(w, b, 2); } const c = w.end, r = Math.max(right(c), to + 4), l = left(c); c.w = Math.min(6.4, r - l); c.x = c.x0 = l + c.w / 2; w.X = right(c); }

  const IDEAS = {
    hop(w) { const n = w.k ? 3 : 4; for (let i = 0; i < n; i++) { const a = w.end, b = low(w, between(w, 1, w.k ? 1.85 : 1.35), between(w, 3, 3.4), between(w, -.3, .35), "", { sway: i === 1 && !w.calm && w.k ? .22 : 0 }); if (i === n - 2) slot(w, a, b, 1.9); else arc(w, a, b, .8, 3); } },
    leap(w) { tip(w, w.X - 3.4, "leap"); for (let i = 0; i < 2; i++) { const a = w.end, b = low(w, between(w, 2.3, 2.6), 3.6, between(w, -.2, .2)); if (i) slot(w, a, b, 2.5); else arc(w, a, b, 1.6, 5); } },
    glide(w) { tip(w, w.X - 3.4, "glide"); const a = w.end, b = low(w, between(w, 3.7, 4), 4.2, -.35); arc(w, a, b, 1.5, 7); const c = low(w, 1.2, 3.2, .1); slot(w, b, c, 1.9); },
    // a bouncy cloud throws him onto the high road
    spring(w) { const s = fast(w), a = w.end, b = low(w, 1.2, 2.7, .1, "spring"); arc(w, a, b, .8, 3); tip(w, left(b) - 3, "spring"); const y = w.Y + HI; let h = high(w, right(b) + .1 * s, 4.2 * s, y); w.carves.push({ x: h.x + .9, y: y + .5 }); for (let i = 0; i < 2; i++) { const p = h; h = high(w, right(h) + between(w, 1.4, 1.8) * s, 2.8 * s, y + between(w, -.1, .15)); arc(w, p, h, 1.1, 3); row(w, h, 2); } under(w, right(h), true); },
    // the high road again, and this time a long hop leads up to it
    roads(w) { const s = fast(w), a = low(w, 1.1, 4.4, 0); tip(w, left(a) - 2, "roads"); const y = w.Y + HI; let h = high(w, right(a) - .7 * s, 4.2 * s, y); row(w, h, 3); for (let i = 0; i < 3; i++) { const p = h; h = high(w, right(h) + between(w, 1.5, 2) * s, 2.7 * s, y + between(w, -.1, .15)); if (i === 0) w.carves.push({ x: (right(p) + left(h)) / 2, y: y + 1 }); else arc(w, p, h, 1.1, 4); row(w, h, 2); } under(w, right(h), true); },
    drift(w) { tip(w, w.X - 3, "drift"); for (let i = 0; i < 3; i++) { const a = w.end, b = low(w, i ? 1.75 : 1.6, 3.2, between(w, -.15, .2), "drift", { amp: w.calm ? .35 : .6 }); if (i === 1) slot(w, a, b, 2.1); else arc(w, a, b, 1.1, 3); } const a = w.end, b = low(w, 1.5, 3.4, 0); arc(w, a, b, 1, 3); },
    melt(w) { tip(w, w.X - 3, "melt"); for (let i = 0; i < 4; i++) { const a = w.end, b = low(w, between(w, 1.2, 1.5), 3.2, between(w, -.1, .25), "melt"); if (i === 2) slot(w, a, b, 1.9); else arc(w, a, b, .9, 3); } low(w, 1.2, 3.4, -.1); },
    // a stream of wind over a gap no hop could cross
    wind(w) { const s = fast(w), a = w.end; tip(w, w.X - 4, "wind"); const y0 = a.base, b = low(w, 8.4 / Math.sqrt(s), 6, between(w, -.1, .4)), W = { x0: right(a) - .5, x1: left(b) + .3, y0: y0 + .5, y1: b.base + .8, h: .8 }; w.winds.push(W); for (let i = 1; i < 9; i++) { const x = mix(W.x0, W.x1, i / 9); w.beads.push({ x, y: air(W, x) + .85 + (i > 2 && i < 7 ? .95 : 0), got: 0 }); } const c = low(w, 1.3, 3.2, 0); slot(w, b, c, 1.9); },
    chain(w) { const n = 3; for (let i = 0; i < n; i++) { const a = w.end, b = low(w, i ? .65 : 1.2, 2.65, i ? .2 : 0, "spring"); if (i) { const m = (a.x + b.x) / 2; for (const d of [-.5, 0, .5]) w.beads.push({ x: m + d, y: a.base + 3.05 - Math.abs(d) * .5, got: 0 }); } } const a = w.end, b = low(w, .8, 4.2, 0); slot(w, a, b, 2.4); },
    // endless only: small clouds that ask for a sure foot, and a glide onto a cloud that will not hold still
    small(w) { for (let i = 0; i < 4; i++) { const a = w.end, b = low(w, between(w, 1.1, 1.6), 2.1, between(w, -.3, .3)); arc(w, a, b, .9, 3); } },
    far(w) { const a = w.end, b = low(w, 3.3, 3.8, -.3, "drift", { amp: .5 }); arc(w, a, b, 1.5, 6); const c = low(w, 1.6, 2.8, 0, "melt"); arc(w, b, c, 1, 3); low(w, 1.3, 3.2, 0); },
  };
  const STORY = ["hop", "leap", "spring", "drift", "glide", "roads", "melt", "wind", "chain"], WHEN = [0, 1, 4, 7];   // which idea each verse star waits for
  // from when on an idea may come in the endless run, in meters
  const FROM = { hop: 0, leap: 0, spring: 25, glide: 40, roads: 60, drift: 70, melt: 100, wind: 80, chain: 130, small: 220, far: 280 };
  function lay(w) {
    if (w.goal) return false;
    if (w.endless) { const pool = Object.keys(FROM).filter((k) => FROM[k] <= w.X && !w.past.includes(k)); const k = w.k ? pool[Math.floor(rnd(w) * pool.length)] || "hop" : "hop"; w.past.push(k); if (w.past.length > 2) w.past.shift(); IDEAS[k](w); }
    else if (w.k < STORY.length) IDEAS[STORY[w.k]](w); else if (w.n < STARS - 1) IDEAS[w.k % 2 ? "leap" : "hop"](w); else climb(w);
    w.k++; return true;
  }
  // the last clouds rise under his feet, one step higher each, to the wide one where the angel waits
  function climb(w) { w.climb = true; tip(w, w.X - 1, ""); for (let i = 0; i < 6; i++) { const b = low(w, .95, 3, .6, "rise", { up: w.calm ? 1 : 0, step: i }); if (i) arc(w, w.clouds[w.clouds.length - 2], b, .7, 2); } const a = w.end, c = low(w, 1.05, 15, .5, "goal"); w.goal = c; w.slots = []; w.star = { x: (right(a) + left(c)) / 2, y: c.base + 1.6 }; }

  // ---- the height of a wind stream at x
  const air = (s, x) => { const k = clamp(0, 1, (x - s.x0) / (s.x1 - s.x0)); return mix(s.y0, s.y1, k) + s.h * Math.sin(Math.PI * k); };

  function create(o) {
    const w = { endless: !!o.endless, calm: !!o.calm, seed: o.seed || 1 + Math.floor(Math.random() * 2e9), out: [], t: 0, x: -.3, y: 0, vx: 0, vy: 0, on: null, from: null, last: null, state: "wait", hop: false, up: 0, wings: 0, coy: 0, buf: 9, press: 9, glide: false, ride: null, n: 0, falls: 0, lifts: o.endless ? 1 : 0, run: 0, tune: 0, saved: 0, little: 0, mark: 0, star: null, lift: null, goal: null, climb: false, halt: null,
      ids: 0, k: 0, X: 0, Y: 0, end: null, past: [], clouds: [], beads: [], winds: [], slots: [], carves: [], tips: [] };
    const c = put(w, { x: 1.6, w: 6.4, base: 0, type: "start" }); w.end = c; w.X = right(c); w.on = w.last = w.from = c; w.vx = 0; while (w.X < 16) lay(w); star(w); return w;
  }
  function star(w) { if (w.endless || w.n >= STARS || w.climb) return; const s = w.slots.find((q) => q.x > w.x + 2.2 && q.k >= WHEN[w.n]); w.star = s ? { x: s.x, y: s.y } : null; if (s) w.slots = w.slots.filter((q) => q.x > s.x); }
  function go(w) { if (w.state === "wait") w.state = "run"; }

  // how near the middle counts as perfect, and how far past an edge his feet still hold
  const half = (w, c) => w.endless ? Math.max(.36, c.w * .13) : Math.max(.45, c.w * .16), LEDGE = (w) => w.endless ? .26 : .34;
  function land(w, c) {
    const hard = -w.vy, fresh = !c.used && c.type !== "start" && c.type !== "goal", off = Math.abs(w.x - c.x), good = fresh && off < half(w, c); w.y = top(c); w.on = w.last = c; w.vy = 0; w.ride = null; w.glide = false; c.vd += Math.min(2.6, hard * .4);
    if (fresh) { c.used = true; if (good) { w.run++; w.tune = Math.max(w.tune, w.run); c.glow = 1; if (w.endless && w.run % MIDDLE === 0 && w.lifts < 2) { w.lifts++; w.saved++; say(w, "saved"); } } else w.run = 0; }
    say(w, "land", { c, good, hard, run: w.run }); if (c.type === "melt" && !c.gone) c.gone = 1e-4;
    if (w.buf > .16 && w.hold && w.press < .28) w.buf = 0;   // pressed a little early, and still pressing
    if (c.type === "spring") { c.vd += 5; w.vy = SPRING; w.from = c; w.on = null; w.hop = true; w.up = 9; w.wings = WINGS; w.buf = 9; say(w, "spring", { c }); }
  }
  const top = (c) => c.y;

  function step(w, dt, I) {
    w.out = []; w.t += dt; w.buf += dt; w.press += dt; w.hold = !!I.hold; if (I.hit) { w.buf = 0; w.press = 0; if (w.state === "wait") { w.state = "run"; w.buf = 9; } }
    const t = w.t;
    for (const c of w.clouds) {
      const px = c.x; c.vd += (-60 * c.dip - 9 * c.vd) * dt; c.dip += c.vd * dt; c.glow = Math.max(0, c.glow - dt * .9); if (c.amp) c.x = c.x0 + c.amp * Math.sin(t * 1.1 + c.ph); if (w.on === c) w.x += c.x - px;
      if (c.up < 1 && left(c) - w.x < 5.6 && w.state !== "wait") c.up = Math.min(1, c.up + dt * 1.15);
      if (c.gone) { c.gone += dt; if (c.gone > MELT && c.gone - dt <= MELT) say(w, "melted", { c }); } else if (c.used && w.on !== c && c !== w.goal && right(c) < w.x) c.sink += Math.min(1.6, .5 + c.sink) * dt;
      c.y = c.base - clamp(-.2, .3, c.dip) - c.sink + (c.sway ? c.sway * Math.sin(t * 1.25 + c.ph) : 0) - (1 - ease(c.up)) * 3.4 - (c.gone > MELT ? (c.gone - MELT) * 1.6 : 0);
    }
    const speed = pace(w, w.x), stop = w.goal && w.n === STARS && w.on === w.goal, solid = (c) => c.gone <= MELT;
    if (w.state === "run") {
      if (stop && w.halt === null) w.halt = w.x + 1.5; const want = stop ? clamp(0, speed, (w.halt - w.x) * 2.2) : w.ride ? speed + 2.3 : speed * (w.glide ? 1.1 : 1); w.vx += (want - w.vx) * Math.min(1, dt * (w.on ? 7 : w.ride ? 4 : 2.6));
      if (w.on) { w.coy = 0; w.y = top(w.on); if (w.x > right(w.on) + LEDGE(w) || !solid(w.on)) { w.from = w.on; w.on = null; w.vy = 0; w.hop = false; w.wings = WINGS; w.up = 9; } } else w.coy += dt;
      if (w.buf < .16 && !stop && (w.on || (!w.hop && w.coy < .13))) { if (w.on) { w.from = w.on; w.on.vd += 1.1; } w.buf = 9; w.on = null; w.hop = true; w.vy = JUMP; w.up = 0; w.wings = WINGS; w.coy = 9; say(w, "hop"); }
      const px = w.x; w.x += w.vx * dt;
      if (!w.on) {
        const py = w.y, was = w.ride; w.ride = w.winds.find((s) => w.x > s.x0 && w.x < s.x1 && w.y > air(s, w.x) - 2.6 && w.y < air(s, w.x) + 2.6) || null; if (w.ride && !was) say(w, "ride"); w.glide = false;
        if (w.ride) { const aim = air(w.ride, w.x) + (I.hold ? .95 : 0); w.vy += (clamp(-3.5, 4.5, (aim - w.y) * 4.5) - w.vy) * Math.min(1, dt * 7); w.wings = WINGS; w.up = 9; }
        else {
          const rising = w.up < RISE && I.hold && w.vy > 0; if (rising) w.up += dt; else w.up = 9; w.vy -= (rising ? FLOAT : GRAV) * dt;
          if (I.hold && w.press > .1 && w.vy < -GLIDE && w.wings > 0) { w.wings -= dt; w.glide = true; w.vy += (-GLIDE - w.vy) * Math.min(1, dt * 14); }
        }
        w.y += w.vy * dt; let hit = null;
        if (w.vy <= 0) for (const c of w.clouds) { const h = top(c); if (solid(c) && c.up > .5 && w.x > left(c) - LEDGE(w) && w.x < right(c) + LEDGE(w) && py >= h - .2 && w.y <= h && (!hit || h > top(hit))) hit = c; }
        if (hit) land(w, hit);
        else for (const c of w.clouds) if (!c.hi && solid(c) && c.up > .5 && w.y < top(c) - .2 && w.x > left(c) - .5 && px <= left(c) - .45) { w.x = Math.min(px, left(c) - .5); w.vx = 0; }   // he never goes through a cloud
        if (!w.on && w.state === "run") { let floor = 1e9; for (const c of w.clouds) if (!c.hi && Math.abs(c.x - w.x) < c.w / 2 + 4) floor = Math.min(floor, c.base); if (floor > 1e8) floor = w.last.base; if (w.y < floor - 2.3) fall(w); }
      }
    } else if (w.state === "lift") {
      const u = w.lift, c = u.c, k = (u.t += dt) / 1.2, tx = left(c) + .6; w.x = mix(u.x, tx, ease((k - .4) / .6)); w.y = mix(u.y, top(c) + .22, ease(k / .6)) - .22 * ease((k - .8) / .2); if (k >= 1) { w.state = "run"; w.on = w.last = c; c.used = true; w.vy = 0; w.vx = speed * .5; w.buf = 9; w.y = top(c); say(w, "land", { c, good: false, hard: 1, run: 0, lifted: true }); }
    } else if (w.state === "over") { w.vy = Math.max(-2.2, w.vy - 6 * dt); w.y += w.vy * dt; w.over += dt; }
    while (w.X < w.x + 17 && lay(w)) { /* a little more of the way */ }
    if (w.star) { const s = w.star, dx = w.x - s.x, dy = w.y + 1 - s.y; if ((Math.abs(dx) < .6 && Math.abs(dy) < 1.25) || (w.climb && dx > 0 && w.state === "run" && dy > -1.7)) { w.n++; w.star = null; say(w, "star", { x: s.x, y: s.y, n: w.n }); star(w); } else if (dx > 1) { if (w.climb) w.star = { x: Math.max(s.x, w.x) + 3, y: w.goal.base + 1.7 }; else star(w); } } else star(w);
    for (const b of w.beads) { if (b.got) b.got += dt; else if (Math.abs(w.x - b.x) < .62 && Math.abs(w.y + .85 - b.y) < .85) { b.got = 1e-4; w.little++; say(w, "bead", { x: b.x, y: b.y }); } }
    while (w.tips.length && w.x > w.tips[0].x) say(w, "tip", { id: w.tips.shift().id });
    const m = Math.floor(w.x / 100); if (w.endless && m > w.mark) { w.mark = m; say(w, "mark", { m: m * 100 }); }
    if (w.clouds.length && w.clouds[0].x < w.x - 14) { const near = (q) => q.x > w.x - 14; w.clouds = w.clouds.filter((c) => near(c) || c === w.on || c === w.last || c === w.from); w.beads = w.beads.filter(near); w.winds = w.winds.filter((s) => s.x1 > w.x - 10); w.carves = w.carves.filter(near); w.slots = w.slots.filter(near); }
    return w.out;
  }
  function fall(w) {
    w.falls++; w.run = 0; w.glide = false; if (w.endless && w.lifts < 1) { w.state = "over"; w.over = 0; w.vy = -1; say(w, "over"); return; } if (w.endless) w.lifts--;
    const c = w.clouds.filter((q) => !q.hi && left(q) > w.x - .9 && q.type !== "spring").sort((a, b) => a.x - b.x)[0] || w.last; c.gone = 0; c.sink = 0; c.up = 1; w.state = "lift"; w.lift = { t: 0, x: w.x, y: w.y, c }; say(w, "lift");
  }
  return { half, create, step, go, air, left, right, top, pace, STARS, MELT, HI, MIDDLE, STORY };
})();
if (typeof module !== "undefined") module.exports = CloudWay;
