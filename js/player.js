// The player's own character: a young follower from Galilee who writes down
// what they witness, an "orderly account" (Luke 1:1-4).
//
//   Player.get()        the saved character, or null
//   Player.save(p)      store it in wwj.save.player
//   Player.blocky(p)    options for Blocky.character()
//   Player.ability(p)   movement tweaks from the chosen trade
const Player = (() => {
  const SKIN = ["#f6dcc0", "#ecc8a2", "#d8a878", "#b07c52", "#7e5236"];
  const HAIR = ["#1e1610", "#3e2818", "#6e4a34", "#9a6a3e", "#b8b0a2"];
  const ROBE = ["#d8c8a0", "#8a5a3a", "#5e7a4e", "#4f6f9e", "#a85a4a", "#7a5a8a", "#c9a24a", "#4a4a52"];
  const SASH = ["#5a3a22", "#2f4a72", "#3e5232", "#7a3a30", "#c89a3a", "#e8e0d0", "#2a2428", "#4a8a9a"];
  const HOMES = [
    { id: "capernaum", name: "Capernaum", desc: "A fishing town on the north shore" },
    { id: "bethsaida", name: "Bethsaida", desc: "Home town of Simon, Andrew and Philip" },
    { id: "magdala", name: "Magdala", desc: "Known for salting and drying fish" },
    { id: "nazareth", name: "Nazareth", desc: "A small village in the hills" },
    { id: "cana", name: "Cana", desc: "A village north of Nazareth" },
  ];
  // Each trade gives one small ability in the platforming.
  const TRADES = [
    { id: "fisher", name: "Fisher", ability: "Strong from hauling nets: jumps higher", fx: { jump: 1.09 } },
    { id: "shepherd", name: "Shepherd", ability: "Used to chasing sheep: runs faster", fx: { run: 1.16, acc: 1.15 } },
    { id: "potter", name: "Potter", ability: "Steady and light: floats longer when you hold jump", fx: { float: 0.72 } },
    { id: "carpenter", name: "Carpenter", ability: "A long reach: picks up pages from farther away", fx: { reach: 1.8 } },
  ];
  const NAMES = ["Miriam", "Tobiah", "Hannah", "Eli", "Susanna", "Asher", "Leah", "Jonah", "Tabitha", "Reuben", "Joanna", "Micah"];
  const HAIR_STYLES = [{ id: "short", name: "Short" }, { id: "long", name: "Long" }, { id: "cloth", name: "Head cloth" }];
  const BEARDS = [{ id: "none", name: "None" }, { id: "short", name: "Short" }, { id: "full", name: "Full" }];

  function random() {
    const r = (a) => a[Math.floor(Math.random() * a.length)];
    return {
      name: r(NAMES), home: r(HOMES).id, trade: r(TRADES).id,
      skin: r(SKIN), hair: r(HAIR.slice(0, 4)), hairStyle: r(["short", "long", "cloth"]), beard: "none",
      robe: r(ROBE), sash: r(SASH), cloth: "#e8dcc8",
    };
  }
  function get() {
    try { return JSON.parse(localStorage.getItem("wwj.save") || "{}").player || null; } catch (e) { return null; }
  }
  function save(p) {
    try {
      const s = JSON.parse(localStorage.getItem("wwj.save") || "{}");
      s.player = p;
      localStorage.setItem("wwj.save", JSON.stringify(s));
    } catch (e) { /* storage may be blocked */ }
    cur = p;
  }
  let cur = null;
  const current = () => cur || get() || (cur = random());
  function darker(hex, k = 0.72) {
    const n = parseInt(hex.slice(1), 16), c = (v) => Math.round(v * k).toString(16).padStart(2, "0");
    return "#" + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
  }
  function blocky(p = current()) {
    return {
      skin: p.skin, hair: p.hair, hair2: darker(p.hair, 0.85), robe: p.robe, sash: p.sash, sashStyle: "belt",
      trim: darker(p.robe), hairStyle: p.hairStyle === "short" ? "short" : "long",
      headcloth: p.hairStyle === "cloth" ? (p.cloth || "#e8dcc8") : null, band: p.hairStyle === "cloth" ? p.sash : null,
      beard: p.beard && p.beard !== "none" ? p.hair : null, beardLen: p.beard === "short" ? "short" : "full",
      brow: p.hair, sandal: "#a87a4a",
    };
  }
  function ability(p = current()) {
    const t = TRADES.find((x) => x.id === p.trade) || TRADES[0];
    return { jump: 1, run: 1, acc: 1, float: 1, reach: 1, ...t.fx };
  }
  const trade = (p = current()) => TRADES.find((x) => x.id === p.trade) || TRADES[0];
  const home = (p = current()) => HOMES.find((x) => x.id === p.home) || HOMES[0];
  return { SKIN, HAIR, ROBE, SASH, HOMES, TRADES, NAMES, HAIR_STYLES, BEARDS, random, get, save, current, blocky, ability, trade, home };
})();
