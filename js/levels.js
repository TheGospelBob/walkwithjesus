// The story levels, in the order of Jesus's ministry.
// Scripture lines use { ref } and come from Bible.verse() in the chosen translation.
// Lines with { text } are invented for the game (townsfolk, small talk); Bobby may correct them.
// The player is their own young follower. Jesus walks ahead (beat.at is where he waits)
// and speaks only Scripture. Beats with npc "Jesus" start when the player reaches him.
const StoryLevels = (() => {
  const L1 = {
    n: 1, journey: [3.15, 4], title: "Fishers of Men", place: "SEA OF GALILEE", sub: "The shore near Capernaum", scene: "galilee",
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
          s.celebrate(["Simon", "Andrew"], 3);
          s.say([
            { who: "Simon", text: "Andrew! Look at it! I've never seen so many fish!" },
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
    n: 2, journey: [4, 4.35], title: "Authority in Capernaum", place: "CAPERNAUM", sub: "A Sabbath by the lake", scene: "capernaum",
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

  return [null, Story.make(L1), Story.make(L2)];
})();
