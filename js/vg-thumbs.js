// Behind Mary on a phone (Bobby, 2026-12-27): the right thumb turns the world, so nothing may sit in its way.
//
//   - ✋ comes up in the bottom right corner only when there is something to do; ⤒ is a small button above it
//   - a drag that starts on a button still turns the view, and the buttons fade while the thumb is turning
//   - "Just tap" (View & comfort): no buttons at all. A tap does what the prompt says, or hops when there is nothing to do
// The classic view keeps its buttons as they are.
const VGThumbs = (() => {
  if (typeof VGFirst === "undefined" || !VGFirst.enabled) return { on: () => false };
  const tc = document.getElementById("tc"), $ = (s) => tc && tc.querySelector(s);
  const on = () => VG.isRunning() && !!VG.api.cur && VGFirst.S.mode !== "classic" && VGFirst.on(VG.api.cur);
  const tapOnly = () => VGFirst.O.buttons === "tap";
  // something to do: a prompt over what Mary faces, words to move on, or a job on screen
  const todo = () => { const p = document.getElementById("vg-prompt"); return !!(p && !p.hidden) || !!document.querySelector("#vg-bubble:not([hidden]), #vg-narr:not([hidden]), #vg-note:not([hidden]), #st-dialog:not([hidden]), .vg-hour, .vg-mg"); };

  const st = document.createElement("style");
  st.textContent = `
    #tc.bh .tc-btn, #tc.bh .tc-sm { transition: transform .06s, background .06s, opacity .18s; }
    #tc.bh .tc-act { right: calc(env(safe-area-inset-right, 0px) + 18px); bottom: calc(env(safe-area-inset-bottom, 0px) + 18px); width: 76px; height: 76px; }
    #tc.bh .tc-act.rest { opacity: 0; transform: scale(.6); pointer-events: none; }
    #tc.bh .tc-hop { right: calc(env(safe-area-inset-right, 0px) + 28px); bottom: calc(env(safe-area-inset-bottom, 0px) + 106px); width: 56px; height: 56px; opacity: .8; }
    #tc.bh .tc-hop span { font-size: 22px; } #tc.bh .tc-hop small { font-size: 9px; }
    #tc.bh.turning .tc-btn { opacity: .22; } #tc.bh.turning .tc-act.rest { opacity: 0; }
    #tc.bh.tap .tc-btn { display: none; }
    #tc .tc-tip { position: absolute; right: 12%; bottom: 40%; padding: 9px 16px; border-radius: 99px; background: rgba(38,24,18,.78); color: #ffeccb; font: 800 14px Nunito, system-ui, sans-serif; opacity: 0; transition: opacity .4s; pointer-events: none; } #tc .tc-tip.on { opacity: 1; }
    body.bh-touch .vf-row:has([data-k=step]) { display: none; }
`;
  document.head.append(st);

  // ---------------------------------------------------------------- the buttons
  let tip = null, tipped = false, turnT = 0;
  if (tc) {
    tip = Object.assign(document.createElement("div"), { className: "tc-tip", textContent: "Drag here to look around" }); tc.append(tip);
    // a drag that starts on ✋ or ⤒ turns the view too
    for (const el of [$(".tc-act"), $(".tc-hop")]) {
      let id = null, x = 0, y = 0, far = 0;
      el.addEventListener("pointerdown", (e) => { if (!on()) return; id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; });
      el.addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; far += Math.hypot(dx, dy); if (far > 14) VGFirst.look(dx, dy, true); });
      for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, (e) => { if (e.pointerId === id) id = null; });
    }
  }
  // a quick tap on the right side (from vg-first): what the prompt says, or a hop in "Just tap"
  const tap = () => (tapOnly() && on() && !todo() ? "hop" : "act");

  let yaw = 0, pitch = 0;
  setInterval(() => {
    if (!VG.isRunning() || !VG.api.cur) return;
    if (!tc) return;
    const b = on(), touch = Input.device() === "touch"; tc.classList.toggle("bh", b); tc.classList.toggle("tap", b && tapOnly()); document.body.classList.toggle("bh-touch", b && touch);
    $(".tc-act").classList.toggle("rest", b && !todo());
    const S = VGFirst.S, moved = Math.abs(S.yaw - yaw) + Math.abs(S.pitch - pitch); yaw = S.yaw; pitch = S.pitch;
    if (moved > 0.012) { turnT = performance.now(); tipped = true; } tc.classList.toggle("turning", b && performance.now() - turnT < 260);
    tip.classList.toggle("on", b && touch && !tipped && Input.playing() && !VG.api.locked());
  }, 90);
  return { on, tap, todo };
})();
