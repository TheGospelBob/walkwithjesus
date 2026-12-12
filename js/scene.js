// Draws the "Dawn over Galilee" title backdrop on a 240x135 pixel canvas
// (scaled 4x by CSS). Sun glints and waves shimmer unless reduced motion is on.
const Scene = (() => {
  const W = 240, H = 135;
  let ctx;

  function r(x, y, w, h, c, a = 1) {
    ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
  }
  function circ(cx, cy, rad, c, a) {
    for (let dy = -rad; dy <= rad; dy++) {
      const w = Math.floor(Math.sqrt(rad * rad - dy * dy));
      r(cx - w, cy + dy, 2 * w + 1, 1, c, a);
    }
  }
  function bands(list) { for (const [y, h, c] of list) r(0, y, W, h, c); }
  function bird(x, y) { const c = "#2e2648"; r(x, y, 2, 1, c); r(x + 2, y + 1, 1, 1, c); r(x + 3, y, 2, 1, c); }
  function person(x, y, robe) {
    const hair = "#3a2618", skin = "#e2b48a";
    r(x + 2, y, 4, 1, hair); r(x + 1, y + 1, 6, 2, hair); r(x + 2, y + 2, 4, 3, skin);
    r(x + 1, y + 3, 1, 2, hair); r(x + 6, y + 3, 1, 2, hair);
    r(x + 1, y + 5, 6, 7, robe); r(x, y + 6, 1, 4, robe); r(x + 7, y + 6, 1, 4, robe);
  }
  function jesus(x, y) {
    circ(x + 6, y + 9, 13, "#ffe7a8", 0.18); circ(x + 6, y + 9, 9, "#ffe7a8", 0.18);
    r(x + 3, y - 1, 6, 1, "#f2c94c");
    r(x + 3, y, 6, 1, "#6b3f22"); r(x + 2, y + 1, 8, 3, "#6b3f22"); r(x + 3, y + 2, 6, 4, "#e8b88a");
    r(x + 2, y + 3, 1, 5, "#6b3f22"); r(x + 9, y + 3, 1, 5, "#6b3f22");
    r(x + 4, y + 3, 1, 1, "#2e5a3a"); r(x + 7, y + 3, 1, 1, "#2e5a3a"); r(x + 4, y + 5, 4, 1, "#7a4a2a");
    r(x + 1, y + 6, 10, 10, "#f4f0e6"); r(x, y + 7, 1, 6, "#f4f0e6"); r(x + 11, y + 7, 1, 6, "#f4f0e6");
    r(x + 7, y + 6, 4, 10, "#e3d4b6"); r(x + 1, y + 10, 10, 1, "#3d6fb6");
    r(x + 3, y + 16, 2, 2, "#6b4a2a"); r(x + 7, y + 16, 2, 2, "#6b4a2a");
  }
  function reeds(x, y) {
    for (const [dx, h, c] of [[0, 14, "#6fa046"], [2, 10, "#4f7f33"], [4, 16, "#7fb04e"], [6, 11, "#4f7f33"], [8, 13, "#6fa046"]]) r(x + dx, y - h, 1, h, c);
    r(x + 3, y - 19, 2, 4, "#6b4a2a"); r(x + 7, y - 16, 2, 3, "#6b4a2a");
  }

  function draw(t) {
    const bob = Math.round(Math.sin(t / 900));          // boat bobs 1px
    const drift = Math.floor(t / 160) % 240;            // birds drift
    bands([[0, 18, "#3a3768"], [18, 16, "#5b4a82"], [34, 12, "#8a5f8e"], [46, 10, "#c9707f"], [56, 8, "#e88f78"], [64, 6, "#f4b27a"], [70, 4, "#ffd38a"]]);
    for (let i = 0; i < 6; i++) r(150 + i * 2, 0, 14 - i * 2, 66, "#ffffff", 0.03);
    bird((38 + drift) % 250 - 5, 30); bird((56 + drift) % 250 - 5, 24); bird((200 + drift) % 250 - 5, 20);
    circ(172, 68, 24, "#ffe2a6", 0.14); circ(172, 68, 15, "#ffe2a6", 0.22); circ(172, 68, 8, "#fff3cc");
    r(0, 64, 46, 10, "#7a5a7e"); r(8, 60, 28, 4, "#7a5a7e"); r(188, 62, 52, 12, "#7a5a7e"); r(198, 58, 30, 4, "#7a5a7e");
    r(56, 68, 4, 6, "#b98a7e"); r(62, 70, 6, 4, "#a77a72"); r(52, 70, 3, 4, "#a77a72");
    bands([[74, 8, "#4a78b5"], [82, 10, "#3f6aa6"], [92, 10, "#365d98"], [102, 10, "#2f528a"]]);
    [[76, 10], [79, 14], [82, 9], [86, 16], [90, 11], [95, 18], [100, 12], [106, 15]].forEach(([y, w], i) => {
      const shimmer = Math.sin(t / 300 + i * 1.7);
      const ww = w + Math.round(shimmer * 2);
      r(172 - Math.floor(ww / 2), y, ww, 1, "#f7d9a0", (i < 4 ? 0.75 : 0.45) * (0.8 + shimmer * 0.2));
    });
    [[26, 86, 12], [120, 84, 10], [206, 90, 10], [150, 104, 14], [40, 106, 10], [100, 98, 8]].forEach(([x, y, w], i) => {
      r(x + Math.round(Math.sin(t / 1200 + i) * 2), y, w, 1, "#9cc3ea", 0.8);
    });
    const b = 20, by = bob;
    r(b + 16, 74 + by, 2, 20, "#5a3518"); r(b + 18, 76 + by, 11, 11, "#ece5d2"); r(b + 18, 86 + by, 11, 1, "#cfc6b0");
    person(b + 6, 80 + by, "#6c8aa6"); person(b + 30, 80 + by, "#a07a4a");
    r(b, 94 + by, 46, 4, "#8a5528"); r(b + 4, 98 + by, 38, 3, "#5e3818"); r(b + 6, 101, 34, 1, "#24456f", 0.6);
    for (let i = 0; i < 4; i++) r(b - 12 + i * 3, 94 + by, 1, 10, "#efe2c2", 0.7);
    for (let j = 0; j < 3; j++) r(b - 12, 95 + j * 4 + by, 10, 1, "#efe2c2", 0.7);
    bands([[112, 2, "#8f7048"], [114, 21, "#c9a46a"]]);
    for (const [x, y, w, h] of [[22, 118, 42, 10], [136, 122, 34, 8], [196, 117, 30, 8]]) r(x, y, w, h, "#d8b67c");
    for (const [x, y] of [[40, 126], [90, 120], [150, 130], [212, 124], [118, 116]]) r(x, y, 3, 2, "#8a8aa0");
    r(4, 124, 16, 6, "#6e6e82"); r(6, 122, 10, 2, "#808096");
    reeds(10, 124); reeds(226, 126); reeds(160, 120);
    jesus(176, 112);
  }

  function start(canvas) {
    ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) { draw(0); return; }
    let last = -1;
    const loop = (t) => {
      if (t - last > 66) { last = t; draw(t); }   // ~15 fps is plenty for pixel shimmer
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  return { start };
})();
