// When a phone runs short of memory it can take a page's 3D picture away. The game then went on under a black or frozen
// screen with no way out but closing it. Every chapter's page loads this: it says so in one line, and a tap opens the page
// again. Progress is saved as it is made (and once more as the page closes), so nothing is lost.
(() => {
  let card = null;
  function show() {
    if (card) return;
    card = document.createElement("div"); card.setAttribute("role", "alertdialog"); card.setAttribute("aria-label", "The picture stopped");
    card.style.cssText = "position:fixed;inset:0;z-index:99998;display:grid;place-items:center;background:rgba(24,14,8,.72);font-family:Nunito,sans-serif;touch-action:manipulation";
    card.innerHTML = `<div style="max-width:300px;margin:16px;padding:20px 22px;border-radius:18px;background:#f6ead0;color:#3b2a1c;text-align:center;box-shadow:0 5px 0 rgba(120,80,40,.4),0 14px 34px rgba(0,0,0,.5)">
      <b style="display:block;font:400 22px 'Lilita One',Nunito,sans-serif;color:#7a4520;margin-bottom:6px">The picture stopped</b>
      <span style="display:block;font-weight:700;font-size:15px;line-height:1.35">Your device needed its memory. Your progress is saved.</span>
      <button type="button" style="margin-top:14px;padding:11px 26px;border:0;border-radius:14px;background:#f3b840;color:#4a2c18;font:900 16px Nunito,sans-serif;box-shadow:0 3px 0 #a8701c;cursor:pointer">Carry on</button></div>`;
    document.body.appendChild(card);
    const go = () => { clearInterval(poll); location.reload(); }, b = card.querySelector("button");
    // a controller's button works too (one that is already down has to be let go first)
    let down = true;
    const poll = setInterval(() => { const any = [...(navigator.getGamepads ? navigator.getGamepads() : [])].some((g) => g && g.buttons[0] && g.buttons[0].pressed); if (any && !down) go(); down = any; }, 60);
    b.addEventListener("click", go);
    window.addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) go(); }, true);
    b.focus({ preventScroll: true });
  }
  // only a picture that is being shown: ones given back on purpose have already left the page
  window.addEventListener("webglcontextlost", (e) => {
    const c = e.target; if (!c || !c.isConnected || c.classList.contains("ch-fx")) return;
    setTimeout(() => { if (c.isConnected && c.getClientRects().length) show(); }, 400);
  }, true);
})();
