// Save journals (Bobby, 2026-12-12): three save slots, each its own game.
// "wwj.save" stays the live copy of the ACTIVE journal, so every part of the game keeps reading and
// writing it as before. Each write to it is mirrored into that journal's slot ("wwj.journal.N"),
// which is the autosave. The list of journals (name, play time, last played) is in "wwj.journals".
// Settings (volume, narrator, quality...) are their own keys and stay shared by all journals.
const Journals = (() => {
  const META = "wwj.journals", LIVE = "wwj.save", N = 3;
  const SLOT = (n) => "wwj.journal." + n;
  let ls = null;
  try { ls = window.localStorage; ls.getItem(META); } catch (e) { ls = null; }
  const rawSet = ls ? Storage.prototype.setItem : null;
  const rawRemove = ls ? Storage.prototype.removeItem : null;
  const get = (k) => { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  const set = (k, v) => { try { if (ls) rawSet.call(ls, k, v); } catch (e) { /* storage full or blocked */ } };
  const del = (k) => { try { if (ls) rawRemove.call(ls, k); } catch (e) { /* */ } };
  const parse = (s, d) => { try { const v = JSON.parse(s); return v && typeof v === "object" ? v : d; } catch (e) { return d; } };

  function meta() {
    const m = parse(get(META), null) || { v: 1, active: 0, slots: [] };
    m.slots = Array.from({ length: N }, (_, i) => (m.slots && m.slots[i]) || null);
    return m;
  }
  const writeMeta = (m) => set(META, JSON.stringify(m));

  // First run of this version: today's single save becomes Journal 1 (named later, on Continue)
  (function migrate() {
    if (!ls || get(META)) return;
    const m = meta(), old = get(LIVE), data = parse(old, null);
    if (data && Object.keys(data).length) {
      const now = Date.now();
      set(SLOT(1), old);
      m.slots[0] = { name: (data.player && data.player.name) || "", created: now, last: now, played: 0 };
      m.active = 1;
    }
    writeMeta(m);
  })();

  // ---- autosave: mirror every write of the live save into the active journal
  const listeners = [];
  let quiet = false;          // a write that only moves Mary's saved spot doesn't flash the "Saved" tag
  function quietly(fn) { quiet = true; try { fn(); } finally { quiet = false; } }
  if (ls) {
    Storage.prototype.setItem = function (k, v) {
      rawSet.call(this, k, v);
      if (this === ls && k === LIVE) {
        const m = meta();
        if (m.active && m.slots[m.active - 1]) {
          rawSet.call(this, SLOT(m.active), String(v));
          m.slots[m.active - 1].last = Date.now(); writeMeta(m);
          if (!quiet) listeners.forEach((f) => { try { f(m.active); } catch (e) { /* */ } });
        }
      }
    };
  }

  // What a journal card shows, read from its save
  function summary(data) {
    const v = (data && data.village) || {};
    const pages = Object.values(v.pages || {}).reduce((a, p) => a + (Array.isArray(p) ? p.length : 0), 0);
    const items = (v.owned || []).length + Object.values(v.inv || {}).filter((c) => c > 0).length;
    const done = (v.done || []).includes("mary");
    return {
      chapter: done ? "Mary's day · finished" : "Mary's day in Nazareth",
      coins: v.coins || 0, pages, items, badges: (v.badges || []).length, done,
      gold: !!v.cel100,          // 100% in Nazareth (js/vg-cheer.js): a gold journal cover and a star on the title
    };
  }
  function list() {
    const m = meta();
    return m.slots.map((s, i) => {
      const n = i + 1;
      if (!s) return { n, empty: true };
      return { n, empty: false, name: s.name || "", created: s.created, last: s.last, played: s.played || 0, active: m.active === n,
        ...summary(parse(get(SLOT(n)), {})) };
    });
  }
  function active() { const m = meta(); return m.active ? list()[m.active - 1] : null; }
  const any = () => list().some((j) => !j.empty);

  // Start a brand new journey in slot n (erases whatever was there)
  function create(n, name) {
    const m = meta(), now = Date.now(), fresh = JSON.stringify({ name });
    m.slots[n - 1] = { name, created: now, last: now, played: 0 };
    m.active = n; writeMeta(m);
    set(SLOT(n), fresh); set(LIVE, fresh);
  }
  // Pick up journal n where it left off
  function load(n) {
    const m = meta(); if (!m.slots[n - 1]) return false;
    m.active = n; m.slots[n - 1].last = Date.now(); writeMeta(m);
    set(LIVE, get(SLOT(n)) || "{}");
    return true;
  }
  // The cloud copy (js/cloud.js) sets all three journals at once, on the opening screens only. Quiet: no "Saved" tag, no copy back up.
  function adopt(slots, saves, act) {
    const m = meta(); m.slots = slots; m.active = act && slots[act - 1] ? act : 0;
    for (let i = 0; i < N; i++) if (slots[i]) set(SLOT(i + 1), saves[i]); else del(SLOT(i + 1));
    if (m.active) set(LIVE, saves[m.active - 1]); else del(LIVE);
    writeMeta(m);
  }
  function rename(n, name) {
    const m = meta(); if (!m.slots[n - 1]) return;
    m.slots[n - 1].name = name; writeMeta(m);
    const d = parse(get(SLOT(n)), {}); d.name = name; const s = JSON.stringify(d);
    set(SLOT(n), s); if (m.active === n) set(LIVE, s);
  }
  function erase(n) {
    const m = meta(); m.slots[n - 1] = null;
    del(SLOT(n));
    if (m.active === n) { m.active = 0; del(LIVE); }
    writeMeta(m);
  }
  function addPlay(sec) {
    const m = meta(), s = m.active && m.slots[m.active - 1];
    if (!s) return; s.played = (s.played || 0) + sec; writeMeta(m);
  }

  // ---- play time: counted while a game is running and the page is in front
  const running = () => typeof VG !== "undefined" && VG.isRunning && VG.isRunning();
  setInterval(() => { if (!document.hidden && running()) addPlay(5); }, 5000);

  // ---- the small "Saved" tag in the corner while playing (at most every 15 seconds)
  let tag = null, lastShown = 0, hideT = 0;
  const CLOUD = (w) => `<img src="${typeof CloudUI !== "undefined" ? CloudUI.icon(w) : `data/clay/code/${w}.webp`}" alt="">`;
  async function showSaved(force) {
    const up = typeof Cloud !== "undefined" && Cloud.on() ? (force ? Cloud.sync(false) : Cloud.saved()) : null;      // a copy to the cloud, when one is due
    if (!running() && !force) return;
    const now = Date.now(); if (!force && now - lastShown < 15000) return; lastShown = now;
    // with cloud saves on, the tag says so only once the copy has arrived (or that it is waiting)
    let sky = ""; if (up) sky = (await Promise.race([up, new Promise((ok) => setTimeout(() => ok("slow"), 2500))])) === true ? "ok" : Cloud.state === "wait" ? "wait" : "";
    if (!tag) {
      tag = document.createElement("div"); tag.id = "jr-saved"; tag.setAttribute("aria-live", "polite");
      tag.innerHTML = '<i class="jr-sky"></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/></svg><span></span>';
      document.body.appendChild(tag);
    }
    const j = active();
    tag.querySelector(".jr-sky").innerHTML = sky ? CLOUD(sky === "ok" ? "saved" : "waiting") : ""; tag.classList.toggle("sky", !!sky);
    tag.querySelector("span").textContent = sky === "wait" ? "Saved here. Waiting for internet." : j && j.name ? `Saved to ${j.name}'s journal${sky ? " and the cloud" : ""}` : sky ? "Saved here and in the cloud" : "Saved";
    tag.classList.add("show"); clearTimeout(hideT); hideT = setTimeout(() => tag.classList.remove("show"), force ? 2600 : 1800);
  }
  listeners.push(() => showSaved(false));

  // ---- helpers for the menus
  function fmtPlayed(sec) { const m = Math.floor((sec || 0) / 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; }
  function fmtWhen(t) {
    if (!t) return "";
    const d = new Date(t), now = new Date();
    const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(now) - day(d)) / 86400000);
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return diff === 0 ? `Today ${time}` : diff === 1 ? "Yesterday" : d.toLocaleDateString([], { month: "short", day: "numeric" });
  }

  return { N, list, active, any, create, load, adopt, rename, erase, addPlay, summary, fmtPlayed, fmtWhen, showSaved, quietly, onSave: (f) => listeners.push(f) };
})();
