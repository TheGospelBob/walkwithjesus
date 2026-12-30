// "It is written": the three temptations in the wilderness (Matthew 4:1-11), as a short
// painted scene and a matching challenge. The tempter's words are shown; the player picks
// which Scripture Jesus answered with. All three choices are Jesus's real answers, so each
// round teaches which answer belongs to which temptation.
//   s.minigame(Written.make(0 | 1 | 2), done)
const Written = (() => {
  const W = 960, H = 540;
  const ANSWERS = [
    { ref: "Matthew 4:4", short: "Man shall not live by bread alone, but by every word that proceedeth out of the mouth of God." },
    { ref: "Matthew 4:7", short: "Thou shalt not tempt the Lord thy God." },
    { ref: "Matthew 4:10", short: "Thou shalt worship the Lord thy God, and him only shalt thou serve." },
  ];
  const ROUNDS = [
    { title: "Stones into bread", setup: [{ ref: "Matthew 4:1" }, { ref: "Matthew 4:2" }], tempt: { ref: "Matthew 4:3" } },
    { title: "The pinnacle of the temple", setup: [{ ref: "Matthew 4:5" }], tempt: { ref: "Matthew 4:6" } },
    { title: "All the kingdoms of the world", setup: [{ ref: "Matthew 4:8" }], tempt: { ref: "Matthew 4:9" } },
  ];
  function make(round) {
    let cv, g, api, t = 0, state = "intro", pick = 1, tries = 0, shake = 0, shadow = 1, fade = 0, msg = "", hint = 0;
    const R = ROUNDS[round];
    const key = () => (typeof Input !== "undefined" && Input.glyph ? Input.glyph("act") : "E");
    const say = (lines, cb) => api.say(lines.map((l) => ({ ...l, center: true })), cb);
    const sfx = (n) => { if (typeof Sound !== "undefined") Sound.sfx(n); };
    // keep the order varied between rounds, so the right answer isn't always in the same place
    const order = [[1, 0, 2], [2, 1, 0], [0, 2, 1]][round];
    function start(canvas, a) {
      cv = canvas; g = cv.getContext("2d"); api = a;
      say([...R.setup, { who: "The tempter", ...R.tempt }], () => { state = "choose"; msg = `How did Jesus answer? Choose with left and right, then press ${key()}.`; });
    }
    function update(dt) {
      t += dt; shake *= 0.86;
      if (!api.busy()) {
        if (state === "choose") {
          if (Input.pressed("left")) { pick = (pick + 2) % 3; sfx("move"); }
          if (Input.pressed("right")) { pick = (pick + 1) % 3; sfx("move"); }
          if (Input.pressed("act") || Input.pressed("jump")) {
            const a = order[pick];
            if (a === round) {
              state = "answer"; msg = ""; sfx("unlock");
              say([{ who: "Jesus", ref: ANSWERS[round].ref }], () => {
                state = "leave";
                if (tries === 0) api.flash("You remembered his answer first time!");
              });
            } else {
              tries++; shake = 14; sfx("denied"); hint = t;
              msg = `That is Scripture too, but Jesus said it to a different temptation. Try again.`;
            }
          }
        } else if (state === "leave") {
          shadow = Math.max(0, shadow - dt * 0.7);
          if (shadow <= 0) {
            if (round === 2) { state = "angels"; say([{ ref: "Matthew 4:11" }], () => { state = "out"; }); }
            else state = "out";
          }
        } else if (state === "angels") {
          fade = Math.min(1, fade + dt * 0.6);
        } else if (state === "out") {
          fade = Math.min(1, fade + dt * 0.8);
          if (fade >= 1 || round < 2) { state = "done"; api.end(); }
        } else { Input.pressed("act"); Input.pressed("jump"); }
      }
      draw();
    }

    // ---------- painting
    function draw() {
      g.save(); g.clearRect(0, 0, W, H);
      if (round === 0) sceneStones(); else if (round === 1) scenePinnacle(); else sceneMountain();
      tempter();
      if (state === "angels" || (round === 2 && fade > 0)) angels();
      // vignette
      const v = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 640); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(20,10,20,.55)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
      // title
      g.textAlign = "center"; g.font = "700 15px Nunito, sans-serif"; g.fillStyle = "rgba(255,236,200,.85)";
      g.fillText(`The temptation in the wilderness · ${round + 1} of 3 · ${R.title}`, W / 2, H - 14);
      if (state === "choose") cards();
      if (msg && !api.busy()) {
        g.font = "800 17px Nunito, sans-serif"; const w = g.measureText(msg).width + 36, y = state === "choose" ? 214 : H - 80;
        g.fillStyle = "rgba(24,16,14,.62)"; round_(W / 2 - w / 2, y, w, 34, 17); g.fill();
        g.fillStyle = t - hint < 0.4 ? "#ffb08a" : "#ffecc0"; g.fillText(msg, W / 2, y + 23);
      }
      g.restore();
    }
    function sky(top, mid, bot) { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, top); s.addColorStop(0.55, mid); s.addColorStop(1, bot); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    function hills(y, col, amp, f, ph) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 12) g.lineTo(x, y - Math.sin(x * f + ph) * amp - Math.sin(x * f * 2.7 + ph) * amp * 0.3); g.lineTo(W, H); g.fill(); }
    function jesus(x, y, sc = 1, seated = false) {
      g.save(); g.translate(x, y); g.scale(sc, sc);
      g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(0, 2, 22, 5, 0, 0, 7); g.fill();
      const h = seated ? 30 : 46;
      g.fillStyle = "#f4f1ea"; g.fillRect(-12, -h, 24, h);
      g.fillStyle = "#c8242c"; g.fillRect(-12, -h + 12, 24, 5); g.fillRect(4, -h + 12, 6, h - 14);
      g.fillStyle = "#f4d0ac"; g.fillRect(-12, -h - 26, 24, 24);
      g.fillStyle = "#6e4a34"; g.fillRect(-13, -h - 30, 26, 7); g.fillRect(-13, -h - 26, 5, 22); g.fillRect(8, -h - 26, 5, 22); g.fillRect(-8, -h - 9, 16, 8);
      g.fillStyle = "#141414"; g.fillRect(-7, -h - 19, 4, 4); g.fillRect(3, -h - 19, 4, 4);
      g.restore();
    }
    function tempter() {
      if (shadow <= 0) return;
      const x = round === 1 ? 640 : 700, y = round === 1 ? 300 : 410;
      g.save(); g.globalAlpha = shadow * (0.75 + 0.1 * Math.sin(t * 2));
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28 + t * 0.4, r = 26 + Math.sin(t * 1.3 + i) * 8; const gr = g.createRadialGradient(x + Math.cos(a) * 14, y - 70 + Math.sin(a) * 40, 0, x + Math.cos(a) * 14, y - 70 + Math.sin(a) * 40, r * 1.8); gr.addColorStop(0, "rgba(20,12,24,.5)"); gr.addColorStop(1, "rgba(20,12,24,0)"); g.fillStyle = gr; g.fillRect(x - 120, y - 200, 240, 240); }
      g.fillStyle = "rgba(14,8,18,.85)"; g.beginPath(); g.moveTo(x - 26, y); g.quadraticCurveTo(x - 30, y - 90, x, y - 128); g.quadraticCurveTo(x + 30, y - 90, x + 26, y); g.fill();
      g.restore();
    }
    function sceneStones() {
      sky("#4a3a6a", "#e89a7a", "#f6c890");
      g.fillStyle = "#fff0c8"; g.beginPath(); g.arc(250, 240, 34, 0, 7); g.fill();
      hills(300, "#9a6a7a", 30, 0.006, 1); hills(360, "#b07a62", 24, 0.009, 2); hills(430, "#c89068", 10, 0.014, 3);
      // the stones, round like loaves (Matthew 4:3)
      for (let i = 0; i < 9; i++) { const x = 330 + i * 52 + Math.sin(i * 3) * 16, y = 470 + (i % 3) * 14; g.fillStyle = "#8a7060"; g.beginPath(); g.ellipse(x, y, 20, 12, 0, 0, 7); g.fill(); g.fillStyle = "#b09080"; g.beginPath(); g.ellipse(x - 4, y - 4, 12, 6, 0, 0, 7); g.fill(); }
      jesus(470, 440, 1.3, true);
      dust();
    }
    function scenePinnacle() {
      sky("#5a6aa0", "#d8b0a0", "#f2d0a8");
      // the city far below
      for (let i = 0; i < 70; i++) { const x = (i * 97) % W, y = 430 + (i * 37) % 90, w = 20 + (i * 13) % 30; g.fillStyle = i % 3 ? "#d8c0a0" : "#c0a488"; g.fillRect(x, y, w, 16 + (i % 4) * 6); g.fillStyle = "rgba(60,40,40,.4)"; g.fillRect(x + w - 5, y, 5, 16 + (i % 4) * 6); }
      g.fillStyle = "rgba(242,208,168,.45)"; g.fillRect(0, 420, W, 120);
      // the corner of the temple, rising into the sky, gold-trimmed
      g.fillStyle = "#efe2c8"; g.fillRect(380, 300, 200, 260); g.fillStyle = "#d8c8a8"; g.fillRect(540, 300, 40, 260);
      for (let y = 310; y < 540; y += 16) { g.fillStyle = "rgba(160,130,100,.35)"; g.fillRect(380, y, 200, 2); }
      g.fillStyle = "#e8b84a"; g.fillRect(372, 292, 216, 10);
      jesus(470, 292, 1.2);
      // a wheeling bird gives the height
      for (let i = 0; i < 3; i++) { const bx = 200 + i * 140 + Math.sin(t * 0.5 + i) * 30, by = 380 + i * 20; g.strokeStyle = "rgba(60,40,50,.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(bx - 8, by - Math.sin(t * 6 + i) * 4); g.quadraticCurveTo(bx - 3, by - 2, bx, by); g.quadraticCurveTo(bx + 3, by - 2, bx + 8, by - Math.sin(t * 6 + i) * 4); g.stroke(); }
    }
    function sceneMountain() {
      sky("#3a3a72", "#e88a6a", "#ffd8a0");
      g.fillStyle = "#fff4d0"; g.beginPath(); g.arc(760, 250, 40, 0, 7); g.fill();
      // the kingdoms of the world and their glory (Matthew 4:8): golden cities across the plains
      hills(330, "#8a6a8a", 16, 0.008, 4);
      for (let c = 0; c < 6; c++) { const cx = 80 + c * 160, cy = 360 + (c % 2) * 26; for (let i = 0; i < 9; i++) { const w = 10 + (i * 7) % 14, h = 14 + (i * 11) % 30; g.fillStyle = `rgba(255,${200 + (i % 3) * 15},120,${0.6 + 0.3 * Math.sin(t * 2 + c + i)})`; g.fillRect(cx + i * 12 - 50, cy - h, w, h); } }
      g.fillStyle = "rgba(255,210,140,.25)"; g.fillRect(0, 300, W, 120);
      // the exceeding high mountain
      g.fillStyle = "#6a4a52"; g.beginPath(); g.moveTo(240, H); g.lineTo(470, 420); g.lineTo(720, H); g.fill();
      g.fillStyle = "#8a6262"; g.beginPath(); g.moveTo(470, 420); g.lineTo(720, H); g.lineTo(560, H); g.fill();
      jesus(470, 424, 1.1);
    }
    function dust() { g.strokeStyle = "rgba(255,220,180,.25)"; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = ((i * 113 - t * 120 * (1 + (i % 3))) % (W + 100) + W + 100) % (W + 100) - 50, y = 300 + (i * 47) % 220; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y - 2); g.stroke(); } }
    function angels() {
      const k = fade;
      const gl = g.createRadialGradient(470, 330, 0, 470, 330, 380); gl.addColorStop(0, `rgba(255,248,220,${0.75 * k})`); gl.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      for (const [x, y] of [[380, 360], [560, 350]]) {
        g.save(); g.globalAlpha = k; g.translate(x, y - Math.sin(t * 1.5 + x) * 6);
        g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.ellipse(-26, -40, 26, 10, -0.6, 0, 7); g.ellipse(26, -40, 26, 10, 0.6, 0, 7); g.fill();
        g.fillStyle = "#fbf8f0"; g.fillRect(-11, -46, 22, 46); g.fillStyle = "#e8b84a"; g.fillRect(-11, -34, 22, 4);
        g.fillStyle = "#f6dcc0"; g.fillRect(-11, -70, 22, 22); g.fillStyle = "#d8a850"; g.fillRect(-12, -74, 24, 7);
        g.restore();
      }
    }
    function cards() {
      const cw = 280, ch = 132, gap = 22, x0 = W / 2 - (cw * 3 + gap * 2) / 2, y = 64;
      for (let i = 0; i < 3; i++) {
        const a = ANSWERS[order[i]], sel = i === pick, x = x0 + i * (cw + gap) + (sel ? Math.sin(t * 40) * shake : 0), yy = y - (sel ? 8 : 0);
        g.fillStyle = sel ? "rgba(255,244,214,.97)" : "rgba(244,232,206,.82)"; round_(x, yy, cw, ch, 12); g.fill();
        g.lineWidth = sel ? 4 : 2; g.strokeStyle = sel ? "#e8b84a" : "rgba(120,90,60,.5)"; round_(x, yy, cw, ch, 12); g.stroke();
        g.fillStyle = "#8a6a44"; g.font = "800 12px Nunito, sans-serif"; g.textAlign = "left"; g.fillText("IT IS WRITTEN", x + 16, yy + 24);
        g.fillStyle = "#3a2a1e"; g.font = "italic 16px Georgia, serif"; wrap(`“${a.short}”`, x + 16, yy + 48, cw - 32, 21);
      }
      g.textAlign = "center";
    }
    function wrap(text, x, y, w, lh) { const words = text.split(" "); let line = ""; for (const wd of words) { const tst = line ? line + " " + wd : wd; if (g.measureText(tst).width > w && line) { g.fillText(line, x, y); line = wd; y += lh; } else line = tst; } g.fillText(line, x, y); }
    function round_(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    return { start, update, debug: () => ({ state, pick, tries }) };
  }
  return { make, ANSWERS };
})();
