// Privacy policy (Bobby, 2026-12-29): players accept it before they play. The policy itself is one page, privacy/index.html;
// the card here shows that same text, so there is only one copy to keep right.
// - Loads before every other script in index.html. Until the player accepts, nothing behind the card hears a key or a button,
//   js/studio-intro.js and js/logo-loader.js wait, and js/report.js sends no crash reports.
// - The answer is kept on the device (wwj.privacy = VERSION). The other chapters' pages send anyone without it back here.
// - VERSION: change it (with the date on the page) when players should be asked again.
// - Privacy.open() shows the policy to read again (chapter select, Options, Report a problem).
(() => {
  const VERSION = "2026-12-30", KEY = "wwj.privacy", PAGE = "privacy/";
  const read = (s) => { try { return window[s].getItem(KEY); } catch (_) { return null; } };
  let ok = read("localStorage") === VERSION || read("sessionStorage") === VERSION;
  let finish; const done = new Promise((r) => { finish = r; });
  let el = null, asking = false, reading = false, back = null, loaded = false;

  function build() {
    el = document.createElement("div");
    el.id = "wwj-privacy"; el.hidden = true;
    el.innerHTML = `<div class="pv-card" role="dialog" aria-modal="true" aria-labelledby="pv-h">
      <div class="pv-ask"><h2 id="pv-h">Before you play</h2>
        <p>Your progress is saved on this device, and online only if you turn on cloud saves. If something breaks, the game sends us a crash report without your name or email. You can turn that off in Options.</p>
        <p><b>Under 13?</b> Ask a parent or guardian to read the policy and accept it for you.</p>
        <div class="pv-row"><button type="button" class="pv-read">Read the Privacy Policy</button><button type="button" class="pv-yes">Accept and play</button></div>
        <p class="pv-fine">By choosing Accept, you agree to the Privacy Policy. If you don't agree, please close this page.</p></div>
      <div class="pv-text" hidden><div class="pv-scroll" tabindex="0" role="document" aria-label="Privacy Policy"></div>
        <div class="pv-row"><button type="button" class="pv-back">Back</button><button type="button" class="pv-yes">Accept and play</button></div></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.matches(".pv-yes")) accept(); else if (b.matches(".pv-read")) text(true); else leave();
    });
  }
  const q = (s) => el.querySelector(s);
  const scroller = () => q(".pv-scroll");
  const buttons = () => [...el.querySelectorAll("button")].filter((b) => b.offsetParent !== null);
  const focus = (b) => { if (b) b.focus({ preventScroll: true }); };

  async function fill() {
    if (loaded) return;
    const s = scroller();
    s.innerHTML = "<p>Loading the policy…</p>";
    try {
      const r = await fetch(PAGE + "?v=" + VERSION); if (!r.ok) throw new Error(r.status);
      const main = new DOMParser().parseFromString(await r.text(), "text/html").querySelector("main");
      if (!main) throw new Error("no policy");
      s.replaceChildren(...[...main.childNodes].map((n) => document.importNode(n, true)));
      s.querySelectorAll("a").forEach((a) => { if (!/^mailto:/.test(a.getAttribute("href"))) { a.target = "_blank"; a.rel = "noopener"; } });
      loaded = true;
    } catch (_) {
      s.innerHTML = `<p>The policy couldn't load here. <a href="${PAGE}" target="_blank" rel="noopener">Open it in a new tab</a>, or go back and try again.</p>`;
    }
  }
  function text(on) {
    reading = on; q(".pv-ask").hidden = on; q(".pv-text").hidden = !on;
    el.querySelectorAll(".pv-text .pv-yes").forEach((b) => { b.hidden = !asking; });
    q(".pv-back").textContent = asking ? "Back" : "Close";
    if (on) { fill(); scroller().scrollTop = 0; focus(q(".pv-back")); } else focus(q(".pv-ask .pv-yes"));
  }
  function ask() { asking = true; el.classList.add("ask"); el.hidden = false; text(false); }
  function open() {                              // to read it again, from inside the game
    if (!el) build();
    if (!el.hidden) return;
    back = document.activeElement; asking = false; el.classList.remove("ask"); el.hidden = false; text(true);
  }
  function leave() { if (asking) { text(false); return; } el.hidden = true; reading = false; if (back && back.isConnected) focus(back); back = null; }
  function accept() {
    if (!asking) return;
    ok = true; asking = false; reading = false;
    for (const s of ["localStorage", "sessionStorage"]) try { window[s].setItem(KEY, VERSION); } catch (_) { /* storage off: asked again next visit */ }
    el.hidden = true; finish();
    document.dispatchEvent(new CustomEvent("wwj:gateopen"));
  }

  const isOpen = () => !!el && !el.hidden;
  function step(d) { const b = buttons(), i = b.indexOf(document.activeElement); focus(b[(Math.max(0, i) + (i < 0 ? 0 : d) + b.length) % b.length]); }
  // Keys go only to the card while it is up. This listener is added before any other script's, so it runs first.
  function onKey(e) {
    if (!isOpen() || e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
    e.stopImmediatePropagation();
    if (e.type !== "keydown") return;
    const k = e.key, a = document.activeElement, s = scroller();
    if (k === "Tab") {                           // stays inside the card, links in the policy included
      const all = [...el.querySelectorAll("button, a[href], .pv-scroll")].filter((x) => x.offsetParent !== null), i = all.indexOf(a);
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    } else if (k === "Escape") { if (reading) leave(); }
    else if (k === "Enter" || k === " ") {
      if (e.repeat) { /* a key held down from before doesn't answer */ }
      else if (a && el.contains(a) && a.matches("button, a")) a.click();
      else if (k === " " && reading) s.scrollTop += s.clientHeight - 40;
    } else if (reading && /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(k)) scroll(k);
    else if (/^Arrow/.test(k)) step(/Up|Left/.test(k) ? -1 : 1);
    else return;
    e.preventDefault();
  }
  function scroll(k) {
    const s = scroller(), page = s.clientHeight - 40;
    s.scrollTop = k === "Home" ? 0 : k === "End" ? s.scrollHeight : s.scrollTop + ({ ArrowUp: -70, ArrowDown: 70, PageUp: -page, PageDown: page })[k];
  }
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("keyup", onKey, true);
  // the screens loading behind the card give their own buttons focus: take it back
  document.addEventListener("focusin", (e) => { if (isOpen() && !el.contains(e.target)) focus(reading ? q(".pv-back") : q(".pv-ask .pv-yes")); });
  // A controller (js/input.js hands it over while the card is up): stick or D-pad moves or scrolls, A chooses, B goes back
  let next = 0, dir = null;
  function pad(s, edge, now) {
    const d = ["up", "down", "left", "right"].find((x) => s[x]) || null;
    if (d && (d !== dir || now > next)) {
      next = now + (d !== dir ? 350 : 90);
      if (reading && (d === "up" || d === "down")) scroll(d === "up" ? "ArrowUp" : "ArrowDown"); else if (d !== dir) step(d === "up" || d === "left" ? -1 : 1);
    }
    dir = d;
    if (edge.jump) { const a = document.activeElement; if (a && el.contains(a) && a.tagName === "BUTTON") a.click(); else step(1); }
    else if (edge.back && reading) leave();
  }

  window.Privacy = { VERSION, done, open, isOpen, pad, accepted: () => ok };
  if (ok) finish(); else { build(); ask(); }
})();
