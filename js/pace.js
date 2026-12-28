// Eases the picture when a device can't keep up, and only then. Every chapter with its own page uses it.
// A phone in Low Power Mode shows 30 pictures a second whatever the game does, so making the picture softer would only blur
// it for nothing. So this steps down one level at a time, and if the lowest level is no faster than the first, it puts the
// first one back and looks again much later.
//   const pace = Pace(4, (level) => { ... });   // 4 levels, 0 is the sharpest
//   pace.feed(ms);                              // once a frame, while the game is being played
function Pace(levels, apply, o) {
  const { slow = 21.5, secs = 1.5, gain = .85 } = o || {}; let level = 0, sum = 0, n = 0, first = 0, rest = 0, nap = 60, skip = 0;
  const to = (l) => { level = l; sum = n = 0; skip = 8; apply(l); };   // the first frames after a change are not counted
  return {
    get level() { return level; },
    feed(ms) {
      if (!(ms > 0) || ms > 250) return; if (rest > 0) { rest -= ms / 1000; return; } if (skip > 0) { skip--; return; }
      sum += ms; if (++n < 20 || sum < secs * 1000) return; const avg = sum / n; sum = n = 0; if (avg <= slow) return;
      if (level === 0) first = avg; if (level < levels - 1) return to(level + 1);
      if (level > 0 && first && avg > first * gain) { rest = nap; nap = Math.min(600, nap * 3); to(0); }
    },
  };
}
