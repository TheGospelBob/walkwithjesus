// The 100% celebration (Bobby 2026-12-19: his son got 100% and said it needed more of a celebration).
// Bobby picked the combined mockup (project files celebrate-100/combined):
//   1. the party: villagers gather round Mary, cheer and toss anemone petals, timbrel and flute play, Luke 15:9
//   2. evening lamps: a slow, smooth camera rise (no bounce, Bobby gets motion sick) while every lamp lights and doves fly over, Luke 2:19
//   3. the trophy screen: a gold 100% medal, a medal for every count on the pause ring, the day's numbers, the rewards
// and the rewards that stay: villagers wave and call out as Mary passes, the golden jar on Mary's treasure shelf at
// home, the circle dance at the well, a gold cover on the save journal and a gold star on the title screen.
// Every readable card waits for a button (Bobby's 2026-12-19 rule). Invented: the party, every line, the dance,
// "Nazareth Champion", the golden jar. The verses are KJV; Luke 15:9 is from a parable Jesus told years later and
// Luke 2:19 comes after the birth, so they're quoted as fitting words, not as events of Mary's day.
//   VGCheer.install(api, helpers)   helpers: { loadV, saveV, houseLamps, glowSprite, potMesh, lightName, items, after }
//   VGCheer.update(dt, api)         every frame (checks for 100%, waves, the dance)
//   VGCheer.busy()                  true while the celebration plays (the Friend of Nazareth card waits)
const VGCheer = (() => {
  let H = null, busy = false, chk = 1.5, dance = null, jar = null, waveT = 0;
  const waved = new Map();
  const rnd = Math.random;
  const PLAZA = { x: 48, z: 43.2 };          // the open cobbles south of the well
  const CHEERS = ["Rejoice with me!", "Well done, Mary!", "Hooray!", "Shalom, Mary!", "Blessed day!", "Look at her go!", "Mary found it all!", "Sing, children!"];
  const WAVES = ["Shalom, Mary!", "There goes our Mary!", "Well done, Mary!", "Peace be with you, Mary!", "Our Mary!", "Good day, Mary!"];

  // ---------------------------------------------------------------- styles
  function css() {
    if (document.getElementById("vc-css")) return;
    const st = document.createElement("style"); st.id = "vc-css";
    st.textContent = `
.vc-petals{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:6}
.vc-petals i{position:absolute;top:-20px;width:11px;height:7px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:radial-gradient(circle at 40% 35%,#ff6a5a,#c8202a);box-shadow:0 1px 2px rgba(0,0,0,.25);animation:vcFall linear infinite}
.vc-petals i.g{background:radial-gradient(circle at 40% 35%,#fff2a8,#e8a020)}
@keyframes vcFall{0%{transform:translate(0,0) rotate(0)}25%{transform:translate(14px,140px) rotate(90deg)}50%{transform:translate(-10px,280px) rotate(200deg)}75%{transform:translate(12px,420px) rotate(290deg)}100%{transform:translate(0,580px) rotate(380deg)}}
.vc-rib{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:10px;padding:7px 24px 9px 10px;border-radius:30px;pointer-events:none;
 background:linear-gradient(180deg,#c8783e,#9c5228);box-shadow:0 4px 0 #6e3a1c,0 8px 18px rgba(0,0,0,.35);color:#fff6dc;font:400 28px 'Lilita One',Nunito,sans-serif;text-shadow:0 2px 0 rgba(80,40,10,.5);white-space:nowrap;animation:vcDrop .7s cubic-bezier(.2,.8,.3,1)}
.vc-rib .md{width:48px;height:48px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f6c443 45%,#d48a16);box-shadow:inset 0 -3px 0 rgba(140,70,0,.35);display:grid;place-items:center;font:400 16px 'Lilita One',sans-serif;color:#7a3e06;text-shadow:0 1px 0 #fff2b8}
@keyframes vcDrop{from{opacity:0;transform:translate(-50%,-30px)}to{opacity:1;transform:translate(-50%,0)}}
.vc-cap{position:absolute;left:0;right:0;z-index:7;text-align:center;pointer-events:none;opacity:0;transition:opacity 1.2s}
.vc-cap.on{opacity:1}
.vc-cap.top{top:14px;font:400 23px 'Lilita One',Nunito,sans-serif;color:#ffe2a6;text-shadow:0 0 12px rgba(255,180,80,.6),0 2px 3px rgba(0,0,0,.6)}
.vc-cap.bot{bottom:12px;font:700 italic 15px Nunito,sans-serif;color:#f6e2c0;text-shadow:0 1px 3px #000}
.vc-cap.bot b{font-style:normal;font-size:11px;letter-spacing:2px;color:#ffc26a;margin-left:6px}
.vc-dusk{position:absolute;inset:0;z-index:5;pointer-events:none;opacity:0;transition:opacity 2.5s;background:linear-gradient(180deg,rgba(255,140,70,.32),rgba(120,60,110,.24) 60%,rgba(40,20,60,.38));mix-blend-mode:multiply}
.vc-dusk.on{opacity:1}
.vc-bars::before,.vc-bars::after{content:"";position:absolute;left:0;right:0;height:46px;background:#0d0806;z-index:6;pointer-events:none}
.vc-bars::before{top:0}.vc-bars::after{bottom:0}
.vc-ok{position:absolute;right:calc(16px + var(--sr));bottom:12px;z-index:8;display:flex;align-items:center;gap:6px;font:800 13px Nunito,sans-serif;color:#ffe9c0;opacity:0;transition:opacity .5s;cursor:pointer;pointer-events:auto;text-shadow:0 1px 3px #000}
.vc-ok.on{opacity:1}
.vc-ok i{width:22px;height:22px;border-radius:50%;background:#5fae3c;color:#fff;font:900 12px/22px Nunito,sans-serif;text-align:center;font-style:normal;text-shadow:none}
.vc-trophy{position:absolute;inset:0;z-index:30;overflow:hidden;background:rgba(30,16,8,.55);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);opacity:0;transition:opacity .6s;font-family:Nunito,sans-serif;color:#3b2a1c}
.vc-trophy.on{opacity:1}
.vc-rays{position:absolute;left:50%;top:150px;width:700px;height:700px;margin:-350px 0 0 -350px;background:repeating-conic-gradient(from 0deg,rgba(255,215,110,.22) 0 7deg,transparent 7deg 18deg);-webkit-mask:radial-gradient(circle,#000 10%,transparent 62%);mask:radial-gradient(circle,#000 10%,transparent 62%);animation:vcSpin 60s linear infinite}
@keyframes vcSpin{to{transform:rotate(360deg)}}
.vc-stars i{position:absolute;color:#ffe27a;text-shadow:0 0 10px rgba(255,210,90,.9);font-style:normal;animation:vcTw 2.4s ease-in-out infinite}
@keyframes vcTw{50%{opacity:.35}}
.vc-medal{position:absolute;left:50%;top:26px;width:196px;height:196px;margin-left:-98px;border-radius:50%;background:conic-gradient(#ffd24a,#fff1a8,#f0a020,#ffe17a,#e8901a,#ffd24a);box-shadow:0 0 46px rgba(255,200,80,.8),0 6px 0 #9a5a10;display:grid;place-items:center;transform:scale(0);transition:transform .7s cubic-bezier(.2,1.4,.4,1)}
.vc-trophy.on .vc-medal{transform:scale(1)}
.vc-medal>div{width:148px;height:148px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#fffaf0,#f4e6c6);display:grid;place-items:center;text-align:center;box-shadow:inset 0 3px 8px rgba(120,70,20,.3)}
.vc-medal b{display:block;font:400 50px/1 'Lilita One',sans-serif;color:#e8941c;text-shadow:0 2px 0 #8a4a0a}
.vc-medal span{display:block;font:900 11px Nunito,sans-serif;letter-spacing:3px;color:#7a5030;margin-top:5px}
.vc-h{position:absolute;left:0;right:0;top:238px;text-align:center;font:400 40px 'Lilita One',sans-serif;color:#fff4d0;text-shadow:0 3px 0 #8a4a14,0 0 18px rgba(255,190,80,.7)}
.vc-sub{position:absolute;left:0;right:0;top:287px;text-align:center;font:800 14px Nunito,sans-serif;color:#ffe9c0}
.vc-cats{position:absolute;left:50%;transform:translateX(-50%);top:314px;display:flex;gap:10px}
.vc-cat{width:70px;text-align:center;opacity:0;transform:scale(1.9);transition:opacity .25s,transform .3s cubic-bezier(.3,1.5,.5,1)}
.vc-cat.in{opacity:1;transform:scale(1)}
.vc-cat .c{position:relative;width:56px;height:56px;margin:0 auto;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f6c443 45%,#d48a16);box-shadow:inset 0 -4px 0 rgba(140,70,0,.35),0 0 14px rgba(255,200,80,.55);display:grid;place-items:center;font-size:25px;color:#6a3606}
.vc-cat .c em{position:absolute;right:-4px;bottom:-2px;width:20px;height:20px;border-radius:50%;background:#5fae3c;color:#fff;font:900 11px/20px Nunito,sans-serif;font-style:normal;box-shadow:0 2px 0 #2e6a1a}
.vc-cat small{display:block;font:800 10px/1.15 Nunito,sans-serif;color:#fff0cc;margin-top:5px}
.vc-card{position:absolute;left:50%;transform:translateX(-50%);top:404px;width:760px;display:flex;gap:9px;padding:8px 9px;border-radius:13px;background:#fbf2de;box-shadow:0 3px 0 rgba(120,80,40,.25),0 8px 18px rgba(0,0,0,.3);opacity:0;transition:opacity .5s}
.vc-card.in{opacity:1}
.vc-k{font:900 9.5px Nunito,sans-serif;letter-spacing:2px;color:#b06a1e;text-transform:uppercase;margin:1px 0 5px 3px}
.vc-row{display:flex;gap:6px}
.vc-cell{flex:1;display:flex;align-items:center;gap:6px;padding:6px 7px;border-radius:9px;background:rgba(255,255,255,.7);font:800 11.5px/1.15 Nunito,sans-serif}
.vc-cell small{display:block;font:700 10px Nunito,sans-serif;color:#8a6a4a}
.vc-cell .e{font-size:18px;width:20px;text-align:center;flex:none}
.vc-verse{position:absolute;left:0;right:0;bottom:8px;text-align:center;font:700 11px Nunito,sans-serif;color:#f6deb0;text-shadow:0 1px 3px #000}
.vc-verse b{letter-spacing:1px}
.vc-shelf{position:absolute;left:50%;top:50%;z-index:30;width:420px;transform:translate(-50%,-50%);padding:14px 16px 12px;border-radius:16px;background:#f6ead0;box-shadow:0 5px 0 rgba(120,80,40,.3),0 14px 34px rgba(0,0,0,.5);font-family:Nunito,sans-serif;color:#3b2a1c}
.vc-shelf h3{margin:0 0 8px;font:400 24px 'Lilita One',sans-serif;color:#7a4520}
.vc-shelf .wood{border-radius:10px;background:#5a3a24;padding:6px 8px 1px;box-shadow:inset 0 3px 8px rgba(0,0,0,.5)}
.vc-shelf .sh{display:flex;justify-content:space-around;align-items:flex-end;min-height:44px;border-bottom:7px solid #a8703e;margin-bottom:6px;box-shadow:0 4px 0 #3a2414}
.vc-shelf .sh span{font-size:27px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.5));cursor:default}
.vc-shelf .sh span.gold{font-size:36px;filter:sepia(1) saturate(4) hue-rotate(5deg) brightness(1.2) drop-shadow(0 0 7px #ffd24a)}
.vc-shelf .sh span.sel{outline:3px solid #f2b236;outline-offset:3px;border-radius:6px}
.vc-shelf p{margin:8px 2px 0;font:700 13px/1.35 Nunito,sans-serif;color:#5a4030;min-height:36px}
.vc-shelf .ok2{display:flex;justify-content:flex-end;gap:6px;align-items:center;margin-top:6px;font:800 12px Nunito,sans-serif;color:#7a5a3a;cursor:pointer}
.vc-shelf .ok2 i{width:22px;height:22px;border-radius:50%;background:#5fae3c;color:#fff;font:900 12px/22px Nunito,sans-serif;text-align:center;font-style:normal}
.vc-beat{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:14px;padding:8px 16px;border-radius:16px;background:rgba(251,242,222,.94);box-shadow:0 3px 0 rgba(120,80,40,.25),0 6px 14px rgba(0,0,0,.3);font:800 14px Nunito,sans-serif;color:#3b2a1c;pointer-events:auto}
.vc-beat .ring{position:relative;width:46px;height:46px}
.vc-beat .ring i{position:absolute;inset:0;border-radius:50%;border:3px solid #e8941c}
.vc-beat .ring b{position:absolute;inset:9px;border-radius:50%;background:#5fae3c;color:#fff;display:grid;place-items:center;font:900 14px Nunito,sans-serif}
.vc-beat .fb{min-width:76px;font:900 15px Nunito,sans-serif;color:#b06a1e}
.vc-beat .bar{width:120px;height:8px;border-radius:4px;background:#d8c4a0;overflow:hidden}.vc-beat .bar em{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd770,#e8981e)}
`;
    document.head.appendChild(st);
  }
  const el = (cls, html, parent) => { const d = document.createElement("div"); d.className = cls; if (html != null) d.innerHTML = html; (parent || null) && parent.appendChild(d); return d; };
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function onScreen(api, node) { api.ui.screen.insertBefore(node, api.ui.fade); return node; }

  // wait for the act / jump button, a click or a tap (ignoring presses in the first 0.5 s)
  function waitPress(api, okEl, extra) {
    return new Promise((res) => {
      const t0 = performance.now(); api.mgInput = true; Input.clear();
      let done = false;
      const fin = () => { if (done) return; done = true; api.mgInput = false; Input.clear(); if (okEl) okEl.removeEventListener("click", fin); api.ui.screen.removeEventListener("pointerdown", tap); res(); };
      const tap = () => { if (performance.now() - t0 > 500) fin(); };
      if (okEl) okEl.addEventListener("click", fin);
      api.ui.screen.addEventListener("pointerdown", tap);
      const step = () => {
        if (done || (typeof VG !== "undefined" && !VG.isRunning())) return;          // left for the menu: stop listening for buttons
        const hit = Input.pressed("act") | Input.pressed("hop") | Input.pressed("jump");
        if (extra) extra();
        if (hit && performance.now() - t0 > 500) fin(); else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // ---------------------------------------------------------------- festive music (made on the fly: frame drum, timbrel, reed flute)
  let mus = null;
  function musicStart(bpm = 112) {
    const ac = Sound.ctx && Sound.ctx(); if (!ac) return;
    musicStop();
    const out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
    const mv = Sound.musicVol ? Sound.musicVol() : 0.6, vol = Math.min(1, mv) * 0.55;          // the Music slider's own level: 0 is silent
    out.gain.linearRampToValueAtTime(vol, ac.currentTime + 1.2);
    let len = 1.2; const nb = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    const beat = 60 / bpm;
    // a lilting tune in D (D E F# G A B C# D), 2 bars of 8 eighths, played 4 ways
    const D4 = 293.66, sc = [0, 2, 4, 5, 7, 9, 11, 12, 14].map((s) => D4 * Math.pow(2, s / 12));
    const tune = [[4, 4, 5, 4, 3, 2, 3, 4], [2, 2, 3, 2, 1, 0, 1, 2], [4, 5, 6, 7, 6, 5, 4, 2], [3, 4, 3, 2, 1, 2, 0, -1]];
    function drum(t, low) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(low ? 110 : 170, t); o.frequency.exponentialRampToValueAtTime(low ? 55 : 90, t + 0.18); g.gain.setValueAtTime(low ? 0.9 : 0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3); }
    function jingle(t, lv) { const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 7200; f.Q.value = 1.4; const g = ac.createGain(); g.gain.setValueAtTime(lv, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); s.connect(f).connect(g).connect(out); s.start(t, rnd()); s.stop(t + 0.2); }
    function flute(t, f, dur) { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = "triangle"; o2.type = "sine"; o.frequency.value = f; o2.frequency.value = f * 2; const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5.2; vg.gain.value = f * 0.008; vib.connect(vg); vg.connect(o.frequency); lp.type = "lowpass"; lp.frequency.value = 2600; const g2 = ac.createGain(); g2.gain.value = 0.12; o2.connect(g2).connect(g); o.connect(g); g.connect(lp).connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.04); g.gain.setValueAtTime(0.13, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); for (const x of [o, o2, vib]) { x.start(t); x.stop(t + dur + 0.05); } }
    const m = { ac, out, t: ac.currentTime + 0.15, bar: 0, timer: 0, beat, live: true };
    const sched = () => {
      if (!m.live) return;
      while (m.t < ac.currentTime + 1.2) {
        const ph = tune[m.bar % 4];
        for (let i = 0; i < 8; i++) {
          const t = m.t + i * beat / 2;
          if (i === 0 || i === 4) drum(t, true); else if (i === 3 || i === 6) drum(t, false);
          jingle(t, i % 2 ? 0.06 : 0.13);
          const n = ph[i]; flute(t, n < 0 ? D4 * Math.pow(2, -1 / 12 * 1) * 0.94 : sc[n], beat / 2 * (i === 7 ? 1.8 : 0.95));
        }
        m.t += beat * 4; m.bar++;
      }
      m.timer = setTimeout(sched, 300);
    };
    sched(); mus = m;
    try { Sound.holdMusic(true); } catch (e) { /* */ }
    return m;
  }
  function musicStop(fade = 1.2) {
    const m = mus; if (!m) return; mus = null; m.live = false; clearTimeout(m.timer);
    const t = m.ac.currentTime; m.out.gain.cancelScheduledValues(t); m.out.gain.setValueAtTime(m.out.gain.value, t); m.out.gain.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => { try { m.out.disconnect(); } catch (e) { /* */ } }, fade * 1000 + 1500);
    try { Sound.holdMusic(false); } catch (e) { /* */ }
  }

  // ---------------------------------------------------------------- the crowd
  // a spot a person can stand on: level with the plaza, nothing solid there (the height grid marks walls high)
  function standable(api, x, z, base) {
    const g = api.maps.out.grid;
    for (const [dx, dz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const y = g.at(x + dx, z + dz); if (y > 50 || Math.abs(y - base) > 0.25) return false; }
    return true;
  }
  function people(api, n) {
    const p = api.player;
    return api.ents.filter((e) => e.kind === "npc" && e.look && e.mesh && e.mesh.visible && e.map === "out" && !e.fly && !e.ghost && e.name !== "Gabriel" && !e.held && !e.hiding)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, n);
  }
  function gather(api, cx, cz, list, r0 = 2.3) {
    const base = api.maps.out.grid.at(cx, cz), used = [];
    const crowd = [];
    let i = 0;
    for (const e of list) {
      // around the front half and sides of the ring first, so nobody stands between Mary and the camera
      let spot = null;
      for (let tries = 0; tries < 40 && !spot; tries++) {
        const k = i + tries * 0.37, a = Math.PI + (k % 9) / 9 * Math.PI * 2 * 0.86 - Math.PI * 0.86, r = r0 + (tries > 12 ? 0.8 : 0) + (i % 2) * 0.5;
        const x = cx + Math.sin(a) * r, z = cz - Math.cos(a) * r * 0.85 - 0.3;
        if (z > cz + 1.6) continue;
        if (!standable(api, x, z, base) || used.some((u) => Math.hypot(u[0] - x, u[1] - z) < 0.75)) continue;
        spot = [x, z];
      }
      i++;
      if (!spot) continue;
      used.push(spot);
      crowd.push({ e, x: e.x, z: e.z, face: e.face, update: e.update, sx: spot[0], sz: spot[1] });
    }
    for (const c of crowd) {
      const e = c.e; e.x = c.sx; e.z = c.sz; e.vx = e.vz = 0; e.speed = 0; e.nav = null;
      e.face = e.turn = Math.atan2(cx - e.x, cz - e.z); if (e.mesh) e.mesh.rotation.y = e.face;
      e.update = (en) => { en.speed = 0; en.vx = en.vz = 0; };
    }
    return crowd;
  }
  function release(crowd) {
    for (const c of crowd) {
      const e = c.e; e.x = c.x; e.z = c.z; e.face = e.turn = c.face; e.update = c.update; e.speed = 0; e.nav = null; e.cheer = 0;
      if (e.c && e.c.arms) for (const a of e.c.arms) a.rotation.set(0, 0, 0);
    }
  }
  // arms up and down to the drum: everyone a little out of step
  function cheerPose(crowd, t) {
    for (const [i, c] of crowd.entries()) {
      const e = c.e; if (!e.c || !e.c.arms) continue;
      const u = Math.max(0, Math.sin(t * 5.9 + i * 1.7));
      const up = i % 3 === 2 ? 0 : -1.2 - 1.1 * u;          // some clap instead
      if (i % 3 === 2) { const k = Math.abs(Math.sin(t * 11.8 + i)); e.c.arms[0].rotation.set(-1.25, 0, 0.55 * k); e.c.arms[1].rotation.set(-1.25, 0, -0.55 * k); }
      else { e.c.arms[0].rotation.set(up, 0, 0.25 + 0.2 * u); e.c.arms[1].rotation.set(up, 0, -0.25 - 0.2 * u); }
    }
  }

  // ---------------------------------------------------------------- doves for the evening shot
  function doves(api, cx, cz) {
    const g = new THREE.Group(), list = [], white = new THREE.MeshStandardMaterial({ color: "#fbf6ec", roughness: 0.8 }), grey = new THREE.MeshStandardMaterial({ color: "#d8d4cc", roughness: 0.8 });
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group(), clay = typeof Figures !== "undefined" ? Figures.bird(true) : null, wl = new THREE.Group(), wr = new THREE.Group();
      if (clay) { clay.setFlying(true); clay.group.scale.setScalar(1.7); b.add(clay.group); } else {          // Bobby's clay bird in flight, in white
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.36), white); b.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.12), white); head.position.set(0, 0.06, 0.22); b.add(head);
      const wm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.2), grey); wm.position.x = -0.17; wl.add(wm);
      const wm2 = wm.clone(); wm2.position.x = 0.17; wr.add(wm2);
      wl.position.set(-0.07, 0.04, 0); wr.position.set(0.07, 0.04, 0); b.add(wl, wr);
      }
      b.traverse((n) => { if (n.isMesh) n.castShadow = true; });
      const o = { b, wl, wr, clay, x: cx - 16 - i * 1.4 - rnd() * 1.5, z: cz - 3 + (i % 3) * 1.3 + rnd(), y: 6.5 + (i % 2) * 0.8, ph: rnd() * 6 };
      b.rotation.y = Math.PI / 2 - 0.15; g.add(b); list.push(o);
    }
    api.maps.out.group.add(g);
    return {
      update(dt, t) { for (const o of list) { o.x += dt * 3.1; o.z -= dt * 0.5; const f = Math.sin(t * 13 + o.ph); if (o.clay) o.clay.flap(f); o.wl.rotation.z = f * 0.9; o.wr.rotation.z = -f * 0.9; o.b.position.set(o.x, o.y + Math.sin(t * 2 + o.ph) * 0.08, o.z); } },
      remove() { g.parent && g.parent.remove(g); },
    };
  }

  // ---------------------------------------------------------------- the celebration
  async function celebrate(api) {
    busy = true; css();
    const p = api.player, scr = api.ui.screen;
    H.saveV("cel", (v) => { v.cel100 = Date.now(); v.owned = [...new Set([...(v.owned || []), "goldjar"])]; });
    if (window.Journals && Journals.refresh) try { Journals.refresh(); } catch (e) { /* */ }
    api.lock(true);
    let crowd = [], petals = null, rib = null, dv = null, lamps = [], evOn = false, was = null;
    try {
      await api.wait(500);
      await api.fade(true, 700);
      // the party happens where Mary is when it's at the plaza, or else on the open cobbles south of the well
      // (Mary stays put while she's holding something or carrying the water, so nothing she carries is left behind)
      const busyHands = !!api.held || (api.state && api.state.stage === "carry");
      const near = busyHands || (Math.hypot(p.x - PLAZA.x, p.z - PLAZA.z) < 7 && standable(api, p.x, p.z, api.maps.out.grid.at(p.x, p.z)));
      const cx = near ? p.x : PLAZA.x, cz = near ? p.z : PLAZA.z;
      p.x = cx; p.z = cz; p.vx = p.vz = 0; p.face = p.turn = 0; if (p.mesh) p.mesh.rotation.y = 0; if (p.c) p.c.turn = 0;
      crowd = gather(api, cx, cz, people(api, 11));
      scr.classList.add("vg-cine");
      await api.wait(150);
      musicStart();
      api.fade(false, 900);
      await api.wait(400);
      Sound.sfx("chime");
      // beat 1: the party
      rib = onScreen(api, el("vc-rib", `<div class="md">100%</div>Nazareth rejoices with you!`));
      petals = onScreen(api, el("vc-petals", Array.from({ length: 46 }, (_, i) => `<i class="${i % 7 === 0 ? "g" : ""}" style="left:${(rnd() * 100).toFixed(1)}%;animation-duration:${(5 + rnd() * 4).toFixed(2)}s;animation-delay:-${(rnd() * 8).toFixed(2)}s;opacity:${(0.7 + rnd() * 0.3).toFixed(2)}"></i>`).join("")));
      let t0 = api.t, popI = 0, nextPop = 0;
      const party = (dt) => { const t = api.t - t0; cheerPose(crowd, t); if (t > nextPop && crowd.length) { nextPop = t + 0.55 + rnd() * 0.5; const c = crowd[popI++ % crowd.length]; api.pop(c.e, CHEERS[(popI + (rnd() * 3 | 0)) % CHEERS.length], 2.2); } };
      const loop = () => { if (!busy || !crowd.length || !party.on) return; party(0); requestAnimationFrame(loop); };
      party.on = true; loop();
      await api.wait(3600);
      await new Promise((res) => api.say([{ ref: "Luke 15:9" }], res, { narrate: true }));
      // beat 2: evening lamps. The screen fades, the light turns to dusk, and the camera rises slowly, without any bounce.
      await api.fade(true, 800);
      party.on = false; rib.remove(); rib = null; petals.remove(); petals = null;
      for (const c of crowd) if (c.e.c && c.e.c.arms) for (const a of c.e.c.arms) a.rotation.set(0, 0, 0);
      was = H.lightName();
      api.applyLight("dusk");
      lamps = H.houseLamps(api) || []; for (const s of lamps) s.material.opacity = 0;
      const cam = { x: cx, y: p.y + 0.9, z: cz, ox: 0, oy: 9.5, oz: 11 };
      api.cine(cam);
      dv = doves(api, cx, cz);
      scr.classList.add("vc-bars");
      const dusk = onScreen(api, el("vc-dusk")); setTimeout(() => dusk.classList.add("on"), 50);
      const top = onScreen(api, el("vc-cap top", "Evening falls on a Nazareth you know by heart"));
      const bot = onScreen(api, el("vc-cap bot", `“But Mary kept all these things, and pondered them in her heart.”<b>LUKE 2:19</b>`));
      const ok = onScreen(api, el("vc-ok", "<i>A</i>Continue"));
      await api.wait(200);
      api.fade(false, 1200);
      setTimeout(() => top.classList.add("on"), 900);
      const order = lamps.map((s, i) => ({ s, d: Math.hypot(s.position.x - cx, s.position.z - cz), i })).sort((a, b) => a.d - b.d);
      const T = 11, start = performance.now();
      let last = performance.now();
      const evening = () => {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), u = Math.min(1, (now - start) / 1000 / T); last = now;
        const k = u * u * (3 - 2 * u);
        cam.oy = 9.5 + (20 - 9.5) * k; cam.oz = 11 + (18.5 - 11) * k;
        order.forEach((o, j) => { const at = 1.2 + j * (7 / Math.max(1, order.length)); o.s.material.opacity = Math.max(0, Math.min(0.9, ((now - start) / 1000 - at) * 1.5)); });
        dv.update(dt, now / 1000);
        if ((now - start) / 1000 > 4.5 && !bot.classList.contains("on")) bot.classList.add("on");
        if ((now - start) / 1000 > 5.5 && !ok.classList.contains("on")) ok.classList.add("on");
      };
      evOn = true; const evLoop = () => { if (!evOn) return; evening(); requestAnimationFrame(evLoop); }; evLoop();
      await api.wait(5600);
      await waitPress(api, ok);
      // beat 3: the trophy screen, over the evening village
      top.classList.remove("on"); bot.classList.remove("on"); ok.classList.remove("on");
      await trophy(api);
      evOn = false;
      await api.fade(true, 700);
      top.remove(); bot.remove(); ok.remove(); dusk.remove(); dv.remove(); dv = null;
      scr.classList.remove("vc-bars");
      api.cine(null);
      api.applyLight(was);
      release(crowd); crowd = [];
      placeJar(api);
      scr.classList.remove("vg-cine");
      musicStop(1.5);
      await api.wait(200);
      await api.fade(false, 800);
      api.toast("🏺", "Golden water jar", "On Mary's treasure shelf at home");
    } catch (e) {
      console.warn("celebration", e);
      if (typeof Report !== "undefined" && Report.error) try { Report.error(e, { where: "100% celebration" }); } catch (_) { /* */ }
      evOn = false; busy = false;
      try { if (was) api.applyLight(was); } catch (_) { /* */ }
      try { release(crowd); api.cine(null); scr.classList.remove("vg-cine", "vc-bars"); api.fade(false, 300); musicStop(0.5); if (rib) rib.remove(); if (petals) petals.remove(); if (dv) dv.remove(); scr.querySelectorAll(".vc-cap,.vc-ok,.vc-trophy,.vc-dusk").forEach((n) => n.remove()); } catch (_) { /* */ }
    }
    api.lock(false);
    busy = false;
    if (H.after) H.after();
  }

  function trophy(api) {
    const v = H.loadV(), c = api.completion();
    const stats = c.stats.filter((s) => s.of > 0);
    const LBL = { "Pages of the account": "Pages", "Nazareth notes": "Notes", "Red anemones": "Anemones", "Villagers greeted": "Villagers", "Keepsakes for Mary's home": "Keepsakes" };
    const ICO = { "Pages of the account": "📜" };
    const played = (() => { try { const j = Journals.active && Journals.active(); return j ? Journals.fmtPlayed(j.played) : ""; } catch (e) { return ""; } })();
    const keep = [["🏺", "Golden jar", "On your shelf"], ["👋", "Cheers", "Villagers wave"], ["🥁", "Circle dance", "At the well"], ["📖", "Gold journal", "Save cover"], ["★", "Gold star", "On the title"]];
    if (v.grand) keep.splice(1, 0, ["✨", "Festival robe", "In Items"]);
    const t = el("vc-trophy", `
      <div class="vc-rays"></div>
      <div class="vc-stars">${Array.from({ length: 34 }, () => `<i style="left:${(rnd() * 96 + 2).toFixed(1)}%;top:${(rnd() * 74 + 2).toFixed(1)}%;font-size:${(8 + rnd() * 12) | 0}px;animation-delay:-${(rnd() * 2.4).toFixed(2)}s">${rnd() < 0.5 ? "✦" : "★"}</i>`).join("")}</div>
      <div class="vc-medal"><div><div><b>100%</b><span>NAZARETH</span></div></div></div>
      <div class="vc-h">Nazareth Champion</div>
      <div class="vc-sub">You found every page, note, flower, keepsake and badge!</div>
      <div class="vc-cats">${stats.map((s) => `<div class="vc-cat"><div class="c">${esc(ICO[s.label] || s.icon)}<em>✓</em></div><small>${esc(LBL[s.label] || s.label)}</small></div>`).join("")}</div>
      <div class="vc-card">
        <div style="flex:.9"><div class="vc-k">Your day</div><div class="vc-row">
          ${played ? `<div class="vc-cell" style="flex-direction:column;align-items:flex-start;gap:1px"><small>Time</small>${esc(played)}</div>` : ""}
          <div class="vc-cell" style="flex-direction:column;align-items:flex-start;gap:1px"><small>Coins</small>◉ ${api.coins()}</div></div></div>
        <div style="flex:2.8"><div class="vc-k">Yours to keep</div><div class="vc-row">
          ${keep.map(([e, a, b]) => `<div class="vc-cell"><span class="e">${e}</span><div>${a}<small>${b}</small></div></div>`).join("")}</div></div>
      </div>
      <div class="vc-ok" style="z-index:31"><i>A</i>Continue</div>
      <div class="vc-verse">“Well done, thou good and faithful servant: thou hast been faithful over a few things...” <b>MATTHEW 25:21</b></div>`);
    api.ui.screen.appendChild(t);
    return new Promise((res) => {
      requestAnimationFrame(() => t.classList.add("on"));
      setTimeout(() => { try { Sound.sfx("chime"); } catch (e) { /* */ } }, 300);
      const cats = [...t.querySelectorAll(".vc-cat")];
      cats.forEach((n, i) => setTimeout(() => { n.classList.add("in"); try { Sound.sfx(i === cats.length - 1 ? "chime" : "catch"); } catch (e) { /* */ } }, 1100 + i * 380));
      const after = 1100 + cats.length * 380 + 300;
      setTimeout(() => { t.querySelector(".vc-card").classList.add("in"); t.querySelector(".vc-ok").classList.add("on"); }, after);
      setTimeout(() => waitPress(api, t.querySelector(".vc-ok")).then(() => { t.classList.remove("on"); setTimeout(() => { t.remove(); res(); }, 600); }), after);
    });
  }

  // ---------------------------------------------------------------- rewards that stay
  // the golden jar on Mary's treasure shelf (the household's own clay pot, glazed gold), with a soft glow
  const JAR = { x: 6.3, z: 1.55 };
  function placeJar(api) {
    const room = api.maps.mary; if (!room || !H.loadV().cel100) return;
    if (jar && jar.parent) jar.parent.remove(jar);
    const g = new THREE.Group();
    const pot = H.potMesh(1.0, "#e8b13a");
    // glazed gold: the same gold clay as Gabriel's halo, with a little shine
    const goldTex = typeof VG !== "undefined" && VG.clayTex ? VG.clayTex("gold") : null;
    const gm = new THREE.MeshStandardMaterial({ map: goldTex, color: goldTex ? 0xffffff : 0xf2c24a, metalness: 0.45, roughness: 0.38, emissive: new THREE.Color("#5a3800"), emissiveIntensity: 0.55 });
    pot.traverse((n) => { if (n.isMesh) { n.material = gm; n.castShadow = true; } });
    g.add(pot);
    const glow = H.glowSprite(1.7, "255,214,120", 0.75); glow.position.y = 0.6; g.add(glow);
    const y = room.grid.maxAt(JAR.x, JAR.z, 0.2);
    g.position.set(JAR.x, y < 50 ? Math.max(0, y) : 0, JAR.z);
    room.group.add(g); jar = g;
    room.spots = room.spots.filter((s) => !s.cheer);
    room.spots.push({ cheer: true, x: JAR.x, z: JAR.z + 0.6, r: 1.3, prio: 1.4, label: () => "Mary's treasures", act: () => shelf(api) });
  }
  function shelf(api) {
    css();
    const list = (H.items ? H.items(api) : []).filter((it) => it.have && it.name !== "Golden water jar");
    const gold = { icon: "🏺", name: "Golden water jar", desc: "For finding everything in Nazareth. The whole village came out to rejoice with you.", gold: true };
    const all = [gold, ...list.map((it) => ({ icon: it.icon, name: it.name, desc: it.desc }))];
    const rows = []; for (let i = 0; i < all.length; i += 5) rows.push(all.slice(i, i + 5));
    const box = el("vc-shelf", `<h3>Mary's treasure shelf</h3><div class="wood">${rows.map((r, ri) => `<div class="sh">${r.map((it, j) => `<span data-i="${ri * 5 + j}" class="${it.gold ? "gold" : ""}">${esc(it.icon)}</span>`).join("")}</div>`).join("")}</div><p></p><div class="ok2"><i>A</i>Close</div>`);
    api.ui.screen.appendChild(box);
    let sel = 0; const spans = [...box.querySelectorAll(".sh span")], info = box.querySelector("p");
    const show = () => { spans.forEach((s, i) => s.classList.toggle("sel", i === sel)); const it = all[sel]; info.innerHTML = `<b>${esc(it.name)}</b><br>${esc(it.desc || "")}`; };
    spans.forEach((s, i) => s.addEventListener("pointerenter", () => { sel = i; show(); }));
    show();
    api.lock(true); Sound.sfx("select");
    let la = 0;
    waitPress(api, box.querySelector(".ok2"), () => {
      const ax = Input.axis ? Input.axis() : null, x = ax ? ax.x : 0, now = performance.now();
      if (Math.abs(x) > 0.5 && now - la > 220) { la = now; sel = (sel + (x > 0 ? 1 : -1) + all.length) % all.length; show(); }
      if (Math.abs(x) < 0.3) la = 0;
    }).then(() => { box.remove(); api.lock(false); });
  }

  // villagers call out as Mary passes (a few at a time, each one now and then)
  function waves(dt, api) {
    if (api.cur.id !== "out" || api.locked() || dance) return;
    waveT -= dt; if (waveT > 0) return; waveT = 0.6;
    const p = api.player, now = api.t;
    for (const e of api.ents) {
      if (e.kind !== "npc" || !e.look || e.map !== "out" || !e.mesh || !e.mesh.visible || e.fly || e.ghost) continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > 2.6 || d < 0.6) continue;
      const key = e.spawnKey || e.name; if (now - (waved.get(key) || -999) < 75) continue;
      if (rnd() > 0.45) continue;
      waved.set(key, now);
      api.pop(e, WAVES[(rnd() * WAVES.length) | 0], 2.4);
      if (e.c && e.c.arms) { const a = e.c.arms[1]; a.rotation.set(-2.6, 0, -0.3); setTimeout(() => a.rotation.set(0, 0, 0), 1300); }
      return;
    }
  }

  // ---------------------------------------------------------------- the circle dance at the well (press on the beat)
  const DANCE = { x: 48, z: 43.4, r: 2.7 }, BEATS = 24, BPM = 112;
  let lastDance = null;          // the last finished dance: { hits, beats } (js/vg-games.js reads it)
  async function startDance(api, o = {}) {
    if (dance || busy) return;
    lastDance = null;
    css();
    const p = api.player;
    api.lock(true);
    try {
    await api.fade(true, 600);
    const list = people(api, 5);
    const crowd = gather(api, DANCE.x, DANCE.z, list, DANCE.r);
    // everyone (Mary too) on one ring, evenly spaced
    const ring = [p, ...crowd.map((c) => c.e)], n = ring.length;
    const base = api.maps.out.grid.at(DANCE.x, DANCE.z);
    if (!ring.every((e, i) => standable(api, DANCE.x + Math.sin(i / n * 6.283) * DANCE.r, DANCE.z + Math.cos(i / n * 6.283) * DANCE.r * 0.85, base))) { /* the plaza is open: this is only a guard */ }
    const d = { crowd, ring, n, a: 0, hits: 0, combo: 0, best: 0, beat0: null, p0: Infinity, spb: 60 / BPM, i: 0, judged: -1, quiet: !!o.quiet };
    p.vx = p.vz = 0;
    const ui = onScreen(api, el("vc-beat", `<div class="ring"><i></i><b>${esc((Input.glyph && Input.glyph("act")) || "A")}</b></div><div><div>Clap on the beat!</div><div class="bar"><em></em></div></div><div class="fb"></div>`));
    d.ui = ui; d.ringEl = ui.querySelector(".ring i"); d.fb = ui.querySelector(".fb"); d.bar = ui.querySelector(".bar em");
    dance = d;
    placeRing(api);
    await api.wait(150);
    await api.fade(false, 700);
    api.mgInput = true; Input.clear();
    const m = musicStart(BPM);
    d.beat0 = m ? m.t : null; d.ac = m ? m.ac : null; d.spb = 60 / BPM; d.p0 = performance.now() + 600;
    d.tap = () => judge(api);
    ui.addEventListener("pointerdown", d.tap); api.ui.screen.addEventListener("pointerdown", d.tap);
    } catch (e) {
      console.warn("dance", e); if (typeof Report !== "undefined" && Report.error) try { Report.error(e, { where: "circle dance" }); } catch (_) { /* */ }
      if (dance) { release(dance.crowd); if (dance.ui) dance.ui.remove(); dance = null; }
      musicStop(0.3); api.mgInput = false; api.ui.fade.classList.remove("on"); api.lock(false);
    }
  }
  function placeRing(api) {
    const d = dance; if (!d) return;
    d.ring.forEach((e, i) => {
      const a = d.a + i / d.n * Math.PI * 2;
      e.x = DANCE.x + Math.sin(a) * DANCE.r; e.z = DANCE.z + Math.cos(a) * DANCE.r * 0.85;
      // facing the way they step round the circle
      e.face = e.turn = a + Math.PI / 2; if (e.mesh) e.mesh.rotation.y = e.face; if (e.c) e.c.turn = e.face;
    });
  }
  // the beat follows the music's own clock; with the sound off it follows the page clock
  // (and if the sound falls asleep mid-dance, so the dance can always finish)
  function nowBeat(d) {
    if (d.ac) {
      const c = d.ac.currentTime, n = performance.now();
      if (c !== d.seen) { d.seen = c; d.seenAt = n; } else if (n - d.seenAt > 1500) { const b = (c - d.beat0) / d.spb; d.ac = null; d.p0 = n - b * d.spb * 1000; }
    }
    if (d.ac && d.beat0 != null) return (d.ac.currentTime - d.beat0) / d.spb; return (performance.now() - d.p0) / 1000 / d.spb;
  }
  function judge(api) {
    const d = dance; if (!d) return;
    const b = nowBeat(d); if (!isFinite(b) || b < -0.4) return;
    const k = Math.round(b), off = Math.abs(b - k) * d.spb;
    if (k === d.judged) return;
    if (off < 0.11) { d.judged = k; d.hits++; d.combo++; d.best = Math.max(d.best, d.combo); d.fb.textContent = off < 0.06 ? "Perfect!" : "Good!"; Sound.sfx("tap"); }
    else { d.combo = 0; d.fb.textContent = "Miss"; }
  }
  function danceUpdate(dt, api) {
    const d = dance; if (!d || d.ending) return;
    const b = nowBeat(d);
    if (Input.pressed("act") | Input.pressed("hop") | Input.pressed("jump")) judge(api);
    if (!isFinite(b)) return;
    // the circle steps round slowly, everyone's arms swinging with the beat
    d.a += dt * 0.35; placeRing(api);
    const ph = b - Math.floor(b);
    for (const [i, e] of d.ring.entries()) { e.speed = 0.35; if (e.c && e.c.arms && e !== api.player) { const s = Math.sin((b + (i % 2) * 0.5) * Math.PI); e.c.arms[0].rotation.set(-0.6 - 0.5 * s, 0, 0.4); e.c.arms[1].rotation.set(-0.6 + 0.5 * s, 0, -0.4); } }
    const sc = 1 + 0.9 * (1 - ph); d.ringEl.style.transform = `scale(${sc.toFixed(3)})`; d.ringEl.style.opacity = (0.35 + 0.65 * ph).toFixed(2);
    d.bar.style.width = Math.min(100, Math.max(0, b / BEATS * 100)).toFixed(1) + "%";
    if (b > BEATS + 0.5) endDance(api);
  }
  async function endDance(api) {
    const d = dance; if (!d || d.ending) return;
    d.ending = true; lastDance = { hits: d.hits, beats: BEATS };
    musicStop(1.0);
    d.ui.removeEventListener("pointerdown", d.tap); api.ui.screen.removeEventListener("pointerdown", d.tap);
    api.mgInput = false;
    const stars = d.hits >= BEATS * 0.8 ? 3 : d.hits >= BEATS * 0.5 ? 2 : 1;
    const best = Math.max(d.hits, H.loadV().danceBest || 0); H.saveV("dance", (v) => { v.danceBest = best; });
    await api.wait(700);
    await api.fade(true, 600);
    d.ui.remove();
    for (const e of d.ring) e.speed = 0;
    release(d.crowd);
    const p = api.player; p.x = DANCE.x; p.z = DANCE.z + 1.2; p.face = p.turn = 0; if (p.mesh) p.mesh.rotation.y = 0;
    dance = null;
    await api.wait(150);
    await api.fade(false, 700);
    api.lock(false);
    if (!d.quiet) api.result(stars === 3 ? "What a dance!" : stars === 2 ? "Lovely dancing!" : "Round and round!", `${d.hits} of ${BEATS} claps on the beat · best ${best}`, stars);
  }

  // ---------------------------------------------------------------- hooks
  function install(api, helpers) {
    H = helpers; css(); dance = null; busy = false; chk = 1.5; waved.clear();
    if (!H.loadV().cel100) return;
    placeJar(api);
    addDanceSpot(api);
  }
  function addDanceSpot(api) {
    const out = api.maps.out; out.spots = out.spots.filter((s) => !s.cheerDance);
    out.spots.push({ cheerDance: true, x: DANCE.x, z: DANCE.z + 0.2, r: 1.0, prio: 1.6, label: () => "Join the circle dance", act: () => startDance(api) });
  }
  function update(dt, api) {
    if (!H || api.player.name !== "Mary") return;
    if (dance) { danceUpdate(dt, api); return; }
    if (busy) return;
    const v = H.loadV();
    if (v.cel100) { waves(dt, api); return; }
    chk -= dt; if (chk > 0) return; chk = 1;
    if (api.locked() || api.cur.id !== "out" || api.player.move) return;
    let c = null; try { c = api.completion(); } catch (e) { return; }
    if (c && c.pct >= 100) celebrate(api).then(() => addDanceSpot(api));
  }
  function teardown() { if (dance) { try { musicStop(0.2); dance.ui.remove(); } catch (e) { /* */ } dance = null; } musicStop(0.2); busy = false; jar = null; }
  return { install, update, teardown, dancing: () => !!dance, lastDance: () => lastDance, busy: () => busy, celebrate, trophy, shelf, startDance };
})();
