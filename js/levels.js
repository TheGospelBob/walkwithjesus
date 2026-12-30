// The story levels, in the order of Jesus's ministry.
// Scripture lines use { ref } and come from Bible.verse() in the chosen translation.
// Lines with { text } are invented for the game (townsfolk, small talk); Bobby may correct them.
// The player is their own young follower. Jesus walks ahead (beat.at is where he waits)
// and speaks only Scripture. Beats with npc "Jesus" start when the player reaches him.
const StoryLevels = (() => {
  // ---------- The Jordan: John the Baptist, and the baptism of Jesus (Mark 1:1-11, Matthew 3)
  // The player's own story begins here, after the nativity prologue: they've come down to the
  // Jordan with the crowds from Judaea and Jerusalem. Jesus arrives later, from Nazareth.
  const JOHN = { hair: "#2a1a10", hair2: "#20140c", beard: "#2a1a10", robe: "#9a7646", trim: "#6a4e2a", sash: "#3e2614", sashStyle: "belt", skin: "#d8b08a", brow: "#2a1a10" };
  const J = {
    journey: [0.55, 1.2], title: "The Voice in the Wilderness", place: "THE JORDAN RIVER", sub: "Where John was baptizing", scene: "jordan",
    light: { sky: "#fff4e0", ground: "#7a6a5a", hemi: 1.3, fill: "#fff0dc", sun: "#ffe2b0", sunI: 1.55, dir: [8, 12, 8] },
    length: 152, endX: 146, startX: 1, guideHidden: true,
    account: { title: "The Voice in the Wilderness", pages: ["Mark 1:1-3", "Mark 1:4-6", "Mark 1:7-8", "Matthew 3:13-15", "Mark 1:9-11"] },
    intro: [{ ref: "Mark 1:1" }, { ref: "Mark 1:3" }],
    outro: [{ ref: "Mark 1:12" }, { who: "You", text: "Into the wilderness, alone? I'll follow as far as I can." }],
    endGoal: "Follow Jesus toward the wilderness",
    nextLabel: "Into the wilderness",
    pagesHint: "Write your account of what you see here. Find the 5 pages along the way.",
    build(a) {
      // the road down to the river, with rocks to learn jumping
      a.rock(7, 9, 1.0); a.rock(10.5, 12.5, 1.9); a.page(11.5, 3.9);
      a.rock(19, 20.5, 0.9);
      // the Jordan: waist-deep, with a current that pushes you back. Stones and drifting logs.
      a.water(34, 70, 0.8, -2.3);
      a.rock(37.5, 39, 1.35); a.log(41, 3, 1.05, 3, 0.7); a.rock(46, 47.6, 1.8); a.page(46.8, 3.5);
      a.log(56, 3.2, 1.05, 3.4, 0.55); a.rock(61, 62.6, 2.1); a.page(61.8, 3.8); a.rock(65.4, 66.6, 1.25);
      // the far bank climbs toward the Judean hills
      a.rock(76, 78, 0.9); a.rock(80, 82, 1.8); a.rock(84, 85.6, 2.8); a.page(84.8, 4.6);
      a.steps(98, 4, 0.6, 0.9, "rock"); a.rock(103, 106, 2.6);
      a.rock(114, 115.5, 1.2); a.rock(117.5, 119, 2.3); a.rock(121, 123, 3.3); a.page(122, 5.2);
      a.rock(132, 134, 1.1);
    },
    people(a) {
      a.npc("villager3", 4, "Traveller from Jerusalem", ["They say a prophet is baptizing down at the Jordan.", "Jump up on those rocks. Hold jump to go higher."]);
      a.npc("villager2", 15, "Woman from Judaea", "He wears a coat of camel's hair. Some say he's Elijah come back!");
      a.npc("villager4", 23.5, "Young man", "I want to be baptized, but that current is strong.", { seeker: true });
      a.npc("villager2", 26.5, "Widow", "My legs aren't what they were. Will you help me down to the water?", { seeker: true });
      a.npc("villager1", 29.5, "Tax collector", "Would a prophet even want someone like me?", { seeker: true });
      a.npc("villager3", 31.8, "Pharisee", "We've come to see what this John is about.");
      a.npc("john", 52, "John the Baptist", null, { look: JOHN, z: -0.4 });
      a.npc("villager4", 90, "Shepherd boy", "The wilderness starts past those hills. Nobody goes out there alone.");
      a.npc("villager1", 110, "Baptized man", "I came up out of that water a new man.");
    },
    beats: [
      {
        npc: "John the Baptist", prompt: "Listen to John", gate: 50.6,
        goal: "Cross the river to John the Baptist",
        blocked: "John is preaching. Stop and listen.",
        run: (s) => { J.done = 0; J.busy = false; s.say([
          { ref: "Mark 1:4" },
          { ref: "Mark 1:5" },
          { who: "John the Baptist", ref: "Matthew 3:2" },
          { ref: "Mark 1:6" },
          { who: "John the Baptist", ref: "Mark 1:7" },
          { who: "John the Baptist", ref: "Mark 1:8" },
          { who: "John the Baptist", text: "You there, out of the water! There are people on the bank who want to come down. Help them across." },
        ], s.next); },
      },
      {
        gate: 69, goal: "Help the people on the bank down to John (0 of 3)",
        blocked: "People on the bank still want to be baptized.",
        talk: (n) => n.seeker && !n.waiting,
        prompt: (n) => `Help the ${n.name.toLowerCase()} into the river`,
        run: (s, n) => {
          if (J.busy) { s.flash("John is baptizing someone. Wait a moment."); return; }
          n.waiting = true; J.busy = true;
          s.flash(`The ${n.name.toLowerCase()} wades in after you.`);
          s.walkTo(n.name, 50.8, () => s.baptize(n.name, () => {
            J.done = (J.done || 0) + 1; J.busy = false;
            s.goal(`Help the people on the bank down to John (${J.done} of 3)`);
            const thanks = { "Young man": "The current couldn't stop me with you beside me!", "Widow": "Washed clean, at my age. Bless you, child.", "Tax collector": "He didn't turn me away. He didn't turn me away!" };
            s.say([{ who: n.name, text: thanks[n.name] }], () => {
              s.walkTo(n.name, 72 + J.done * 1.6);
              if (J.done === 3) s.say([{ ref: "Matthew 3:6" }], s.next);
            });
          }, "John the Baptist"));
        },
      },
      {
        npc: "Jesus", at: 50.2, prompt: "Watch Jesus come to John", gate: 50.6,
        goal: "Someone has come down from Nazareth",
        blocked: "Someone is coming to John. Stay and watch.",
        onStart: (s) => { s.showGuide(-2); s.flash("Someone is coming down the road from Nazareth..."); },
        run: (s) => s.say([
          { ref: "Matthew 3:13" },
          { who: "John the Baptist", ref: "Matthew 3:14" },
          { who: "Jesus", ref: "Matthew 3:15" },
        ], () => s.baptize("Jesus", () => s.say([{ ref: "Mark 1:9" }], () => s.heavens(() => s.say([
          { ref: "Mark 1:10" },
          { ref: "Mark 1:11", center: true },
          { who: "John the Baptist", text: "Did you see it? The Spirit, like a dove! He is the one I told you of." },
        ], () => { s.flash("Jesus is walking out toward the wilderness."); s.next(); }))), "John the Baptist")),
      },
    ],
  };

  // ---------- The wilderness: the temptation (Mark 1:12-13, Matthew 4:1-11)
  // Jesus goes on alone. The player crosses the wilderness and, at three places, records the
  // account of the three temptations in an "It is written" challenge. Hot gusts push you back
  // on the ridges; wild beasts roam the rocks (Mark 1:13). At the end, angels minister to him.
  const ANGEL = { skin: "#f6dcc0", hair: "#d8a850", hair2: "#c89640", beard: null, robe: "#fbf8f0", trim: "#e8b84a", sash: "#e8b84a", sashStyle: "stepped", cord: "#c89640", brow: "#c89640" };
  const WD = {
    journey: [1.25, 2.1], title: "Forty Days in the Wilderness", place: "THE JUDEAN WILDERNESS", sub: "Forty days and forty nights", scene: "wilderness",
    light: { sky: "#ffe0c0", ground: "#7a5a4a", hemi: 1.25, fill: "#ffe0c8", sun: "#ffc890", sunI: 1.7, dir: [-9, 11, 8] },
    length: 152, endX: 146, startX: 1, guideHidden: true,
    account: { title: "Forty Days in the Wilderness", pages: ["Mark 1:12-13", "Matthew 4:1-4", "Matthew 4:5-7", "Matthew 4:8-11"] },
    intro: [{ ref: "Mark 1:12" }],
    pagesHint: "Jesus has gone on alone, for forty days. Cross the wilderness and record the account of what happened to him.",
    outro: [{ ref: "Mark 1:14" }],
    endGoal: "Walk on toward Galilee",
    nextLabel: "On to Galilee",
    build(a) {
      a.rock(8, 10, 1.1); a.rock(12, 13.6, 2.0); a.page(12.8, 4.0);
      a.rock(22, 26, 1.4); a.rock(28, 30, 2.6); a.rock(31.5, 34, 1.5);
      // a high ridge where the wind is strongest
      a.steps(46, 5, 0.6, 1.0, "rock"); a.rock(51, 58, 3.0); a.page(56.5, 5.0); a.rock(59.5, 61.5, 1.8);
      a.rock(66, 67.6, 1.2); a.rock(69.4, 71, 2.4); a.rock(72.8, 75, 3.4);
      a.rock(86, 88, 1.0); a.rock(90, 92, 2.0); a.rock(94, 96, 3.0); a.rock(98, 104, 3.8); a.page(101, 5.8); a.rock(105.5, 107.5, 2.2);
      a.rock(124, 126, 1.3); a.rock(128, 130, 2.5); a.page(129, 4.4);
      // wild beasts on the rocks behind the path (harmless, just there, as in Mark 1:13)
      const scene = a.scene(), beasts = [];
      const beast = (x, y, z, col, horns) => {
        const g = new THREE.Group();
        a.block(-0.5, 0.35, -0.18, 0.4, 0.75, 0.18, "", { color: col, parent: g });
        a.block(0.35, 0.6, -0.14, 0.7, 0.95, 0.14, "", { color: col, parent: g });
        a.block(0.65, 0.68, -0.06, 0.82, 0.82, 0.06, "", { color: "#3a2a20", parent: g });
        if (horns) for (const sd of [-0.08, 0.06]) a.block(0.4, 0.95, sd, 0.46, 1.25, sd + 0.04, "", { color: "#d8c8a0", parent: g });
        else for (const sd of [-0.1, 0.06]) a.block(0.42, 0.95, sd, 0.5, 1.1, sd + 0.05, "", { color: col, parent: g });
        a.block(-0.6, 0.6, -0.04, -0.45, 0.68, 0.04, "", { color: col, parent: g });
        const legs = [[-0.4, -0.1], [-0.4, 0.06], [0.25, -0.1], [0.25, 0.06]].map(([lx, lz]) => { const l = new THREE.Group(); l.position.set(lx, 0.4, lz); a.block(0, -0.4, 0, 0.08, 0, 0.06, "", { color: col, parent: l }); g.add(l); return l; });
        g.position.set(x, y, z); scene.add(g); beasts.push({ g, legs, x, y, range: 1.6 + Math.random() * 2, ph: Math.random() * 6 });
      };
      beast(36, 0, -2.6, "#a8875a", false); beast(64, 0, -3.0, "#8a6a4a", true); beast(80, 0, -2.4, "#b09068", false); beast(112, 0, -2.8, "#7a5a40", true); beast(134, 0, -2.6, "#a8875a", false);
      WD.beasts = beasts;
    },
    people(a) {
      a.npc("villager4", 4, "Shepherd boy", ["I'd never go out there. Jackals, wild goats, and nothing to eat for miles.", "The wind on the high ridges can knock you off your feet. Keep moving when it drops."]);
      WD.angels = [a.npc("villager1", 139.6, "Angel", null, { look: ANGEL, z: -0.8 }), a.npc("villager1", 143.4, "Angel ", null, { look: ANGEL, z: -0.8 })];
      for (const n of WD.angels) n.c.group.visible = false;
    },
    update(dt, s) {
      // wild beasts pace and graze
      const t = s.time();
      for (const b of WD.beasts || []) { const k = Math.sin(t * 0.4 + b.ph); b.g.position.x = b.x + k * b.range; b.g.rotation.y = Math.cos(t * 0.4 + b.ph) > 0 ? 0 : Math.PI; b.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 6 + i * 1.6) * 0.4 * Math.abs(Math.cos(t * 0.4 + b.ph)))); }
      // hot gusts from the east push you back, hardest on the high ridges (synced to the drifting dust)
      const p = s.player(); if (!p || s.busy() || s.isLocked()) return;
      const g = 0.6 + 0.4 * Math.sin(t * 0.35) + 0.3 * Math.sin(t * 1.7);
      if (g > 1) {
        const push = (g - 1) * (p.y > 1.8 ? 5.5 : 2.2);
        p.x -= push * dt;
        if (!WD.warned && p.y > 1.8) { WD.warned = true; s.flash("A hot wind gusts across the ridge. Push through when it drops!"); }
      }
      // angels shimmer once they have come
      for (const n of WD.angels || []) if (n.c.group.visible) n.c.group.position.y = n.y + 0.3 + Math.sin(t * 1.5 + n.x) * 0.08;
    },
    beats: [
      { auto: 38, gate: 39, goal: "Cross the wilderness", run: (s) => s.minigame(Written.make(0), () => { s.flash("Recorded: stones into bread."); s.next(); }) },
      { auto: 78, gate: 79, goal: "Climb on through the wilderness", run: (s) => s.minigame(Written.make(1), () => { s.flash("Recorded: the pinnacle of the temple."); s.next(); }) },
      { auto: 116, gate: 117, goal: "Keep going. The wilderness ends ahead.", run: (s) => s.minigame(Written.make(2), () => { s.flash("Recorded: all the kingdoms of the world."); s.next(); }) },
      {
        npc: "Jesus", at: 141.5, prompt: "Go to Jesus", gate: 140.6,
        goal: "There is light ahead",
        blocked: "Go to Jesus.",
        onStart: (s) => { s.showGuide(141.5); for (const n of WD.angels) n.c.group.visible = true; s.glow(0.35, 1.5); },
        run: (s) => s.say([
          { ref: "Mark 1:13" },
          { who: "You", text: "Forty days out here... and the angels came to him. I'll write down everything." },
        ], () => { s.glow(0, 2); for (const n of WD.angels) n.c.group.visible = false; s.flash("Jesus turns back toward Galilee."); s.next(); }),
      },
    ],
  };

  // ---------- Into Galilee: "the kingdom of God is at hand" (Mark 1:14-15, Matthew 4:12-17)
  // Jesus leaves Nazareth for Capernaum by the sea and begins to preach. Along the road the
  // player helps busy Galileans so they can come and hear him: bring in the farmer's sheaves,
  // carry a lost lamb back to the shepherd girl, and carry the widow's water jar home.
  // (These errands are invented for the game; the preaching lines are Scripture.)
  const GL = {
    journey: [2.15, 3.1], title: "The Kingdom Is at Hand", place: "GALILEE", sub: "The road from Nazareth to the sea", scene: "hills",
    light: { sky: "#fff2dc", ground: "#7a6a52", hemi: 1.3, fill: "#fff0d8", sun: "#ffe8b8", sunI: 1.6, dir: [8, 12, 8] },
    length: 152, endX: 146, startX: 1,
    account: { title: "The Kingdom Is at Hand", pages: ["Matthew 4:12-13", "Matthew 4:14-16", "Mark 1:14-15", "Matthew 4:17"] },
    intro: [{ ref: "Matthew 4:12" }, { ref: "Matthew 4:13" }],
    pagesHint: "Walk with Jesus toward the sea. Find the 4 pages of your account along the road.",
    outro: [{ who: "You", text: "Capernaum and the sea are just over the hill. I wonder who else will hear him there." }],
    endGoal: "Walk on toward the Sea of Galilee",
    nextLabel: "To the Sea of Galilee",
    build(a) {
      a.rock(7, 9, 1.0); a.page(8, 2.9);
      // the farmer's field: terraces with sheaves to gather
      a.steps(24, 3, 0.7, 1.2, "rock"); a.rock(27.6, 31, 2.1); a.rock(33, 35, 3.0); a.rock(36.6, 38.6, 1.4);
      // the shepherd's hillside, with the lamb stranded on a high rock
      a.rock(52, 54, 1.2); a.rock(56, 57.6, 2.3); a.rock(59.4, 61, 3.4); a.rock(62.8, 65, 4.4); a.page(57, 4.3);
      a.rock(67, 69, 2.0);
      // the village well and the widow's house
      a.rock(84, 86, 0.8); a.house(96, 100, 2.4); a.page(98, 4.6);
      a.rock(108, 110, 1.3); a.rock(112, 113.6, 2.4);
      // the hillside where Jesus preaches, looking toward the lake
      a.rock(126, 129, 1.0); a.page(127.5, 4.0);
      a.rock(136, 137.6, 1.4);
      const items = {};
      const sheaf = (x, y) => { const g = new THREE.Group(); a.block(-0.22, 0, -0.22, 0.22, 0.7, 0.22, "", { color: "#d8b25a", parent: g }); a.block(-0.26, 0.28, -0.26, 0.26, 0.36, 0.26, "", { color: "#8a6a30", parent: g }); a.block(-0.3, 0.7, -0.3, 0.3, 0.95, 0.3, "", { color: "#e8c870", parent: g }); g.position.set(x, y, 0); a.scene().add(g); return { g, x, y }; };
      items.sheaves = [sheaf(28.6, 2.1), sheaf(34, 3.0), sheaf(37.6, 1.4)];
      const lamb = new THREE.Group(); a.block(-0.35, 0.3, -0.2, 0.35, 0.7, 0.2, "", { color: "#f4efe4", parent: lamb }); a.block(0.3, 0.5, -0.14, 0.58, 0.8, 0.14, "", { color: "#f4efe4", parent: lamb }); a.block(0.5, 0.58, -0.08, 0.62, 0.7, 0.08, "", { color: "#3a2a28", parent: lamb });
      for (const [lx, lz] of [[-0.25, -0.12], [-0.25, 0.08], [0.18, -0.12], [0.18, 0.08]]) a.block(lx, 0, lz, lx + 0.08, 0.32, lz + 0.05, "", { color: "#3a2a28", parent: lamb });
      a.scene().add(lamb); items.lamb = { g: lamb, home: [63.9, 4.4] };
      const jar = new THREE.Group(); a.block(-0.25, 0, -0.25, 0.25, 0.6, 0.25, "jar", { parent: jar }); a.block(-0.16, 0.6, -0.16, 0.16, 0.75, 0.16, "jar", { parent: jar });
      a.scene().add(jar); items.jar = { g: jar, home: [80.5, 0] };
      // the well
      a.block(79.6, 0, -1.6, 81.4, 0.8, -0.4, "rock"); a.block(79.7, 0.8, -1.5, 79.9, 2.2, -1.3, "", { color: "#5e432a" }); a.block(81.1, 0.8, -1.5, 81.3, 2.2, -1.3, "", { color: "#5e432a" }); a.block(79.6, 2.2, -1.5, 81.4, 2.35, -1.3, "", { color: "#5e432a" });
      GL.items = items;
    },
    people(a) {
      // reset the errands on every (re)start
      const it = GL.items; GL.state = { sheaves: 0, lamb: "stuck", jar: "well", joined: 0, carry: null };
      it.sheaves.forEach((sh) => (sh.g.visible = false));
      it.lamb.g.position.set(...it.lamb.home, 0); it.lamb.g.position.z = -0.2;
      it.jar.g.position.set(it.jar.home[0], 0.8, -0.6); it.jar.g.visible = true;
      a.npc("villager3", 4, "Old man of Nazareth", ["The carpenter's son is leaving Nazareth? Going to live down by the sea, they say.", "Hold jump to go higher."]);
      a.npc("villager1", 22, "Farmer", null, { errand: true });
      a.npc("villager2", 49, "Shepherd girl", null, { errand: true, look: { ...Blocky.CAST.villager2, robe: "#8a9a5a", shawl: "#6a7a3a" } });
      a.npc("villager2", 101.4, "Widow", null, { errand: true, look: { ...Blocky.CAST.villager2, robe: "#5a4a5a", shawl: "#3a2e3a", headcloth: "#d8d0c4" } });
      a.npc("villager4", 118, "Traveller", "Have you heard him? He says the kingdom is at hand!");
    },
    update(dt, s) {
      const it = GL.items, st = GL.state, p = s.player(); if (!it || !st || !p) return;
      const t = s.time();
      // sheaves: picked up when you touch them
      if (st.sheavesOn) for (const sh of it.sheaves) if (sh.g.visible) {
        sh.g.rotation.y = Math.sin(t * 2 + sh.x) * 0.2;
        if (Math.abs(p.x - sh.x) < 0.8 && Math.abs(p.y - sh.y) < 1.2) { sh.g.visible = false; st.sheaves++; s.sparkle(sh.x, sh.y + 0.4, "#ffe08a", 10); Sound.sfx("chime"); s.flash(`Sheaves gathered: ${st.sheaves} of 3`); }
      }
      // the lamb: bleats on its rock, then trots after you once you reach it
      const L = it.lamb.g;
      if (st.lamb === "stuck") { L.rotation.z = Math.sin(t * 3) * 0.05; if (Math.abs(p.x - L.position.x) < 1 && Math.abs(p.y - L.position.y) < 1.2) { st.lamb = "follow"; Sound.sfx("call"); s.flash("The lamb trots after you. Take it back to the shepherd girl."); } }
      else if (st.lamb === "follow") { const tx = p.x - 1.1 * (p.face || 1), ty = p.y; L.position.x += (tx - L.position.x) * Math.min(1, dt * 6); L.position.y += (ty - L.position.y) * Math.min(1, dt * 8); L.rotation.y = p.face > 0 ? 0 : Math.PI; }
      // the water jar: carried on your head
      const J = it.jar.g;
      if (st.jar === "carry") J.position.set(p.x, p.y + Blocky.HEAD_TOP + 0.05, 0);
      else if (st.jar === "well" && st.jarOn && Math.abs(p.x - it.jar.home[0]) < 1 && p.y < 1) { st.jar = "carry"; Sound.sfx("select"); s.flash("You lift the full jar onto your head. Carry it to the widow's house."); }
    },
    beats: [
      {
        npc: "Jesus", at: 14, prompt: "Walk with Jesus", gate: 13.5,
        goal: "Walk with Jesus out of Nazareth",
        blocked: "Jesus has stopped on the road.",
        run: (s) => s.say([{ ref: "Mark 1:14" }, { who: "You", text: "The people on this road are so busy. If I help them, maybe they'll come and hear him." }], s.next),
      },
      {
        gate: 124, goal: "Help people along the road so they can come and hear Jesus (0 of 3)",
        blocked: "Some people are still too busy to come. Help them first.",
        onStart: (s) => s.guideTo(130.5),
        talk: (n) => n.errand && !n.joined,
        prompt: (n) => `Talk to the ${n.name.toLowerCase()}`,
        run: (s, n) => {
          const st = GL.state, done = (line) => {
            n.joined = true; st.joined++;
            s.say([{ who: n.name, text: line }], () => {
              s.walkTo(n.name, 128 + st.joined * 1.4 + (st.joined === 2 ? 0.4 : 0));
              s.goal(`Help people along the road so they can come and hear Jesus (${st.joined} of 3)`);
              if (st.joined === 3) { s.flash("Everyone is on the way. Go and hear Jesus."); s.next(); }
            });
          };
          if (n.name === "Farmer") {
            if (st.sheaves >= 3) done("The harvest is in! Now, where is this teacher?");
            else if (!st.sheavesOn) { st.sheavesOn = true; GL.items.sheaves.forEach((sh) => (sh.g.visible = true)); s.say([{ who: n.name, text: "A teacher from Nazareth? I'd love to hear him, but my sheaves are scattered over the terraces. Bring in all three and I'll come." }]); }
            else s.say([{ who: n.name, text: `${3 - st.sheaves} more sheaves, up on the terraces.` }]);
          } else if (n.name === "Shepherd girl") {
            if (st.lamb === "follow" && Math.abs(GL.items.lamb.g.position.x - n.c.group.position.x) < 3) { st.lamb = "home"; GL.items.lamb.g.position.set(n.c.group.position.x + 0.8, 0, -0.2); done("You found her! Thank you. Now I can come and listen."); }
            else s.say([{ who: n.name, text: "My lamb climbed up the rocks and won't come down. It's on the highest one. I can't leave the flock to fetch it." }]);
          } else if (n.name === "Widow") {
            if (st.jar === "carry") { st.jar = "home"; GL.items.jar.g.position.set(n.c.group.position.x - 0.8, 0, -0.6); done("Water for the whole day. Bless you, child. I'll come and hear him."); }
            else { st.jarOn = true; s.say([{ who: n.name, text: "My jar is still at the well, and it's too heavy for me once it's full. Would you carry it home for me?" }]); }
          }
        },
      },
      {
        npc: "Jesus", at: 130.5, prompt: "Hear Jesus preach", gate: 129.8,
        goal: "Hear Jesus preach on the hillside",
        blocked: "Jesus is about to speak.",
        run: (s) => s.say([
          { who: "Jesus", ref: "Mark 1:15" },
          { ref: "Matthew 4:14" },
          { ref: "Matthew 4:15" },
          { ref: "Matthew 4:16", do: () => s.glow(0.3, 1.2) },
          { ref: "Matthew 4:17", do: () => s.glow(0, 2) },
        ], () => { s.celebrate(["Farmer", "Shepherd girl", "Widow"], 2.4); s.next(); }),
      },
    ],
  };

  const L1 = {
    journey: [3.15, 4], title: "Fishers of Men", place: "SEA OF GALILEE", sub: "The shore near Capernaum", scene: "galilee",
    light: { sky: "#fff0dc", ground: "#8a6a7a", hemi: 1.3, fill: "#ffe8d0", sun: "#ffd6a0", sunI: 1.6, dir: [8, 12, 8] },
    length: 152, endX: 146, startX: 1,
    // the pages of the player's account: what happens in this level, in order
    account: { title: "The Catch and the Calling", pages: ["Luke 5:1-3", "Luke 5:4-7", "Luke 5:8-11", "Mark 1:16-18", "Mark 1:19-20"] },
    intro: [{ ref: "Luke 5:1" }],
    outro: [{ who: "Simon", text: "Capernaum is just ahead, Master. My house is there. Come and stay with us." }],
    endGoal: "Walk on toward Capernaum",
    nextLabel: "On to Capernaum",
    build(a) {
      // the start: rocks to learn jumping on
      a.rock(8, 10, 1.0); a.rock(11, 13, 1.9); a.page(12, 3.9);
      // past the crowd: an upturned boat and a stack of crates
      a.upturnedBoat(32, 37);
      a.crate(40, 0); a.crate(41.3, 0); a.crate(40.65, 1.3); a.page(41.3, 4.5);
      a.jetty(46, 54, 1.8); a.rock(56, 58, 2.6); a.page(57, 4.6);
      a.basket(60); a.basket(61.3); a.netRack(63);
      a.fishingBoat(71);
      // stepping stones up to a high rock
      a.rock(78, 79.5, 0.9); a.rock(81, 82.5, 1.8); a.rock(84, 85.5, 2.7); a.rock(87, 89, 3.5); a.page(88, 5.4);
      a.jetty(92, 100, 1.6); a.crate(103, 0); a.crate(104.3, 0);
      a.fishingBoat(117);
      // the road climbs toward Capernaum
      a.steps(126, 4, 0.6, 0.9, "rock"); a.rock(131, 133, 3.2); a.page(132, 5.0);
      a.block(144, 0, -1.2, 144.2, 2.6, -1.0, "", { color: "#5e432a" });
      a.block(143.2, 1.9, -1.2, 145.6, 2.4, -1.0, "plank");
    },
    people(a) {
      a.npc("villager1", 5, "Fish seller", ["Fresh fish! Well, yesterday's fish. Nobody caught a thing last night.", "Try jumping up on those rocks. Hold jump to go higher."]);
      a.npc("villager3", 17, "Old fisherman", "Forty years on this lake, and I've never seen a crowd like the one gathering up ahead.");
      a.npc("villager2", 24.5, "Woman", "Everyone's come to hear the teacher from Nazareth.");
      a.npc("villager4", 27, "Listener", "Have you come to hear the teacher too?");
      a.npc("simon", 69.5, "Simon", null);
      a.npc("andrew", 72.3, "Andrew", null);
      a.npc("villager1", 98, "Net mender", "Zebedee and his sons are just down the shore, mending their nets.");
      a.npc("zebedee", 114.5, "Zebedee", null);
      a.npc("james", 117, "James", null);
      a.npc("john", 119.3, "John", null);
      a.npc("villager3", 137, "Traveller", "That road leads to Capernaum. You'll be there before evening.");
    },
    beats: [
      {
        npc: "Jesus", at: 30.1, prompt: "Listen to Jesus", gate: 29,
        goal: "Follow Jesus along the shore",
        blocked: "Jesus is speaking to the crowd. Stop and listen.",
        run: (s) => s.say([
          { who: "Jesus", ref: "Mark 1:15" },
          { who: "Listener", text: "Did you hear that? The kingdom of God is at hand!" },
          { who: "Woman", text: "There are so many of us. He'll have to speak from one of the boats." },
        ], s.next),
      },
      {
        // Luke 5:1-11: teaching from Simon's boat, the empty nets, "launch out into the deep", the great catch
        npc: "Jesus", at: 75.1, prompt: "Help Simon and Andrew fish", gate: 74,
        goal: "Follow Jesus to Simon and Andrew's boat",
        blocked: "Jesus has gone to Simon's boat. Go and see.",
        run: (s) => s.minigame(Fishing.make(), () => {
          s.say([
            { ref: "Luke 5:8", do: () => s.kneel("Simon") },
            { ref: "Luke 5:9" },
            { ref: "Luke 5:10" },
            { who: "Jesus", ref: "Mark 1:17" },
            { ref: "Luke 5:11", do: () => { s.kneel("Simon", false); s.join("Simon"); s.join("Andrew"); } },
          ], () => { s.flash("Simon and Andrew now follow Jesus."); s.next(); });
        }),
      },
      {
        npc: "Jesus", at: 122.1, prompt: "Watch Jesus call James and John", gate: 121,
        goal: "Follow Jesus to Zebedee's boat",
        blocked: "Jesus is calling James and John. Go and see.",
        run: (s) => s.say([
          { ref: "Mark 1:19" },
          { ref: "Mark 1:20", do: () => { s.join("James"); s.join("John"); } },
          { who: "Zebedee", text: "Go, my sons. The hired men and I will finish the nets." },
          { who: "Simon", text: `${s.me().name}, isn't it? You hauled that net with us. Come on, walk with us!` },
        ], () => { s.flash("James and John now follow Jesus. So do you."); s.next(); }),
      },
    ],
  };

  const L2 = {
    journey: [4, 4.35], title: "Authority in Capernaum", place: "CAPERNAUM", sub: "A Sabbath by the lake", scene: "capernaum",
    light: { sky: "#ffd6b8", ground: "#5a3a4a", hemi: 1.2, fill: "#ffd8c0", sun: "#ffa868", sunI: 1.7, dir: [-9, 10, 8] },
    length: 156, endX: 150, startX: 1,
    account: { title: "A Sabbath in Capernaum", pages: ["Mark 1:21-22", "Mark 1:23-26", "Mark 1:27-28", "Mark 1:29-31", "Mark 1:32-34", "Mark 1:35-39"] },
    startFollowers: ["Simon", "Andrew", "James", "John"],
    intro: [{ ref: "Mark 1:21" }, { who: "Simon", text: "The synagogue is up this street, past the rooftops." }],
    outro: [{ ref: "Mark 1:35" }, { ref: "Mark 1:36" }, { who: "Simon", ref: "Mark 1:37" }, { who: "Jesus", ref: "Mark 1:38" }, { ref: "Mark 1:39" }],
    endGoal: "Walk on out of town",
    nextLabel: "Continue",
    build(a) {
      // rooftops of black basalt
      a.house(18, 22, 1.6); a.house(23, 27, 2.6); a.house(28.5, 32, 3.4); a.page(30.3, 5.5); a.house(33.5, 37, 2.2);
      a.jar(39); a.jar(39.8); a.awning(41, 44, 2.5); a.page(42.5, 4.5);
      a.synagogue(47, 58);
      // the market street
      a.awning(63, 66, 2.5, "cloth2"); a.house(68, 72, 2.8); a.house(73.5, 77, 3.8); a.page(75.2, 5.8);
      a.jar(80); a.jar(80.8); a.awning(83, 86, 2.5); a.house(88, 91, 1.8); a.house(92, 95, 2.9); a.page(93.5, 5.0);
      // Simon's house, behind the street
      a.house(100, 108, 3.2, { z0: -3.6, z1: -1.6, decor: true });
      // the street where the sick wait at sunset
      a.awning(116, 119, 2.5); a.page(117.5, 4.5);
      a.house(126, 130, 1.8);
      a.steps(131, 3, 0.7, 0.9); a.house(134, 137, 3.1); a.page(135.5, 5.3);
    },
    people(a) {
      for (const k of ["simon", "andrew", "james", "john"]) a.npc(k, 0, k[0].toUpperCase() + k.slice(1), null);
      a.npc("villager3", 7, "Elder", "Shalom! The whole town is heading to the synagogue this morning.");
      a.npc("villager4", 13, "Boy", ["Race you over the rooftops!", "Jump from roof to roof. Hold jump for the high ones."]);
      a.npc("villager3", 50.5, "Ruler of the synagogue", null, { y: 0.6 });
      a.npc("villager1", 55.5, "Troubled man", null, { y: 0.6, sick: true });
      a.npc("villager2", 61, "Woman", "I've never heard anyone teach like that.");
      a.npc("villager2", 104, "Simon's wife's mother", null, { sick: true, lying: true, z: -1.0 });
      a.npc("villager1", 113.5, "Lame man", "Please... is the teacher coming?", { sick: true, sitting: true });
      a.npc("villager4", 121.5, "Sick fisherman", "They say he heals people.", { sick: true });
      a.npc("villager3", 128, "Old man", "My friends carried me up here to see him.", { sick: true, y: 1.98 });
      a.npc("villager2", 139.5, "Woman with a fever", "I've been ill for weeks.", { sick: true });
      a.npc("villager4", 143.5, "Blind beggar", "Who's there? Is it him?", { sick: true });
    },
    beats: [
      {
        npc: "Jesus", at: 54.4, prompt: "Listen to Jesus teach", gate: 53.4,
        goal: "Follow Jesus up the street to the synagogue",
        blocked: "Jesus is teaching in the synagogue. Go in and listen.",
        run: (s) => s.say([
          { ref: "Mark 1:22" },
          { ref: "Mark 1:23", do: () => s.pose("Troubled man", "shake", 0.12, 0.3) },
          { who: "Troubled man", ref: "Mark 1:24" },
          { who: "Jesus", ref: "Mark 1:25" },
        ], () => s.wisp("Troubled man", () => s.say([{ ref: "Mark 1:26" }], () => s.heal("Troubled man", () => s.say([
          { who: "Ruler of the synagogue", ref: "Mark 1:27" },
          { ref: "Mark 1:28" },
          { who: "Troubled man", text: "I'm free! Thank you, thank you!" },
        ], s.next))))),
      },
      {
        npc: "Jesus", at: 106.7, prompt: "Go in with Jesus", gate: 105.6,
        goal: "Follow Jesus to Simon's house",
        blocked: "Jesus has gone to Simon's house. Go in with him.",
        run: (s) => s.say([
          { ref: "Mark 1:29" },
          { ref: "Mark 1:30" },
        ], () => s.raise("Simon's wife's mother", () => s.say([
          { ref: "Mark 1:31" },
          { who: "Simon's wife's mother", text: "The fever is gone! Come in, all of you. Let me bring you bread." },
        ], s.next))),
      },
      {
        at: 112, gate: 146, goal: "Bring Jesus to the sick waiting in the street (0 of 5)",
        blocked: "People are still waiting for Jesus.",
        onStart: (s) => s.say([{ ref: "Mark 1:32" }, { ref: "Mark 1:33" }]),
        talk: (n) => n.sick && !n.waiting,
        prompt: (n) => `Bring Jesus to the ${n.name.toLowerCase()}`,
        run: (s, n) => {
          if (s.guideBusy()) { s.flash("Jesus is with someone else. Wait a moment."); return; }
          n.waiting = true;
          s.flash(`Jesus is coming to the ${n.name.toLowerCase()}.`);
          s.guideTo(n.c.group.position.x - 1.3, () => healOne(s, n));
        },
      },
    ],
  };
  function healOne(s, n) {
    s.heal(n.name, () => afterHeal(s, n));
  }
  function afterHeal(s, n) {
    const left = s.sickLeft();
    s.goal(`Bring Jesus to the sick waiting in the street (${5 - left} of 5)`);
    const thanks = {
      "Lame man": "I can walk! Look, I can walk!",
      "Sick fisherman": "The pain is gone. I can go back out on the lake!",
      "Old man": "I feel young again! Praise God!",
      "Woman with a fever": "My fever is gone. Bless you, Rabbi!",
      "Blind beggar": "I can see! I can see the sunset!",
    };
    s.say([{ who: n.name, text: thanks[n.name] || "Thank you!" }], () => {
      if (left === 0) s.say([{ ref: "Mark 1:34" }], s.next);
    });
  }

  // number the levels in story order
  const ORDER = [J, WD, GL, L1, L2];
  ORDER.forEach((d, i) => (d.n = i + 1));
  return [null, ...ORDER.map((d) => Story.make(d))];
})();
