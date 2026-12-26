// The Flight to Egypt: the shape of the journey. Three legs of 800m, each with its own country and its own surprise.
// Endless Mode travels the same three again and again.
const FlightRoad = (() => {
  const LEG = 800, LAP = LEG * 3, STEP = 40, FORK = 400, BRIDGE = 1200, STORM = [1890, 2190];
  const legs = [
    { name: "The hills of Bethlehem", speed: [15, 6], hard: [.02, .32] },
    { name: "The narrow canyon", speed: [18.5, 5.5], hard: [.30, .30] },
    { name: "The open desert", speed: [21.5, 6], hard: [.48, .28] },
  ];
  let ends = false;      // a Story run ends in Egypt; it does not come round to Bethlehem again
  const on = (d) => d < 0 ? 0 : ends ? Math.min(d, LAP - .01) : d % LAP, leg = (d) => Math.floor(on(d) / LEG);
  // what stretch number n of the road looks like: hills, canyon or desert, a resting place, or the ravine
  const look = (n) => { if (n < 0) return "hills"; if (ends && n >= LAP / STEP) return "desert"; const m = n % (LAP / STEP); return m === LEG / STEP || m === 2 * LEG / STEP ? "rest" : m === BRIDGE / STEP ? "bridge" : ["hills", "canyon", "desert"][Math.floor(m / (LEG / STEP))]; };
  const mirrored = (n) => Math.floor(n / (LAP / STEP)) % 2 === 1;
  // the places where the ordinary rows make way, in the lap that holds d
  const places = (d) => { const o = Math.floor(Math.max(0, d) / LAP) * LAP; return [{ kind: "fork", s: o + FORK, from: o + FORK - 22, to: o + FORK + 72 }, { kind: "rest", s: o + LEG, from: o + LEG - 34, to: o + LEG + 40 }, { kind: "bridge", s: o + BRIDGE, from: o + BRIDGE - 20, to: o + BRIDGE + 56 }, { kind: "rest", s: o + 2 * LEG, from: o + 2 * LEG - 34, to: o + 2 * LEG + 40 }]; };
  const at = (d) => places(d).find((p) => d >= p.from && d < p.to) || null;
  const storm = (d) => { const x = on(d), k = Math.max(0, Math.min(1, (x - STORM[0]) / 55, (STORM[1] - x) / 55)); return k * k * (3 - 2 * k); };
  return { set ends(v) { ends = v; }, LEG, LAP, STEP, FORK, BRIDGE, STORM, legs, on, leg, look, mirrored, at, storm };
})();
