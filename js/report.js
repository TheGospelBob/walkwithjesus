// Crash and bug reports (Sentry, free plan). Bobby, 2026-12-10.
//
// What is sent, and only this: errors and crashes in the game's own code, the 3D view failing
// (WebGL context lost), a long stretch below 25 fps at the lowest quality, and reports the player
// sends from "Report a problem". Each carries the build, browser, screen size, input device,
// graphics chip, fps, language, time zone, recent activity (buttons pressed, files loaded) and where in
// the game it happened. Never a name, email or save data. No visit records: Sentry's own session pings and
// "dropped report" counts are switched off, because they ignore the player's choice (Bobby, 2026-12-28).
// Automatic reports are off when the browser asks not to be tracked (Do Not Track / Global Privacy
// Control) or when the player turns them off in Options > Play. A report the player sends by hand
// always goes, since they asked for it.
//
// Claude reads them with the Sentry CLI: sentry issue list gospelbob-studios/walk-with-jesus
const Report = (() => {
  const DSN = "https://de9cb434fbe9bde5d86b275a3f88c1a2@o4512578842263552.ingest.us.sentry.io/4512578910420992";
  const MAX_EVENTS = 25;                     // per page load, so one broken frame loop can't flood the free plan
  const build = window.WWJ_BUILD || "dev";
  const dnt = navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.msDoNotTrack === "1" || navigator.globalPrivacyControl === true;
  // nothing automatic is sent before the player has accepted the privacy policy (js/privacy.js; the other chapters read its note)
  function accepted() {
    if (window.Privacy) return Privacy.accepted();
    for (const s of ["localStorage", "sessionStorage"]) try { if (window[s].getItem("wwj.privacy")) return true; } catch (_) { /* storage off */ }
    return false;
  }
  const autoOn = () => !dnt && accepted() && (typeof Settings === "undefined" || Settings.get("reports") !== "off");
  let ready = false, sent = 0;
  const seen = new Set();                    // error messages already sent this page load
  const providers = [];

  function init() {
    if (ready || !window.Sentry) return ready;
    const local = !/github\.io$/.test(location.hostname);
    Sentry.init({
      dsn: DSN,
      release: "walkwithjesus@" + build,
      environment: local ? "local" : "production",
      sendDefaultPii: false,
      sendClientReports: false,
      integrations: (list) => list.filter((i) => i.name !== "BrowserSession"),
      allowUrls: [location.origin],
      ignoreErrors: ["ResizeObserver loop", "Non-Error promise rejection captured", /^Script error\.?$/],
      maxBreadcrumbs: 40,
      // a journey code opens someone's saves: no address of a cloud save and no press on a code screen may go into a report
      beforeBreadcrumb(b, hint) {
        if (/firestore/.test((b.data && b.data.url) || "")) return null;
        const t = hint && hint.event && hint.event.target; if (t && t.closest && t.closest("#cl-card, #cl-enter, #cl-page")) return null;
        return /cl-(slot|pick|code|tile)|data-c=/.test(b.message || "") ? null : b;
      },
      beforeSend(event, hint) {
        const isFeedback = event.type === "feedback";
        if (!isFeedback && !autoOn()) return null;
        if (++sent > MAX_EVENTS) return null;
        if (!isFeedback) {
          const ex = hint && hint.originalException, key = String((ex && ex.message) || ex || event.message || "");
          if (key && seen.has(key)) return null;
          if (key) seen.add(key);
        }
        delete event.user;                     // no personal data, ever
        event.contexts = Object.assign({}, event.contexts, { game: gameContext() });
        return event;
      },
    });
    Sentry.setTag("build", build);
    Sentry.setTag("dnt", dnt ? "yes" : "no");
    ready = true;
    return true;
  }

  function gameContext() {
    const c = { build, screen: visibleScreen(), viewport: `${innerWidth}x${innerHeight}@${devicePixelRatio || 1}`, standalone: !!(navigator.standalone || (matchMedia && matchMedia("(display-mode: standalone)").matches)) };
    try { if (typeof Input !== "undefined" && Input.device) c.input = Input.device(); } catch (_) {}
    try { const p = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; if (p.length) c.gamepads = p.map((g) => g.id).join(" | ").slice(0, 200); } catch (_) {}
    c.touch = "ontouchstart" in window;
    for (const f of providers) { try { Object.assign(c, f()); } catch (_) {} }
    return c;
  }
  function visibleScreen() {
    const s = [...document.querySelectorAll("#stage > section.screen, #stage > .screen")].filter((e) => !e.hidden && e.offsetParent !== null);
    return s.map((e) => e.id).join(",") || "unknown";
  }

  // ---- automatic reports
  function error(err, extra) {
    if (!autoOn() || !init()) return;
    Sentry.withScope((scope) => { if (extra) scope.setExtras(extra); scope.setTag("caught", "yes"); Sentry.captureException(err); });
  }
  function message(text, level, extra) {
    if (!autoOn() || !init()) return;
    const key = "msg:" + text;
    if (seen.has(key)) return;
    seen.add(key);
    Sentry.withScope((scope) => { if (extra) scope.setExtras(extra); Sentry.captureMessage(text, level || "warning"); });
  }
  // The 3D view died (the browser took the graphics card back): the game shows nothing until reload
  window.addEventListener("webglcontextlost", (e) => message("WebGL context lost", "error", { canvas: (e.target && e.target.id) || "?" }), true);
  // Called by the village every half second with its frame rate
  let slow = 0;
  function fps(v, level, levels) {
    if (v < 25 && level >= levels - 1) { if (++slow === 20) message("Low frame rate (under 25 fps for 10 s at the lowest quality)", "warning", { fps: Math.round(v) }); }
    else slow = 0;
  }

  // ---- Report a problem (the pause menu and Options)
  const KINDS = [["stuck", "I'm stuck"], ["graphics", "Looks wrong"], ["slow", "Slow or choppy"], ["controls", "Controls"], ["sound", "Sound"], ["words", "Words or verses"], ["other", "Something else"]];
  let ui = null, snapFn = null, shotErr = null, shot = null, kind = null, back = null, withShot = true;
  function build_() {
    if (ui) return ui;
    const st = document.createElement("style");
    st.textContent = `
#wwj-report{position:absolute;left:50%;top:50%;z-index:60;transform:translate(-50%,-50%);width:640px;max-width:96%;padding:20px 26px 22px;border-radius:18px;color:#3b2a1c;text-align:center;
 background:linear-gradient(180deg,#fbf2de,#ecdcbc);box-shadow:inset 0 -6px 0 rgba(120,80,40,.25),0 10px 28px rgba(0,0,0,.5),0 0 0 100vmax rgba(20,12,6,.45)}
#wwj-report[hidden]{display:none}
#wwj-report h2{margin:0 0 4px;font:400 30px/1.1 "Lilita One",Nunito,sans-serif;color:#e0901a;-webkit-text-stroke:1.2px #6a3a12;paint-order:stroke fill;text-shadow:0 3px 0 #8a4c0c}
#wwj-report p{margin:0 0 12px;font:700 16px/1.35 Nunito,sans-serif;color:#5a4028}
#wwj-report .k{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:12px}
#wwj-report button{height:46px;padding:0 15px 3px;border:0;border-radius:11px;cursor:pointer;color:#3b2a1c;font:900 16px Nunito,sans-serif;
 background:linear-gradient(180deg,#fbf2de,#ead6b0);box-shadow:inset 0 -5px 0 rgba(120,80,40,.3),inset 0 3px 0 rgba(255,255,255,.85),0 4px 9px rgba(40,20,5,.35);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#wwj-report button.on{background:linear-gradient(180deg,#ffdd7a,#f0a828)}
#wwj-report button:active{transform:translateY(2px) scale(.97)}
#wwj-report button:focus{outline:none}body.nav-pad #wwj-report button:focus,#wwj-report button:focus-visible{outline:4px solid #fff3cc;outline-offset:2px}
#wwj-report textarea{display:block;box-sizing:border-box;width:100%;height:78px;margin:0 0 10px;padding:9px 11px;border:2px solid rgba(120,80,40,.3);border-radius:10px;background:#fffaf0;color:#3b2a1c;font:700 16px/1.3 Nunito,sans-serif;resize:none}
#wwj-report .shot{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:10px;font:800 15px Nunito,sans-serif;color:#5a4028}
#wwj-report .shot img{height:54px;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.35)}
#wwj-report .row{display:flex;justify-content:center;gap:16px;margin-top:6px}
#wwj-report .row button{height:56px;min-width:150px;font-size:19px}
#wwj-report #wr-send{background:linear-gradient(180deg,#ffdd7a,#f0a828)}
#wwj-report .fine{margin:10px 0 0;font:700 13px/1.3 Nunito,sans-serif;color:#6b4527}#wwj-report .fine a{color:#8f3512;display:inline-block;padding:4px}#wwj-report .fine a:focus-visible{outline:3px solid #8a4a14}
#wwj-report .done{font:900 20px Nunito,sans-serif;color:#3b6a1c;margin:16px 0}
#wwj-report #wr-type{display:none;margin:-4px auto 10px}#wwj-report.pad #wr-type{display:block}
#wr-kb{display:grid;grid-template-columns:repeat(10,1fr);gap:5px;margin:0 0 6px}#wr-kb[hidden]{display:none}
#wwj-report #wr-kb button{height:38px;padding:0 0 3px;font-size:17px;min-width:0}
#wwj-report #wr-kb .wide{grid-column:span 4}#wwj-report #wr-kb .mid{grid-column:span 3}
#wwj-report.kb #wr-kinds,#wwj-report.kb #wr-shotrow,#wwj-report.kb .fine,#wwj-report.kb #wr-form>p,#wwj-report.kb #wr-form>h2,#wwj-report.kb .row,#wwj-report.kb #wr-type{display:none!important}
#wwj-report.kb textarea{height:56px}`;
    document.head.appendChild(st);
    const d = document.createElement("div");
    d.id = "wwj-report"; d.className = "panel"; d.hidden = true; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Report a problem");
    d.innerHTML = `<div id="wr-form"><h2>Report a problem</h2><p>What went wrong? Pick one, and add a few words if you like.</p>
<div class="k" id="wr-kinds">${KINDS.map(([k, t]) => `<button type="button" data-k="${k}">${t}</button>`).join("")}</div>
<textarea id="wr-note" maxlength="500" placeholder="What happened? (optional)"></textarea>
<button type="button" id="wr-type">🎮 Type a note with the controller</button>
<div id="wr-kb" hidden>${["qwertyuiop", "asdfghjkl'", "zxcvbnm,.?"].map((r) => [...r].map((c) => `<button type="button" data-c="${c}">${c.toUpperCase()}</button>`).join("")).join("")}<button type="button" data-c=" " class="wide">Space</button><button type="button" data-c="del" class="mid">⌫ Delete</button><button type="button" data-c="done" class="mid">Done ✓</button></div>
<div class="shot" id="wr-shotrow"><img id="wr-img" alt=""><button type="button" id="wr-shot" class="on">Send this picture</button></div>
<div class="row"><button type="button" id="wr-cancel">Cancel</button><button type="button" id="wr-send">Send</button></div>
<div class="fine">Please don't write your name or other personal details. <a id="wr-privacy" href="${window.WWJ_HOME || ""}privacy/" target="_blank" rel="noopener">Privacy Policy</a></div></div>
<div id="wr-done" hidden><h2>Thank you!</h2><div class="done" id="wr-done-t">Your report was sent.</div><div class="row"><button type="button" id="wr-ok">OK</button></div></div>`;
    (document.getElementById("stage") || document.body).appendChild(d);
    const q = (id) => d.querySelector("#" + id);
    ui = { d, form: q("wr-form"), done: q("wr-done"), doneT: q("wr-done-t"), note: q("wr-note"), img: q("wr-img"), shotRow: q("wr-shotrow"), shotBtn: q("wr-shot"), send: q("wr-send") };
    d.querySelectorAll("#wr-kinds button").forEach((b) => (b.onclick = () => {
      kind = b.dataset.k; d.querySelectorAll("#wr-kinds button").forEach((x) => x.classList.toggle("on", x === b)); sfx("move");
    }));
    ui.shotBtn.onclick = () => { withShot = !withShot; ui.shotBtn.classList.toggle("on", withShot); ui.shotBtn.textContent = withShot ? "Send this picture" : "No picture"; ui.img.style.opacity = withShot ? 1 : 0.3; sfx("move"); };
    // Bobby 2026-12-15: a controller couldn't get into the note box (and iOS only opens its keyboard for a touch),
    // so the controller gets its own keyboard: D-pad to a key, A types it, Done (or B) goes back to Send
    const kb = q("wr-kb");
    const kbOpen = (on) => { kb.hidden = !on; d.classList.toggle("kb", on); setTimeout(() => { const b = on ? kb.querySelector('[data-c="q"]') : ui.send; if (b) b.focus(); }, 20); };
    ui.kbOpen = kbOpen; ui.kb = kb;
    q("wr-type").onclick = () => { sfx("select"); kbOpen(true); };
    kb.querySelectorAll("button").forEach((b) => (b.onclick = () => {
      const c = b.dataset.c, t = ui.note.value;
      if (c === "done") { sfx("select"); kbOpen(false); return; }
      if (c === "del") { ui.note.value = t.slice(0, -1); sfx("back"); return; }
      if (t.length >= 500 || (c === " " && (!t || t.endsWith(" ")))) return;
      const cap = !t.trim() || /[.?!]\s*$/.test(t);          // a capital to start each sentence
      ui.note.value = t + (cap ? c.toUpperCase() : c); ui.note.scrollTop = ui.note.scrollHeight; sfx("move");
    }));
    q("wr-cancel").onclick = () => close();
    q("wr-ok").onclick = () => close();
    q("wr-privacy").onclick = (e) => { if (window.Privacy) { e.preventDefault(); Privacy.open(); } };   // the other chapters open the page
    ui.send.onclick = submit;
    // B on a controller and Esc close this before anything under it sees the key
    window.addEventListener("keydown", (e) => { if (!d.hidden && e.key === "Escape") { e.stopImmediatePropagation(); e.preventDefault(); if (!kb.hidden) kbOpen(false); else close(); } }, true);
    // typing a note must not move the player or page the menu
    ui.note.addEventListener("keydown", (e) => { if (e.key !== "Escape") e.stopPropagation(); });
    return ui;
  }
  function sfx(n) { try { if (typeof Sound !== "undefined" && Sound.sfx) Sound.sfx(n); } catch (_) {} }

  // open({ snap: () => dataURL, onClose }) : snap is called right away, so the picture is the game as it was
  function open(o) {
    o = o || {};
    build_();
    back = o.onClose || null; kind = null; withShot = true; shot = null;
    shotErr = null;
    try { shot = o.snap ? o.snap() : (snapFn ? snapFn() : null); if (o.snap || snapFn) { if (!shot) shotErr = "empty"; else if (shot.length < 2000) { shotErr = "blank"; } } } catch (e) { shot = null; shotErr = "error: " + String((e && e.message) || e).slice(0, 60); }
    if (shot) shrink(shot).then((s) => { shot = s; ui.img.src = s; });
    ui.shotRow.hidden = !shot; ui.img.removeAttribute("src"); ui.img.style.opacity = 1; ui.shotBtn.classList.add("on"); ui.shotBtn.textContent = "Send this picture";
    ui.note.value = ""; ui.d.querySelectorAll("#wr-kinds button").forEach((x) => x.classList.remove("on"));
    ui.form.hidden = false; ui.done.hidden = true; ui.send.disabled = false; ui.d.hidden = false; ui.kb.hidden = true; ui.d.classList.remove("kb");
    { let pad = false; try { pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].some((g) => g && g.connected); } catch (_) {} ui.d.classList.toggle("pad", pad); }
    sfx("select");
    setTimeout(() => { const b = ui.d.querySelector("#wr-kinds button"); if (b) b.focus(); }, 30);
  }
  function isOpen() { return !!ui && !ui.d.hidden; }
  function close() {
    if (!ui || ui.d.hidden) return;
    ui.d.hidden = true;
    try { if (typeof Input !== "undefined" && Input.clear) Input.clear(); } catch (_) {}
    const f = back; back = null; if (f) f();
  }
  // a smaller JPEG (at most 960 wide) so the upload is quick on a phone
  function shrink(url) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => { try { const s = Math.min(1, 960 / im.width), c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.72)); } catch (_) { res(url); } };
      im.onerror = () => res(null);
      im.src = url;
    });
  }
  function bytes(dataUrl) {
    const b = atob(dataUrl.split(",")[1]), a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  async function submit() {
    const label = (KINDS.find((k) => k[0] === kind) || [null, "Problem"])[1];
    const note = ui.note.value.trim().slice(0, 500);
    ui.send.disabled = true;
    let ok = false;
    try {
      if (init()) {
        const hint = {};
        if (withShot && shot) hint.attachments = [{ filename: "screenshot.jpg", data: bytes(shot), contentType: "image/jpeg" }];
        Sentry.withScope((scope) => {
          scope.setTag("report", kind || "unsorted");
          // feedback skips beforeSend, so the game details (map, fps, quality, input) go on here
          scope.setContext("game", gameContext());
          scope.setTag("shot", !withShot ? "declined" : shot ? "yes" : (shotErr || "none"));
          Sentry.captureFeedback({ message: `[${label}] ${note || "(no note)"}`, source: "pause-menu" }, hint);
        });
        ok = await Sentry.flush(4000);
      }
    } catch (_) { ok = false; }
    ui.form.hidden = true; ui.done.hidden = false;
    ui.doneT.textContent = ok ? "Your report was sent." : "It couldn't be sent right now (no connection, or a blocker in the browser). Please try again later.";
    setTimeout(() => { const b = ui.d.querySelector("#wr-ok"); if (b) b.focus(); }, 30);
  }

  if (!dnt) init();          // Options can turn automatic reports on and off without a reload (beforeSend checks)
  return { init, error, message, fps, open, close, isOpen, provide: (f) => providers.push(f), snapper: (f) => (snapFn = f), dnt, autoOn };
})();
window.Report = Report;
