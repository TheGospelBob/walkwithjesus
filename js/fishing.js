// The great catch of fish (Luke 5:1-11), played as a small painted mini-game on its own canvas.
// Story.make's s.minigame(Fishing.make(opts), done) runs it. The flow follows the passage:
//   1. In the shallows: cast with Simon. Hardly anything (Luke 5:5, "we have toiled all the night").
//   2. Jesus: "Launch out into the deep" (5:4). Simon answers (5:5). The boat rows out.
//   3. In the deep: the net fills and begins to break (5:6).
//   4. Signal James and John. Their boat comes and both are filled until they begin to sink (5:7).
// Controls: left and right aim, act (E / Enter / pad B) or jump casts, then tap to haul.
const Fishing = (() => {
  const W = 960, H = 540, SURF = 300;
  const PAL = {
    sky: ["#f7dcae", "#f3c79a", "#e9b58f"], far: "#a88f9a", water: ["#6f9aa6", "#3f6d80", "#24485e"],
    deep: ["#557f93", "#2a5167", "#122c40"], hull: "#6a4428", hull2: "#4f311c", plank: "#83583a",
    net: "rgba(240,228,200,.75)", fish: ["#c9d3c8", "#a8b8ae", "#d9c9a0", "#b9c4c8"],
  };
  const PEOPLE = {
    jesus: { robe: "#f4efe4", sash: "#b02a22", hair: "#5a3a22", skin: "#efd6bc" },
    simon: { robe: "#8a5a3a", sash: "#5a3a22", hair: "#2a2018", skin: "#e8cdb0" },
    andrew: { robe: "#5e7a4e", sash: "#3e5232", hair: "#4a2e1a", skin: "#ecd4b8" },
    james: { robe: "#4f6f9e", sash: "#2f4a72", hair: "#3a2618", skin: "#e8cdb0" },
    john: { robe: "#9a6a9a", sash: "#6a3e6a", hair: "#3a2618", skin: "#efd6bc", young: true },
  };

  function make(opts = {}) {
    let cv, g, api, phase = "shallow", state = "intro", t = 0, tries = 0, caught = 0, aim = 640;
    let net = null, fish = [], hauled = [], tear = 0, rowK = 0, partner = null, sinkK = 0, end = 0, joy = 0, msg = "", msgT = 0;
    const me = () => { try { return api.me(); } catch (e) { return null; } };
    const key = () => (typeof Input !== "undefined" && Input.glyph ? Input.glyph("act") : "E");
    const pressed = () => Input.pressed("act") || Input.pressed("jump");
    const tell = (m) => { msg = m; msgT = t; };
    const say = (lines, cb) => api.say(lines.map((l) => ({ ...l, center: true })), cb);

    function spawn(n, deep) {
      fish = [];
      for (let i = 0; i < n; i++) fish.push({
        x: deep ? 560 + Math.random() * 360 : 500 + Math.random() * 420, y: deep ? 380 + Math.random() * 140 : 360 + Math.random() * 60,
        vx: (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 30), ph: Math.random() * 6, s: deep ? 0.8 + Math.random() * 0.6 : 0.6 + Math.random() * 0.3,
        c: PAL.fish[i % PAL.fish.length], in: false,
      });
    }

    function start(canvas, a) {
      cv = canvas; g = cv.getContext("2d"); api = a;
      spawn(4, false);
      say([
        { ref: "Luke 5:1" }, { ref: "Luke 5:2" }, { ref: "Luke 5:3" },
        { who: "Simon", text: "We were out all night and caught nothing. Help me try once more before we mend the nets?" },
      ], () => { state = "aim"; tell(`Aim with left and right. Press ${key()} to cast the net.`); });
    }

    // ---------- update
    function update(dt) {
      t += dt;
      const busy = api.busy();
      if (busy) { draw(); return; }
      if (!["aim", "haul", "signal"].includes(state)) pressed();   // drop stray presses between steps
      if (state === "aim") {
        if (Input.held("left")) aim -= 260 * dt;
        if (Input.held("right")) aim += 260 * dt;
        aim = Math.max(520, Math.min(900, aim));
        if (pressed()) { net = { x0: 470, y0: SURF - 40, x: 470, y: SURF - 40, tx: aim, k: 0, depth: 0 }; state = "fly"; msg = ""; if (typeof Sound !== "undefined") Sound.sfx("jump"); }
      } else if (state === "fly") {
        net.k = Math.min(1, net.k + dt * 1.6);
        net.x = net.x0 + (net.tx - net.x0) * net.k; net.y = net.y0 + (SURF - net.y0) * net.k - Math.sin(net.k * Math.PI) * 120;
        if (net.k >= 1) { state = "sink"; splash(net.x); }
      } else if (state === "sink") {
        const bottom = phase === "deep" ? 470 : 420;
        net.depth = Math.min(1, net.depth + dt * 0.9); net.y = SURF + (bottom - SURF) * ease(net.depth);
        if (net.depth >= 1) { state = "haul"; tell(`Tap ${key()} to haul the net in!`); }
      } else if (state === "haul") {
        if (pressed()) {
          const load = net.caught ? net.caught.length : 0;
          const step = phase === "deep" ? Math.max(5, 24 - load * 0.25) : 34;
          net.y -= step; if (typeof Sound !== "undefined") Sound.sfx("haul");
          if (phase === "deep" && load > 15) {
            tear += 0.13; shake = 6; if (typeof Sound !== "undefined") Sound.sfx("rip");
            if (tear >= 1) { state = "torn"; msg = ""; say([{ ref: "Luke 5:6" }, { who: "Simon", text: "It's tearing! Wave to James and John!" }], () => { state = "signal"; tell(`Press ${key()} to wave James and John's boat over!`); }); }
          }
          if (phase === "deep") net.y = Math.max(net.y, SURF + 40);
          else if (net.y <= SURF) landNet();
        }
        // the net drifts back down a little between pulls
        const bottom = phase === "deep" ? 470 : 420;
        if (net) net.y = Math.min(bottom, net.y + dt * (phase === "deep" ? 22 : 10));
      } else if (state === "signal") {
        if (pressed()) {
          state = "partner"; msg = ""; partner = { x: W + 260 };
          if (typeof Sound !== "undefined") Sound.sfx("select");
        }
      } else if (state === "partner") {
        partner.x += (690 - partner.x) * Math.min(1, dt * 1.6);
        if (Math.abs(partner.x - 690) < 4) {
          state = "fill"; if (typeof Sound !== "undefined") Sound.sfx("catch");
          say([{ ref: "Luke 5:7" }], () => { state = "fill2"; end = t; });
        }
      } else if (state === "fill2") {
        sinkK = Math.min(1, (t - end) / 2.2); joy = sinkK;
        if (net) { for (const f of net.caught) { f.y -= dt * 60; } net.y = Math.max(SURF - 10, net.y - dt * 50); }
        if (t - end > 3.4) { state = "done"; api.end(); }
      }
      if (state === "row") {
        rowK = Math.min(1, rowK + dt * 0.45);
        if (rowK >= 1) { phase = "deep"; spawn(150, true); state = "aim"; tell(`The deep water. Press ${key()} to let down the net.`); }
      }
      // fish swim; in the deep they rush into the net once it is down
      for (const f of fish) {
        if (f.in) continue;
        f.ph += dt * 6;
        if (phase === "deep" && net && (state === "haul" || state === "sink")) {
          const dx = net.x - f.x, dy = net.y + 10 - f.y, d = Math.hypot(dx, dy) || 1;
          f.x += (dx / d) * 120 * dt; f.y += (dy / d) * 120 * dt; f.vx = Math.sign(dx) * Math.abs(f.vx);
          if (d < 46) { f.in = true; f.ox = (Math.random() - 0.5) * 70; f.oy = Math.random() * 40; (net.caught = net.caught || []).push(f); }
        } else {
          // in the shallows they dart away from a net
          if (net && phase === "shallow" && state !== "aim") { const dx = f.x - net.x; if (Math.abs(dx) < 120 && Math.abs(f.y - net.y) < 90) f.vx = Math.sign(dx || 1) * 120; }
          f.x += f.vx * dt; f.y += Math.sin(f.ph * 0.4) * 6 * dt;
          if (f.x < 470 || f.x > W + 20) f.vx = -f.vx * 0.8 || 30;
          f.vx += (Math.sign(f.vx) * 30 - f.vx) * dt * 0.5;
        }
      }
      if (net && net.caught) for (const f of net.caught) { f.x = net.x + f.ox; f.y = net.y + f.oy - 10; }
      shake *= 0.85;
      draw();
    }
    let shake = 0;
    const ease = (k) => 1 - (1 - k) * (1 - k);
    function splash(x) { for (let i = 0; i < 18; i++) drops.push({ x, y: SURF, vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 140, life: 0.8 }); if (typeof Sound !== "undefined") Sound.sfx("splash"); }
    const drops = [];

    function landNet() {
      tries++;
      if (phase === "shallow") {
        const got = tries === 2 ? 1 : 0;
        net = null; state = "busy";
        const lines = got
          ? [{ who: "Andrew", text: "One little fish. Hardly worth the salt." }]
          : [{ who: "Simon", text: tries === 1 ? "Nothing. Just like all night." : "Empty again." }];
        caught += got;
        say(lines, () => {
          if (tries < 3) { state = "aim"; tell(`Try again. Press ${key()} to cast.`); return; }
          say([
            { who: "Jesus", ref: "Luke 5:4" },
            { who: "Simon", ref: "Luke 5:5" },
          ], () => { state = "row"; tell("Simon and Andrew row out into the deep..."); });
        });
      }
    }

    // ---------- drawing
    function draw() {
      const deep = rowK; // 0 shallows, 1 deep
      g.save(); g.clearRect(0, 0, W, H);
      if (shake > 0.3) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      // sky
      let gr = g.createLinearGradient(0, 0, 0, SURF);
      gr.addColorStop(0, PAL.sky[0]); gr.addColorStop(0.6, PAL.sky[1]); gr.addColorStop(1, PAL.sky[2]);
      g.fillStyle = gr; g.fillRect(-20, -20, W + 40, SURF + 20);
      // morning sun and soft painted clouds
      g.fillStyle = "rgba(255,246,220,.9)"; g.beginPath(); g.arc(780, 120, 34, 0, 7); g.fill();
      g.fillStyle = "rgba(255,240,210,.18)"; g.beginPath(); g.arc(780, 120, 90, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) stroke(g, 80 + i * 190 + Math.sin(t * 0.05 + i) * 20, 70 + (i % 2) * 40, 160, 16, "rgba(255,250,240,.35)");
      // far hills slide away as the boat rows out
      const hx = -deep * 380;
      g.fillStyle = PAL.far; g.beginPath(); g.moveTo(hx - 40, SURF);
      for (let x = 0; x <= 760; x += 40) g.lineTo(hx + x, SURF - 40 - Math.sin(x * 0.012) * 30 - Math.sin(x * 0.03) * 10);
      g.lineTo(hx + 760, SURF); g.fill();
      g.fillStyle = "rgba(168,143,154,.55)"; g.beginPath(); g.moveTo(560, SURF);
      for (let x = 560; x <= W + 20; x += 40) g.lineTo(x, SURF - 22 - Math.sin(x * 0.02) * 10);
      g.lineTo(W + 20, SURF); g.fill();
      // shore on the left in the shallows
      g.fillStyle = "#c9a878"; g.beginPath(); g.moveTo(hx - 40, SURF + 2); g.lineTo(hx + 300, SURF + 2); g.lineTo(hx + 120, H); g.lineTo(hx - 40, H); g.fill();
      // water
      const wc = PAL.water.map((c, i) => mix(c, PAL.deep[i], deep));
      gr = g.createLinearGradient(0, SURF, 0, H);
      gr.addColorStop(0, wc[0]); gr.addColorStop(0.4, wc[1]); gr.addColorStop(1, wc[2]);
      g.fillStyle = gr; g.fillRect(-20, SURF, W + 40, H - SURF + 20);
      // sandy bottom in the shallows
      if (deep < 1) { g.fillStyle = `rgba(150,128,96,${0.7 * (1 - deep)})`; g.beginPath(); g.moveTo(-20, H); g.lineTo(-20, 440 + deep * 200); for (let x = 0; x <= W + 20; x += 60) g.lineTo(x, 450 + Math.sin(x * 0.02) * 8 + deep * 200); g.lineTo(W + 20, H); g.fill(); }
      // light rays
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 6; i++) { const x = 120 + i * 150 + Math.sin(t * 0.4 + i) * 20; g.fillStyle = "rgba(255,240,200,.035)"; g.beginPath(); g.moveTo(x, SURF); g.lineTo(x + 40, SURF); g.lineTo(x + 140, H); g.lineTo(x + 60, H); g.fill(); }
      g.globalCompositeOperation = "source-over";
      // fish
      for (const f of fish) drawFish(f);
      // the net under water
      if (net && state !== "fly") drawNet(net);
      // surface shimmer
      g.strokeStyle = "rgba(255,248,228,.55)"; g.lineWidth = 2; g.beginPath();
      for (let x = -20; x <= W + 20; x += 12) g.lineTo(x, SURF + Math.sin(x * 0.04 + t * 2) * 2.5);
      g.stroke();
      for (let i = 0; i < 14; i++) stroke(g, (i * 97 + t * 14) % (W + 100) - 50, SURF + 14 + (i % 4) * 16, 40 + (i % 3) * 20, 2, "rgba(255,246,220,.18)");
      // boats
      const sink = sinkK * 16;
      boat(380, SURF + 6 + sink + Math.sin(t * 1.3) * 2, true);
      if (partner) boat(partner.x, SURF + 6 + sink + Math.sin(t * 1.3 + 1) * 2, false);
      // the net in the air
      if (net && state === "fly") drawNet(net, true);
      // drops
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.life -= 1 / 60; d.x += d.vx / 60; d.y += d.vy / 60; d.vy += 6; if (d.life <= 0) { drops.splice(i, 1); continue; } g.fillStyle = `rgba(240,248,255,${d.life})`; g.fillRect(d.x, d.y, 3, 3); }
      // aim marker
      if (state === "aim") {
        const bob = Math.sin(t * 5) * 4;
        g.strokeStyle = "rgba(255,240,200,.9)"; g.lineWidth = 3; g.setLineDash([8, 8]);
        g.beginPath(); g.moveTo(470, SURF - 40); g.quadraticCurveTo((470 + aim) / 2, SURF - 170, aim, SURF); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#ffe6a0"; g.beginPath(); g.moveTo(aim, SURF - 10 + bob); g.lineTo(aim - 10, SURF - 28 + bob); g.lineTo(aim + 10, SURF - 28 + bob); g.fill();
      }
      // tear meter while hauling in the deep
      if (phase === "deep" && (state === "haul" || state === "torn")) {
        const n = net && net.caught ? net.caught.length : 0;
        hud(`Fish in the net: ${n * 1 + Math.floor(n * 0.9)}`, tear);
      }
      if (msg && !api.busy()) {
        g.font = "800 20px Nunito, sans-serif"; g.textAlign = "center";
        const a = Math.min(1, (t - msgT) * 3);
        g.fillStyle = `rgba(30,22,16,${0.55 * a})`; const w = g.measureText(msg).width + 40;
        round(W / 2 - w / 2, H - 70, w, 40, 20); g.fill();
        g.fillStyle = `rgba(255,236,190,${a})`; g.fillText(msg, W / 2, H - 43);
      }
      g.restore();
    }
    function hud(text, k) {
      g.font = "800 16px Nunito, sans-serif"; g.textAlign = "left";
      g.fillStyle = "rgba(30,22,16,.55)"; round(W - 280, 200, 250, 58, 12); g.fill();
      g.fillStyle = "#ffecc0"; g.fillText(text, W - 266, 222);
      g.fillStyle = "rgba(255,255,255,.18)"; round(W - 266, 234, 222, 12, 6); g.fill();
      g.fillStyle = k > 0.7 ? "#e86a4a" : "#f0c060"; round(W - 266, 234, 222 * Math.min(1, k), 12, 6); g.fill();
      g.fillStyle = "rgba(255,236,190,.8)"; g.font = "700 11px Nunito, sans-serif"; g.fillText("NET STRAIN", W - 266, 196 + 66);
    }
    function round(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function stroke(c, x, y, w, h, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); c.fill(); }
    function drawFish(f) {
      const dir = f.vx >= 0 ? 1 : -1, s = f.s * 14, wig = Math.sin(f.ph) * 0.3;
      g.save(); g.translate(f.x, f.y); g.scale(dir, 1);
      g.fillStyle = f.c; g.beginPath(); g.ellipse(0, 0, s, s * 0.42, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-s * 0.8, 0); g.lineTo(-s * 1.5, -s * 0.45 + wig * s); g.lineTo(-s * 1.5, s * 0.45 + wig * s); g.fill();
      g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(s * 0.1, -s * 0.12, s * 0.6, s * 0.12, 0, 0, 7); g.fill();
      g.fillStyle = "#1a1a1a"; g.fillRect(s * 0.55, -s * 0.12, 2, 2);
      g.restore();
    }
    function drawNet(n, air) {
      const r = air ? 28 : 50 + Math.min(30, (n.caught ? n.caught.length : 0) * 0.4);
      // ropes back to the boat
      g.strokeStyle = "rgba(220,200,160,.8)"; g.lineWidth = 2; g.beginPath(); g.moveTo(470, SURF - 34); g.quadraticCurveTo((470 + n.x) / 2, Math.max(SURF, n.y) - 30, n.x, n.y - (air ? 0 : r * 0.5)); g.stroke();
      g.save(); g.translate(n.x, n.y);
      g.strokeStyle = PAL.net; g.lineWidth = 1.4;
      const torn = tear;
      for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * r * 0.22, -r * 0.5); g.quadraticCurveTo(i * r * 0.3, r * 0.4, i * r * 0.12, r * 0.8); g.stroke(); }
      for (let j = 0; j < 5; j++) { const y = -r * 0.5 + j * r * 0.3, w = r * (1 - j * 0.12); g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + 10, w, y); g.stroke(); }
      if (torn > 0.3) { g.strokeStyle = "rgba(30,20,10,.9)"; g.lineWidth = 3; for (let i = 0; i < Math.floor(torn * 4); i++) { g.beginPath(); g.moveTo(-r * 0.5 + i * r * 0.35, r * 0.1); g.lineTo(-r * 0.35 + i * r * 0.35, r * 0.4); g.stroke(); } }
      g.fillStyle = "#c0a070"; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * r * 0.3, -r * 0.5, 3, 0, 7); g.fill(); }
      g.restore();
    }
    function person(x, y, c, o = {}) {
      const hop = o.hop || 0, arms = o.arms || 0;
      g.save(); g.translate(x, y - hop);
      g.fillStyle = c.robe; g.fillRect(-9, -30, 18, 30);
      g.fillStyle = c.sash; g.fillRect(-9, -18, 18, 4);
      // arms: up when celebrating or waving
      g.fillStyle = c.robe;
      if (arms) { g.save(); g.translate(-9, -27); g.rotate(-2.4 + Math.sin(t * 10) * 0.2); g.fillRect(-3, 0, 6, 16); g.restore(); g.save(); g.translate(9, -27); g.rotate(2.4 - Math.sin(t * 10) * 0.2); g.fillRect(-3, 0, 6, 16); g.restore(); }
      else { g.fillRect(-13, -28, 5, 15); g.fillRect(8, -28, 5, 15); }
      g.fillStyle = c.skin; g.fillRect(-9, -50, 18, 20);
      g.fillStyle = c.hair; g.fillRect(-10, -53, 20, 6); g.fillRect(-10, -50, 4, 14); g.fillRect(6, -50, 4, 14);
      if (!c.young) g.fillRect(-7, -36, 14, 6);
      g.fillStyle = "#1a1210"; g.fillRect(o.face < 0 ? -6 : 1, -44, 3, 3); g.fillRect(o.face < 0 ? -1 : 6, -44, 3, 3);
      g.restore();
    }
    function boat(x, y, main) {
      g.save();
      // people first so the hull covers their legs
      const pl = me(), mine = pl ? { robe: pl.robe, sash: pl.sash, hair: pl.hair, skin: pl.skin, young: true } : PEOPLE.john;
      const cel = state === "fill2" || state === "done";
      const pull = state === "haul" ? Math.abs(Math.sin(t * 8)) * 3 : 0;
      if (main) {
        person(x - 70, y - 6, PEOPLE.jesus, { face: 1 });
        person(x - 22, y - 6 + pull, PEOPLE.andrew, { face: 1, arms: cel, hop: cel ? Math.abs(Math.sin(t * 7 + 1)) * 8 : 0 });
        person(x + 22, y - 6 + pull, mine, { face: 1, arms: cel || state === "signal", hop: cel ? Math.abs(Math.sin(t * 6.5 + 2)) * 8 : 0 });
        // Simon jumps for joy
        person(x + 62, y - 6, PEOPLE.simon, { face: 1, arms: cel || state === "signal", hop: cel ? Math.abs(Math.sin(t * 6)) * 26 : 0 });
        // mast with a furled sail
        g.fillStyle = "#5a3a22"; g.fillRect(x - 46, y - 120, 5, 116);
        g.fillStyle = "#e8dcc0"; g.fillRect(x - 54, y - 116, 21, 8);
      } else {
        person(x - 40, y - 6, PEOPLE.james, { face: -1, arms: cel, hop: cel ? Math.abs(Math.sin(t * 6.8)) * 10 : 0 });
        person(x + 10, y - 6, PEOPLE.john, { face: -1, arms: cel, hop: cel ? Math.abs(Math.sin(t * 7.3 + 1)) * 10 : 0 });
      }
      // the catch heaped in the boat
      if (sinkK > 0) { for (let i = 0; i < 26 * sinkK; i++) drawFish({ x: x - 80 + (i * 37) % 160, y: y - 6 - (i % 3) * 5, vx: i % 2 ? 1 : -1, ph: t * 4 + i, s: 0.55, c: PAL.fish[i % 4] }); }
      // hull
      g.fillStyle = PAL.hull; g.beginPath();
      g.moveTo(x - 120, y - 22); g.quadraticCurveTo(x - 100, y + 26, x - 40, y + 30); g.lineTo(x + 40, y + 30);
      g.quadraticCurveTo(x + 100, y + 26, x + 125, y - 26); g.lineTo(x + 112, y - 8); g.lineTo(x - 108, y - 8); g.closePath(); g.fill();
      g.strokeStyle = PAL.plank; g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - 112 + k * 6, y + k * 9 - 2); g.quadraticCurveTo(x, y + 8 + k * 9, x + 116 - k * 6, y + k * 9 - 4); g.stroke(); }
      g.fillStyle = PAL.hull2; g.fillRect(x - 110, y - 12, 222, 5);
      // reflection
      g.fillStyle = "rgba(40,30,20,.18)"; g.beginPath(); g.ellipse(x, y + 40, 110, 8, 0, 0, 7); g.fill();
      g.restore();
    }
    function mix(a, b, k) {
      const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b);
      return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`;
    }
    return { start, update, debug: () => ({ phase, state, tries, tear, n: net && net.caught ? net.caught.length : 0 }) };
  }
  return { make };
})();
