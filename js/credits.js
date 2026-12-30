// The game's credits. Bobby, 2026-12-28: they play only when the last chapter is finished; every other chapter goes back
// to the chapter select. Today the last chapter is A Fisher of Men (fisher/game.js calls this). When a new last chapter is
// added, move the call there and add the chapter to CREDITS.
//
//   WWJCredits.play({ base: "../", volume: 1, muted: false, onDone() { ... } })
//
// Call it from a tap or a key press, so a phone lets the sound start. Gospel Bob walks into the plaza, prays for the player
// (his own voice), waves and walks off (a 28 s film), then the credits roll over the same plaza as real text. The soundtrack
// is the clock for all of it. Skip, or A / B / Start, or Esc / Enter / Space, ends it. onDone runs once, whatever happens.
window.WWJCredits = (() => {
  const CREDITS = [
    { logo: true },
    { h: "Chapter 1", l: ["A Day in Nazareth", "Luke 1:26-38"] },
    { h: "Chapter 2", l: ["Joseph's Dream", "Matthew 1:18-25"] },
    { h: "Chapter 3", l: ["The Flight to Egypt", "Matthew 2:13-15"] },
    { h: "Chapter 4", l: ["A Fisher of Men", "Luke 5:1-11"] },
    { h: "Created by", big: "Bobby Kraft", l: ["a.k.a. Gospel Bob"] },
    { h: "Game concept and direction", l: ["Bobby Kraft"] },
    { h: "Concept art and character designs", l: ["Bobby Kraft"] },
    { h: "3D models", l: ["Bobby Kraft, made in Tripo3D", "Prepared, rigged and animated in Blender"] },
    { h: "Music", l: ["“Walk with Jesus — Main Title Theme”", "“Walk with Jesus — Main Menu”", "“Morning in Nazareth”", "“Spinning Song”", "“Moonlit Caravan Dash”", "by Bobby Kraft, made with Suno"] },
    { h: "Scripture", l: ["The Holy Bible", "King James Version", "(public domain)"] },
    { h: "Narration", l: ["Hope, Emma, George and Michael", "Kokoro-82M text to speech by hexgrad", "(Apache License 2.0)"] },
    { h: "Programming", l: ["Claude, by Anthropic", "working with Bobby Kraft"] },
    { h: "Built with", l: ["three.js (MIT License)", "Blender", "Sentry for crash reports"] },
    { h: "Fonts", l: ["Nunito, Cinzel, Lilita One and Alegreya", "(SIL Open Font License)"] },
    { h: "Testing", l: ["Bobby Kraft"] },
    { verse: "And when they had brought their ships to land, they forsook all, and followed him.", ref: "Luke 5:11" },
  ];
  const ROLL = 28, REST = 79, END = 84;          // seconds: the roll starts, the last verse comes to rest, the song is over
  const block = (c) => c.logo ? '<div class="wc-logo"><small>Walk with</small><b>Jesus</b></div>'
    : c.verse ? `<div class="wc-verse"><p>${c.verse}</p><cite>${c.ref}</cite></div>`
    : `<div class="wc-blk"><h5>${c.h}</h5>${c.big ? `<div class="big">${c.big}</div>` : ""}${c.l.map((x) => `<p>${x}</p>`).join("")}</div>`;
  let up = false;

  function play({ base = "", volume = 1, muted = false, onDone } = {}) {
    if (up) return; up = true;
    const el = document.createElement("div"); el.id = "wwj-credits"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Credits");
    el.innerHTML = `<div class="wc-stage"><video playsinline muted preload="auto" src="${base}data/credits/gospelbob-prays.mp4?v=1" poster="${base}data/credits/credits-v3-poster.jpg?v=1"></video>
      <img class="wc-plaza" src="${base}data/credits/plaza.jpg?v=1" alt=""><div class="wc-side"><div class="wc-roll">${CREDITS.map(block).join("")}</div></div></div>
      <button type="button" class="wc-skip">Skip credits</button><button type="button" class="wc-tap" hidden>Play the credits</button>`;
    document.body.appendChild(el);
    const $ = (s) => el.querySelector(s), video = $("video"), roll = $(".wc-roll"), side = $(".wc-side"), skip = $(".wc-skip"), tap = $(".wc-tap"), verse = $(".wc-verse");
    const song = new Audio(`${base}data/credits/credits-v3.m4a?v=1`); song.volume = Math.max(0, Math.min(1, volume)); song.muted = muted;
    video.muted = true;
    let done = false, t = 0, last = 0, synced = 0, running = false, silent = false, held = true;

    const fit = () => el.style.setProperty("--u", Math.min(el.clientWidth / 100, el.clientHeight / 56.25) + "px");
    const finish = () => {
      if (done) return; done = true; song.pause(); video.pause();
      window.removeEventListener("keydown", onKey, true); window.removeEventListener("resize", fit); document.removeEventListener("visibilitychange", onHide);
      el.classList.add("out"); setTimeout(() => { el.remove(); up = false; if (onDone) onDone(); }, 800);
    };
    // the song leads. If its file can't be played, the clock runs on without it
    const start = () => {
      tap.hidden = true; const v = video.play(); if (v) v.catch(() => { /* the poster stays up */ });
      const p = song.play(); if (!p) { running = true; return; }
      p.then(() => { running = true; }, (e) => {
        if (done || (e && e.name === "AbortError")) return;
        if (e && e.name === "NotAllowedError") { video.pause(); running = false; tap.hidden = false; tap.focus(); } else { silent = running = true; }
      });
    };
    song.onerror = () => { silent = running = true; };
    const frame = (now) => {
      if (done) return; requestAnimationFrame(frame);
      const dt = Math.min(.25, (now - (last || now)) / 1000); last = now; pad();
      if (!running || document.hidden) return;
      // between the song's own time reports the clock moves by itself, so the roll is smooth
      t += dt; if (!silent) { const off = song.currentTime - t; if (Math.abs(off) > .4) t = song.currentTime; else t += off * .05; }
      if (t < ROLL && now - synced > 2000 && video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - t) > .4) { synced = now; video.currentTime = t; }
      if (t >= ROLL) {
        el.classList.add("rolling");
        const from = side.clientHeight, to = side.clientHeight / 2 - verse.offsetTop - verse.offsetHeight / 2;
        roll.style.transform = `translate3d(0, ${from + (to - from) * Math.min(1, (t - ROLL) / (REST - ROLL))}px, 0)`;
      }
      if (t >= END || (!silent && song.ended)) finish();
    };
    // a controller: a button still held from the press that opened this doesn't count
    const pad = () => {
      let g = []; try { g = [...navigator.getGamepads()].filter(Boolean); } catch (_) { /* not allowed here */ }
      const down = g.some((q) => [0, 1, 9].some((i) => q.buttons[i] && q.buttons[i].pressed));
      if (down && !held) { if (tap.hidden) finish(); else start(); } held = down;
    };
    const onKey = (e) => {       // nothing under the credits hears a key
      e.stopImmediatePropagation(); if (e.key === "Tab") return; e.preventDefault(); if (e.repeat) return;
      if (e.key === "Escape") finish(); else if (e.key === "Enter" || e.key === " ") { if (document.activeElement === tap) start(); else finish(); }
    };
    const onHide = () => { if (!running) return; if (document.hidden) { song.pause(); video.pause(); } else { last = 0; if (!silent) song.play().catch(() => { silent = true; }); if (t < ROLL) video.play().catch(() => { /* */ }); } };
    window.addEventListener("keydown", onKey, true); window.addEventListener("resize", fit); document.addEventListener("visibilitychange", onHide);
    skip.onclick = finish; tap.onclick = start;
    fit(); roll.style.transform = "translate3d(0, 100vh, 0)"; skip.focus({ preventScroll: true }); start(); requestAnimationFrame(frame);
  }
  return { play, CREDITS };
})();
