// The screens of cloud saves (js/cloud.js does the copying). Bobby approved the pictures 2026-12-29.
// On the title, inside the journals' layer (js/journal-ui.js): Cloud saves, Enter your code, Welcome back, Which one?
// #cl-card is a card over anything: the offer after Mary's first chore, and the code itself.
const CloudUI = (() => {
  const $ = (s, r = document) => r.querySelector(s), esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const sfx = (n) => { try { Sound.sfx(n); } catch (_) { /* */ } }, dev = () => (typeof Input !== "undefined" ? Input.device() : "kbd");
  // the "waiting" cloud shows when the internet is gone, so it is fetched while there is some
  let kept = null; const keep = () => { if (!kept) { kept = ""; fetch(PIC("waiting")).then((r) => (r.ok ? r.blob() : null)).then((x) => { kept = x && URL.createObjectURL(x); }).catch(() => { kept = null; }); } };
  const PIC = (w) => (w === "waiting" && kept) || `data/clay/code/${w}.webp?v=1`, pic = (w) => `<img class="cl-p" src="${PIC(w)}" alt="">`, many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const btn = (cls, text, w, gold) => `<button type="button" class="jr-clay cl-btn ${cls}${gold ? " jr-gold" : ""}${w ? "" : " c"}">${w ? pic(w) : ""}${text}</button>`;
  const WHY = { offline: "We couldn't reach the cloud. Check your internet and try again.", full: "The cloud is very busy today. Please try again tomorrow. Your journals are safe on this device.", gone: "That code no longer works.", half: "The new code works, but the old copy couldn't be erased yet." };
  const why = (e) => WHY[e && e.kind] || "The cloud didn't answer. Your journals are safe on this device. Please try again in a little while.";
  function ago(t) { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? many(m, "minute") + " ago" : Journals.fmtWhen(t).replace(/^Today /, "today at ").replace(/^Y/, "y"); }
  const focus = (el) => { if (el && dev() !== "touch") requestAnimationFrame(() => el.focus({ preventScroll: true })); };

  // ---- the card over everything
  let card = null, onEsc = null, held = null;
  function open(html, first, esc_) {
    if (!card) {
      card = document.createElement("div"); card.id = "cl-card"; card.hidden = true; card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); document.getElementById("stage").appendChild(card);
      document.addEventListener("keydown", (e) => { if (!card.hidden && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); if (onEsc) onEsc(); } }, true);
    }
    card.innerHTML = `<div class="jr-card">${html}</div>`; card.hidden = false; onEsc = esc_; const el = card.querySelector(first); if (el) { if (dev() === "touch") { if (document.activeElement) document.activeElement.blur(); } else el.focus({ preventScroll: true }); }
    return card;
  }
  function shut() { if (!card || card.hidden) return; card.hidden = true; onEsc = null; if (held) { const h = held; held = null; h(); } }
  const on = (sel, fn) => { const b = card.querySelector(sel); if (b) b.addEventListener("click", fn); };

  // After the first chore, once: would you like a copy in the cloud? It waits until nothing else is being said.
  let waiting = false;
  function offer(api) {
    if (waiting || !Cloud.can() || Cloud.code || Cloud.offered) return; waiting = true;
    let calm = 0; const t0 = Date.now(), t = setInterval(() => {
      const vs = document.getElementById("village-screen");
      if (!vs || vs.hidden || Cloud.code) { clearInterval(t); waiting = false; return; }
      calm = Input.menuOpen() || api.locked() || !$("#vg-bubble").hidden || document.hidden || document.body.classList.contains("vg-asking") ? 0 : calm + 1;
      if (Date.now() - t0 < 7000 || calm < 4) return; clearInterval(t); waiting = false; invite(api);
    }, 400);
  }
  function invite(api) {
    Cloud.offered = true; if (api) { api.lock(true); Input.clear(); held = () => { api.lock(false); Input.clear(); }; }
    open(`<div class="cl-ask"><img src="${PIC("saved")}" alt=""><div><h2>Keep your journey safe?</h2><p>We can keep a copy of your journals online, so a new phone or a cleared browser can't lose them. No email and no password. You get a secret code.</p></div></div>
      <p class="cl-err" role="alert" hidden></p><div class="cl-row">${btn("cl-no", "Not now")}${btn("cl-yes", "Get my journey code", "", true)}</div><p class="cl-tip">Under 13? Ask a parent first. You can change this any time in Options, under Saves.</p>`, ".cl-yes", () => { sfx("back"); shut(); });
    on(".cl-no", () => { sfx("back"); shut(); }); on(".cl-yes", (e) => get(e.currentTarget, () => {}));
  }
  // ask for a code: the button waits while the first copy goes up
  async function get(b, then) {
    keep();
    if (b.disabled) return; sfx("select"); const was = b.innerHTML, box = b.closest(".jr-card, .cl-page"), err = box && box.querySelector(".cl-err"); b.disabled = true; b.textContent = "One moment…"; if (err) err.hidden = true;
    try { await Cloud.start(); showCode(then); } catch (e) { sfx("denied"); if (err) { err.textContent = why(e); err.hidden = false; } b.disabled = false; b.innerHTML = was; focus(b); }
  }
  const tiles = (code) => { const p = code.split("-"); return p.slice(0, 4).map((w) => `<div class="cl-tile">${pic(w)}<span>${w}</span></div>`).join("") + `<div class="cl-tile n">${p[4]}</div>`; };
  function showCode(then, say) {
    const code = Cloud.code, done = () => { sfx("select"); shut(); if (then) then(); };
    open(`<h2>Your journey code</h2><div class="cl-code" aria-label="${code.replace(/-/g, " ")}">${tiles(code)}</div><p class="cl-mid">${say ? esc(say) + "<br>" : ""}It opens your journals on any device. <b>A lost code can't be brought back,</b> and anyone who has it can open your journals.</p>
      <div class="cl-row">${btn("cl-save", "Save as a picture")}${btn("cl-copy", "Copy the code")}${btn("cl-done", "I've kept it safe", "", true)}</div>`, ".cl-done", done);
    on(".cl-done", done); on(".cl-save", (e) => picture(code, e.currentTarget));
    on(".cl-copy", async (e) => { const b = e.currentTarget, ok = await copyText(code.replace(/-/g, " ")); sfx(ok ? "select" : "denied"); flip(b, ok ? "Copied" : "Please write it down"); });
  }
  function flip(b, t) { const was = b.dataset.t || (b.dataset.t = b.innerHTML); b.textContent = t; clearTimeout(b.flipT); b.flipT = setTimeout(() => { b.innerHTML = was; }, 2200); }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (_) { /* older browser */ }
    try { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok; } catch (_) { return false; }
  }
  // the code as a picture, for the photo album (phones share it, computers download it)
  async function drawCode(code) {
    const c = document.createElement("canvas"), W = 1200, H = 675, g = c.getContext("2d"), p = code.split("-"); c.width = W; c.height = H;
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const [slab, ...pics] = await Promise.all([load("data/clay/slab.webp?v=1"), ...p.slice(0, 4).map((w) => load(PIC(w)))]); try { await document.fonts.load('400 40px "Lilita One"'); } catch (_) { /* */ }
    g.fillStyle = "#c26b42"; g.fillRect(0, 0, W, H); g.drawImage(slab, 30, 30, W - 60, H - 60); g.textAlign = "center"; g.fillStyle = "#4a2c18"; g.font = '400 58px "Lilita One", sans-serif'; g.fillText("My journey code", W / 2, 130);
    p.slice(0, 4).forEach((w, i) => { const x = 170 + i * 205; g.drawImage(pics[i], x - 85, 190, 170, 170); g.font = '400 42px "Lilita One", sans-serif'; g.fillText(w, x, 410); }); g.font = '400 68px "Lilita One", sans-serif'; g.fillText(p[4], 1010, 310);
    g.font = "900 32px Nunito, sans-serif"; g.fillStyle = "#7a5432"; g.fillText("Walk with Jesus. It opens my journals on any device.", W / 2, 510); g.fillText("Keep it private. A lost code can't be brought back.", W / 2, 558);
    return new Promise((ok) => c.toBlob(ok, "image/png"));
  }
  async function picture(code, b) {
    try {
      const blob = await drawCode(code), file = window.File ? new File([blob], "journey-code.png", { type: "image/png" }) : null;
      if (dev() === "touch" && file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); flip(b, "Shared"); } catch (e) { if (e.name !== "AbortError") throw e; } return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "journey-code.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); flip(b, "Saved");
    } catch (_) { sfx("denied"); flip(b, "Please write it down"); }
  }

  // ---- screens on the title
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"></svg>';
  function screen(id, sign, sub, body) {
    const layer = JournalUI.layer(); let el = layer.querySelector("#" + id);
    if (!el) { el = document.createElement("section"); el.className = "jr-screen"; el.id = id; el.hidden = true; layer.insertBefore(el, layer.querySelector("#jr-confirm")); }
    el.setAttribute("aria-label", sign); el.innerHTML = `<header class="jr-head"><button type="button" class="clay-round jr-back" aria-label="Back">${BACK}</button><div class="jr-sign">${sign}</div><p>${sub}</p></header>${body}`;
    el.querySelector(".jr-back").addEventListener("click", () => JournalUI.back()); return el;
  }
  const click = (el, sel, fn) => { const b = el.querySelector(sel); if (b) b.addEventListener("click", fn); return b; };

  // Cloud saves: on or off, the code, a new code, delete
  function page(back) {
    const again = () => page(back), have = !!Cloud.code, lost = Cloud.state === "gone";
    const row = (h, t, b) => `<div class="cl-line"><div><b>${h}</b><i>${t}</i></div>${b}</div>`;
    let body;
    if (!have || lost) body = `<div class="jr-card cl-page cl-new"><img src="${PIC(lost ? "waiting" : "saved")}" alt=""><div><h2>${lost ? "This device's code no longer works" : "Keep your journey safe"}</h2><p>${lost ? "The cloud copy was deleted, or it moved to a new code. Your journals are still on this device. Enter the new code, or start a new copy." : "A copy of your journals online, so a new phone or a cleared browser can't lose them. No email and no password. You get a secret code."}</p>
        <p class="cl-err" role="alert" hidden></p><div class="cl-row">${btn("cl-have", "I have a journey code", "key")}${btn("cl-get", lost ? "Get a new code" : "Get my journey code", "", true)}</div><p class="cl-tip">Under 13? Ask a parent first.</p></div></div>`;
    else body = `<div class="jr-card cl-page">
        ${row("Keep a copy in the cloud", esc(line()), `<div class="cl-row">${btn("cl-on", "On", "", Cloud.on())}${btn("cl-off", "Off", "", !Cloud.on())}</div>`)}
        ${row("Your journey code", "Hidden, so nobody can read it over your shoulder.", btn("cl-show", "Show my code", "key"))}
        ${row("Get a new code", "Use this if someone else has seen your code. The old one stops working.", btn("cl-change", "New code"))}
        ${row("Delete the cloud copy", "Removes it for good. The journals on this device stay.", btn("cl-del", "Delete", "", false))}<p class="cl-err" role="alert" hidden></p></div>`;
    const el = screen("cl-page", "Cloud saves", have && !lost ? "" : "Play on another device, or start a copy.", body), fail = (e) => { const x = el.querySelector(".cl-err"); x.textContent = why(e); x.hidden = false; sfx("denied"); };
    if (el.querySelector(".cl-new")) el.querySelector(".jr-head p").textContent = "";
    click(el, ".cl-have", () => { sfx("select"); enter(again, back); }); click(el, ".cl-get", (e) => { Cloud.forget(); get(e.currentTarget, again); });
    click(el, ".cl-on", async () => { sfx("select"); await Cloud.turn(true); again(); }); click(el, ".cl-off", () => { sfx("select"); Cloud.turn(false); again(); }); click(el, ".cl-show", () => { sfx("select"); showCode(() => focus(el.querySelector(".cl-show"))); });
    click(el, ".cl-change", () => { sfx("select"); JournalUI.check({ title: "Get a new code?", body: "The old code stops working at once. Your other devices will ask for the new one. Your journals stay as they are.", keep: "Keep this code", hold: "Hold for a new code", action: async () => { try { await Cloud.change(); showCode(again, "This is your new code."); } catch (e) { if (e.kind === "half") showCode(again, why(e)); else fail(e); } } }); });
    click(el, ".cl-del", () => { sfx("select"); JournalUI.check({ title: "Delete the cloud copy?", body: "The copy is erased for good and the code stops working, on every device. The journals on this device stay.", keep: "Keep it", hold: "Hold to delete", action: async () => { try { await Cloud.erase(); again(); } catch (e) { fail(e); } } }); });
    JournalUI.openScreen("cl-page", back, have && !lost ? ".cl-show" : ".cl-get");
  }
  const line = () => !Cloud.on() ? "Off. The journals are saved only on this device." : Cloud.state === "wait" ? `Waiting for internet.${Cloud.at ? ` Last copied ${ago(Cloud.at)}.` : ""} The game always saves on this device too.` : `Last copied ${ago(Cloud.at)}. The game always saves on this device too.`;

  // Enter your code: a letter or two, then the picture
  let E = null;
  function enter(back, home) {
    E = { got: ["", "", "", "", ""], i: 0, text: "", home, back, busy: false };
    const key = (c) => `<button type="button" class="jr-key" data-c="${c}">${c}</button>`, rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
    const el = screen("cl-enter", "Enter your code", "Four words, then four numbers.", `<div class="jr-name-wrap"><div class="jr-kb-col"><div class="cl-slots"></div>
      <div class="jr-kb cl-abc">${rows.map((r) => `<div class="jr-kr">${[...r].map(key).join("")}</div>`).join("")}</div>
      <div class="jr-kb cl-123" hidden>${["12345", "67890"].map((r) => `<div class="jr-kr">${[...r].map(key).join("")}</div>`).join("")}</div>
      <div class="jr-kr cl-last"><button type="button" class="jr-key jr-wide cl-paste">Paste</button><button type="button" class="jr-key jr-wide cl-delk">Delete</button></div></div>
      <div class="jr-side"><div class="cl-sug"></div><p class="jr-tip" aria-live="polite"></p></div></div>`);
    el.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => typed(b.dataset.c))); click(el, ".cl-delk", () => typed("Backspace"));
    click(el, ".cl-paste", async () => { try { paste(await navigator.clipboard.readText()); } catch (_) { say("Your browser didn't let the game paste. Please type the code."); } });
    draw(); JournalUI.openScreen("cl-enter", () => { E = null; back(); }, '#cl-enter [data-c="q"]');
  }
  const say = (t, bad) => { const p = $("#cl-enter .jr-tip"); if (p) { p.textContent = t; p.classList.toggle("bad", !!bad); } };
  const fits = () => E.i < 4 && E.text ? Cloud.WORDS.filter((w) => w.startsWith(E.text)) : [];
  function draw(tip) {
    const el = $("#cl-enter"), num = E.i === 4, had = document.activeElement;
    el.querySelector(".cl-slots").innerHTML = E.got.map((w, i) => { const now = i === E.i, t = now ? E.text : w; return `<button type="button" class="cl-slot${now ? " now" : t ? "" : " wait"}" data-i="${i}" aria-label="${i < 4 ? "Word " + (i + 1) : "Numbers"}: ${t || "empty"}">${!now && w && i < 4 ? pic(w) : ""}<span>${t || (now ? "" : i < 4 ? "word " + (i + 1) : "0000")}${now ? '<i class="jr-caret"></i>' : ""}</span></button>`; }).join("");
    el.querySelectorAll(".cl-slot").forEach((b) => b.addEventListener("click", () => { if (E.busy) return; E.i = +b.dataset.i; E.text = ""; E.got[E.i] = ""; sfx("move"); draw(); }));
    el.querySelector(".cl-abc").hidden = num; el.querySelector(".cl-123").hidden = !num;
    el.querySelector(".cl-sug").innerHTML = fits().map((w) => btn("cl-pick", w, w)).join(""); el.querySelectorAll(".cl-pick").forEach((b, i) => { const w = fits()[i]; b.addEventListener("click", () => take(w)); });
    say(tip || (num ? "Now the four numbers." : E.text ? "Pick the picture that matches." : "Type the first letter, then pick the picture that matches."), !!tip);
    if (dev() !== "touch" && (!had || !had.isConnected || had.offsetParent === null)) focus(el.querySelector(num ? '[data-c="1"]' : '[data-c="q"]'));
  }
  function take(w) { sfx("select"); E.got[E.i] = w; E.text = ""; const n = E.got.findIndex((x) => !x); E.i = n < 0 ? 4 : n; if (n < 0) find(); else draw(); if (dev() === "pad" && E && !E.busy) focus($(E.i === 4 ? '#cl-enter [data-c="1"]' : '#cl-enter [data-c="q"]')); }
  // one key, from the screen, a keyboard or a controller. Gives back true when it was used.
  function typed(k) {
    if (!E || E.busy) return false;
    if (k === "Backspace") { if (E.text) E.text = E.text.slice(0, -1); else if (E.i > 0) { E.i--; E.text = ""; E.got[E.i] = ""; } sfx("move"); draw(); return true; }
    if (k === "Enter" || k === " ") { const a = document.activeElement, f = fits(); if (k === "Enter" && a && a.closest && a.closest("#cl-enter") && !(E.text && f.length === 1 && a.dataset.c)) return false; if (E.text && f.length === 1) { take(f[0]); return true; } return k === " "; }
    if (E.i === 4) { if (!/^\d$/.test(k)) return /^[a-z]$/i.test(k); E.text += k; sfx("move"); if (E.text.length === 4) { E.got[4] = E.text; E.text = ""; const n = E.got.findIndex((x) => !x); if (n >= 0) { E.i = n; draw(); } else find(); } else draw(); return true; }
    if (!/^[a-z]$/i.test(k)) return /^\d$/.test(k);
    const t = E.text + k.toLowerCase(); if (!Cloud.WORDS.some((w) => w.startsWith(t))) { sfx("denied"); say(E.text ? `No code word starts with "${t}".` : `No code word starts with "${k.toLowerCase()}".`, true); return true; }
    E.text = t; sfx("move"); if (Cloud.WORDS.includes(t) && fits().length === 1) take(t); else draw(); return true;
  }
  function paste(t) { if (!E || E.busy) return; const c = Cloud.clean(t); if (!c) { sfx("denied"); say("That doesn't look like a journey code.", true); return; } E.got = c.split("-"); E.text = ""; E.i = 4; find(); }
  document.addEventListener("paste", (e) => { if (E && JournalUI.screen === "cl-enter") { e.preventDefault(); paste((e.clipboardData && e.clipboardData.getData("text")) || ""); } });
  async function find() {
    const me = E, code = me.got.join("-"); me.busy = true; me.i = 5; draw(); say("Looking for your journals…");
    let r; try { r = await Cloud.look(code); } catch (e) { r = e; } if (E !== me) return; me.busy = false;
    if (r && r.journals) { found(r); return; }
    me.i = 4; me.text = ""; me.got[4] = ""; sfx("denied"); draw(r ? why(r) : "We couldn't find that code. Check each word and number, then type the numbers again. Tap a word to change it.");
  }

  // Welcome back: these are the journals behind the code
  const chips = (j) => `<span class="jr-chips"><b>${many(j.coins, "coin")}</b><b>${many(j.pages, "page")}</b><b>${many(j.items, "item")}</b></span>`;
  function found(r) {
    const { back, home } = E, own = Journals.any();
    const el = screen("cl-found", "Welcome back!", r.journals.length ? `We found your journal${r.journals.length === 1 ? "" : "s"}.` : "We found your progress.", `<div class="jr-cards">${r.journals.map((j) => `<div class="cl-j${j.gold ? " jr-goldj" : ""}"><span class="jr-kick">Journal ${j.n}${j.gold ? " · ★ 100%" : ""}</span><span class="jr-line">${esc(j.chapter)}</span>${chips(j)}<span class="jr-when">Played ${Journals.fmtPlayed(j.played)} · ${esc(Journals.fmtWhen(j.last))}</span></div>`).join("") || `<div class="cl-j"><span class="jr-line">No journals yet, but your progress in the other chapters is here.</span></div>`}</div>
      <p class="cl-say">${own ? "The journals already on this device are kept too." : "Names stay on your other device, so you can name each journal again."}</p><p class="cl-err" role="alert" hidden></p><div class="cl-row cl-end">${btn("cl-not", "Not mine")}${btn("cl-bring", "Bring them to this device", "saved", true)}</div>`);
    click(el, ".cl-not", () => { sfx("back"); enter(back, home); });
    click(el, ".cl-bring", async (e) => {
      const b = e.currentTarget, was = b.innerHTML; if (b.disabled) return; sfx("select"); b.disabled = true; b.textContent = "Bringing them…";
      try { const x = await Cloud.link(r.code); E = null; const end = () => (Journals.any() ? JournalUI.openLoad(...loadArgs) : home()); if (x.asked) which(end); else end(); }
      catch (err) { const q = el.querySelector(".cl-err"); q.textContent = why(err); q.hidden = false; b.disabled = false; b.innerHTML = was; sfx("denied"); }
    });
    JournalUI.openScreen("cl-found", () => enter(back, home), ".cl-bring");
  }

  // Which one? A journal was played on two devices
  function which(then, back) {
    const a = Cloud.asked[0]; if (!a) { then(); return; }
    const m = Journals.list(), here = m.find((j) => !j.empty && String(j.created) === a.id) || {}, name = here.name || `Journal ${a.cloud.n}`, room = m.find((j) => j.empty), newer = a.cloud.last >= a.local.last;
    const v = (j, k, w, gold) => `<div class="cl-j cl-v">${gold ? '<span class="cl-new-tag">Newest</span>' : ""}<span class="jr-kick">${w ? pic(w) : ""}${k}</span><span class="jr-big">${esc(name)}</span><span class="jr-line">${esc(j.chapter)}</span>${chips(j)}<span class="jr-sub">Played ${Journals.fmtPlayed(j.played)} · ${esc(Journals.fmtWhen(j.last))}</span>${btn(w ? "cl-c" : "cl-l", "Play this one", "", gold)}</div>`;
    const el = screen("cl-which", "Which one?", `${esc(name)}${here.name ? "'s journal" : ""} was played on two devices.`, `<div class="cl-two">${v(a.cloud, "In the cloud", "saved", newer)}${v(a.local, "On this device", "", !newer)}</div><p class="cl-err" role="alert" hidden></p><p class="jr-foot cl-c-foot">The other one isn't erased. ${room ? `It moves to Journal ${room.n}, which is empty.` : "It stays in the cloud until there's an empty journal for it."}</p>`);
    let once = false; const pick = (side) => async () => {
      if (once) return; once = true; sfx("select"); const b = el.querySelector(side === "cloud" ? ".cl-c" : ".cl-l"); b.textContent = "One moment…";
      try { await Cloud.choose(a.id, side); which(then, back); } catch (e) { once = false; b.textContent = "Play this one"; const x = el.querySelector(".cl-err"); x.textContent = why(e); x.hidden = false; sfx("denied"); }
    };
    click(el, ".cl-c", pick("cloud")); click(el, ".cl-l", pick("local"));
    JournalUI.openScreen("cl-which", back || null, newer ? ".cl-c" : ".cl-l");
  }

  // Continue, New Game and Load Game wait a moment for what other devices did, and settle any "Which one?" first
  let going = false;
  async function ready(then) {
    if (going) return; if (!Cloud.on()) { then(); return; } going = true;
    const title = document.getElementById("title-screen"); let slow = setTimeout(() => title.classList.add("cl-wait"), 350);
    try { await Promise.race([Cloud.sync(true), new Promise((r) => setTimeout(r, 3500))]); } catch (_) { /* play from this device */ }
    clearTimeout(slow); title.classList.remove("cl-wait"); going = false; if (title.hidden) return;
    which(() => { JournalUI.close(); then(); });
  }

  // ---- what the journals' own screens show
  let loadArgs = [];
  const head = (el, html) => { const h = el.querySelector(".jr-head"), was = h.querySelector(".cl-r"); if (was) was.remove(); if (html) h.insertAdjacentHTML("beforeend", `<div class="cl-r">${html}</div>`); };
  function pick(el, again) { head(el, Cloud.code ? "" : btn("cl-open", "I have a journey code", "key", true)); click(el, ".cl-open", () => { sfx("select"); enter(again, again); }); }
  function load(el, again, list) {
    head(el, btn("cl-open", "Journey code", "key")); click(el, ".cl-open", () => { sfx("select"); page(again); });
    const sp = Cloud.spares, empties = [...el.querySelectorAll(".jr-row-empty")]; el.dataset.spare = sp.length;
    empties.forEach((r, i) => { const s = sp[i]; if (!s) return; r.innerHTML = `<b>Journal ${list.filter((j) => j.empty)[i].n}</b><span>Empty. One more is in the cloud: ${esc(s.chapter)}, ${many(s.coins, "coin")}.</span>${btn("cl-back", "Bring it here", "saved")}`; click(r, ".cl-back", async (e) => { sfx("select"); e.currentTarget.disabled = true; try { await Cloud.bring(s.id); } catch (_) { sfx("denied"); } again(); }); });
  }
  function feet(layer) {
    const f = layer.querySelector("#jr-load .jr-foot"), p = layer.querySelector("#jr-pick .jr-foot"); f.classList.toggle("cl-foot", Cloud.on());
    if (Cloud.on()) { const n = Cloud.spares.length, full = Journals.list().every((j) => !j.empty), w = Cloud.state === "wait"; f.innerHTML = `${pic(w ? "waiting" : "saved")}<span>${w ? "Saved here. The cloud copy is waiting for internet." : `All journals are safe in the cloud. Last copied ${esc(ago(Cloud.at))}.`}${n && full ? ` ${many(n, "more journal")} ${n === 1 ? "is" : "are"} kept there until there's room.` : ""}</span>`; }
    else if (!Cloud.code && !Journals.any()) p.textContent = "Already playing on another device? Use your journey code to bring your journals here.";
  }
  // openLoad needs to know what Play and Back do when Load Game opens after a code was entered: title.js gives them once
  const setLoad = (...a) => { loadArgs = a; };

  // ---- the opening screens are where changes from other devices may come down
  Cloud.setQuiet(() => { const v = document.getElementById("village-screen"); return !(v && !v.hidden) && !Input.inGame() && !JournalUI.isOpen() && document.getElementById("options-screen").hidden && !(card && !card.hidden); });
  document.addEventListener("wwj:cloud", () => { if (Cloud.on()) keep(); });
  const go = () => { if (Cloud.on()) { keep(); Cloud.sync(true); } };
  if (window.Privacy && Privacy.done) Privacy.done.then(() => setTimeout(go, 800)); else setTimeout(go, 800);
  return { offer, invite, page, enter, which, ready, pick, load, feet, typed, setLoad, drawCode, showCode, icon: PIC };
})();
