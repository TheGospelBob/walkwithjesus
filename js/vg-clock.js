// The village clock: one time of day for everything that needs it (the light, the villagers, the market, the sign at
// the top of the screen). Bobby, 2026-12-28: Mary can sleep to pass the time, and the village follows the hour.
//
//   VGClock.now()              { phase, hour, name, sub, night }: phase is one of PHASES, hour runs smoothly from 0 to 24
//   VGClock.on(fn)             fn(phase, before, { now }) whenever the phase changes; returns a way to stop listening
//   VGClock.go(phase, opts)    move to that time of day: the light turns over opts.secs seconds, or at once with opts.now
//
// Mary's day: her chores move the clock (see dayCheck in vg-nazareth.js), or she sleeps. Once her day is over and she
// roams free, it runs by itself. It never decides the story: that hangs on the chores and st.stage.
const VGClock = (() => {
  // when each part of the day begins and ends, and how many seconds it lasts in free roam (about 14 minutes a day).
  // The Gospels count the hours from sunrise: the third hour is mid-morning, the sixth is noon, the ninth mid-afternoon.
  const DAY = {
    morning: { from: 6, to: 8.5, at: 7, secs: 140, name: "Morning", sub: "A new day in Nazareth" },
    day: { from: 8.5, to: 11.5, at: 9, secs: 140, name: "The third hour", sub: "The sun climbs over Nazareth" },
    noon: { from: 11.5, to: 14, at: 12, secs: 120, name: "The sixth hour", sub: "Midday. The sun stands high" },
    afternoon: { from: 14, to: 17.5, at: 15, secs: 150, name: "The ninth hour", sub: "Long shadows slant across the hills" },
    dusk: { from: 17.5, to: 19.5, at: 18, secs: 110, name: "Evening", sub: "The sun is setting over the hills" },
    night: { from: 19.5, to: 30, at: 22, secs: 180, name: "Night", sub: "The market is shut and the village sleeps" },
  };
  const PHASES = Object.keys(DAY), idx = (p) => PHASES.indexOf(p);
  let S = null; const fns = new Set();

  // o.api, o.phase; o.runs(): may time pass by itself just now?; o.set(phase): keep it in the chapter's own state
  function start(o) { S = { ...o, phase: DAY[o.phase] ? o.phase : "morning", t: 0 }; S.hour = DAY[S.phase].at; S.set(S.phase); }
  function stop() { S = null; }
  function phase() {
    if (S) return S.phase;
    const l = typeof VG !== "undefined" && VG.lightNow ? VG.lightNow() : "morning"; return DAY[l] ? l : "morning";          // Joseph's evening keeps its own light
  }
  function now() { const p = phase(), D = DAY[p]; return { phase: p, hour: (S ? S.hour : D.at) % 24, name: D.name, sub: D.sub, night: p === "night" }; }
  function on(fn) { fns.add(fn); return () => fns.delete(fn); }

  function light(p, o) {
    const A = S.api;
    if (A.cur && A.cur.interior) { if (o.now) A.applyLight(A.cur.lightName ? A.cur.lightName() : "interior"); return; }          // a room has its own light; outside is set on the way out
    if (o.now) A.applyLight(p); else A.fadeLight(p, o.secs || 8);
  }
  function go(p, o = {}) {
    if (!S || !DAY[p]) return false;
    const was = S.phase; S.phase = p; S.t = 0; S.set(p);
    if (o.now) S.hour = DAY[p].at;
    if (S.api.cur) light(p, o);
    if (was !== p) for (const f of [...fns]) { try { f(p, was, o); } catch (e) { console.warn("clock", e); } }
    return true;
  }
  function tick(dt) {
    if (!S) return;
    const D = DAY[S.phase], runs = S.runs();
    if (runs) { S.t += dt; if (S.t >= D.secs) { go(PHASES[(idx(S.phase) + 1) % PHASES.length], { secs: 14 }); return; } }
    // the dial glides forward to where the hour stands, never back
    const to = runs ? D.from + (D.to - D.from) * Math.min(1, S.t / D.secs) : D.at, gap = (((to - S.hour) % 24) + 24) % 24;
    if (gap > 0.001 && (!runs || gap < 12)) S.hour = (S.hour + gap * Math.min(1, dt * 0.5)) % 24;
  }
  const later = (a, b) => idx(a) > idx(b);
  return { DAY, PHASES, start, stop, now, on, go, tick, later, get running() { return !!S; } };
})();
