// Update check: tells players on an older build (above all a Home Screen app, which can keep
// running an old copy for days) that a newer build is live, and reloads into it on a tap.
//
// The live build id is read straight from index.html (window.WWJ_BUILD = "..."), so there is
// no separate version file that can fall out of step when a build is bumped. Checked when the
// game opens, whenever it comes back to the front, and every 30 minutes while open.
// Saves are in localStorage on the device, and the village saves itself on pagehide, so an
// update reload keeps the player's progress.
(function () {
  "use strict";
  const running = window.WWJ_BUILD;
  if (!running || !window.fetch || location.protocol === "file:") return;

  // Coming back from an update reload: drop the ?build= marker from the address.
  try {
    const u = new URL(location.href);
    if (u.searchParams.has("build")) { if (window.fetch) setTimeout(primeCache, 1500); u.searchParams.delete("build"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
  } catch (_) { /* */ }

  const KEY = "wwj.update.later";     // build id the player chose "Later" for (this visit only)
  const TRIED = "wwj.update.tried";   // build id we already reloaded for, so a stale server copy can't loop
  // Home Screen app (2026-12-20): it opens the plain address "./", and iPhone keeps that page in its cache for up to
  // ~10 minutes, so closing and reopening the app after an update showed the old build and the card again, in a loop.
  // Now: (1) an update also refreshes the cached copy of "./" and "index.html"; (2) once the player has tapped Update
  // for a build on this device (DONE, kept in localStorage), an old cached copy goes straight to it without asking.
  const DONE = "wwj.update.to";
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
               set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* */ } } };
  const base = location.pathname.replace(/[^/]*$/, "");
  function primeCache() {   // fetch the plain addresses fresh, so the next app launch gets this build, not the cached one
    const t = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 2500))]);
    return t(Promise.all([base, base + "index.html"].map((x) => fetch(x, { cache: "reload", credentials: "same-origin" }).catch(() => null))));
  }
  const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
               set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (_) { /* */ } } };
  // Build ids sort as text: 2026-12-19zf > 2026-12-19ze > 2026-12-18k. Only a newer one prompts,
  // so a server cache still holding the old page never offers a "downgrade".
  const newer = (live) => typeof live === "string" && live > running;

  let card = null, checking = false, lastCheck = 0;

  async function check() {
    if (checking) return;
    if (Date.now() - lastCheck < 20000) return;
    checking = true; lastCheck = Date.now();
    try {
      const r = await fetch(base + "index.html?check=" + Date.now(), { cache: "no-store", credentials: "same-origin" });
      if (!r.ok) return;
      const m = /WWJ_BUILD\s*=\s*"([^"]+)"/.exec(await r.text());
      const live = m && m[1];
      if (!newer(live)) return;
      if (ss.get(KEY) === live) return;
      if (ss.get(TRIED) === live) return;   // reloaded for it once already and still old: the server copy is lagging
      if (ls.get(DONE) === live) { update(live); return; }   // already updated to it on this device: an old cached launch, go straight there
      show(live);
    } catch (_) { /* offline or blocked: try again next time */ } finally { checking = false; }
  }

  function show(live) {
    if (card) { card.dataset.live = live; return; }
    card = document.createElement("div");
    card.id = "wwj-update"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Update ready");
    card.dataset.live = live;
    card.innerHTML = `<div class="up-head"><img class="up-icon" src="data/icons/icon10-180.png" alt=""><div><b>Update ready</b><small>A new version of the game is here</small></div></div>`
      + `<span>Tap <em>Update</em> to load it. Your journals and progress stay saved on this device.</span>`
      + `<div class="up-btns"><button type="button" class="up-later">Later</button><button type="button" class="up-go">Update</button></div>`;
    document.body.appendChild(card);
    card.querySelector(".up-later").addEventListener("click", () => { ss.set(KEY, card.dataset.live); hide(); });
    card.querySelector(".up-go").addEventListener("click", () => update(card.dataset.live));
  }
  function hide() { if (card) { card.remove(); card = null; } }

  async function update(live) {
    ss.set(TRIED, live); ls.set(DONE, live);
    const go = card && card.querySelector(".up-go"); if (go) { go.disabled = true; go.textContent = "Updating…"; }
    await primeCache();
    // A new address skips any cached copy of index.html (a plain reload can reuse it on iPhone).
    // The scripts and styles carry ?v=<build>, so the new page fetches the new ones.
    const u = new URL(location.href); u.searchParams.set("build", live);
    setTimeout(() => location.replace(u.pathname + u.search + u.hash), 60);
  }

  setTimeout(check, 4000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) check(); });
  window.addEventListener("online", check);
  setInterval(() => { if (!document.hidden) check(); }, 30 * 60 * 1000);
  window.WWJUpdate = { check: () => { lastCheck = 0; return check(); } };
})();
