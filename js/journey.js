// The journey map: a small left-to-right strip across the top of the screen, inspired
// by Bobby's 3D-printed bookmark. A dotted road joins the places of Jesus's ministry,
// each with a tiny line icon. The road you've walked turns gold, and a glowing marker
// shows where you are now.
//
//   Journey.mount(el);  Journey.set(position)   // position: stop index, fractional between stops
const Journey = (() => {
  const STOPS = [
    { name: "Nazareth", icon: "house" },
    { name: "Jordan River", icon: "waves" },
    { name: "Judean Wilderness", icon: "hills" },
    { name: "Cana", icon: "jar" },
    { name: "Sea of Galilee", icon: "lake" },
    { name: "Sermon on the Mount", icon: "mount" },
    { name: "Jacob's Well", icon: "well" },
    { name: "Jericho", icon: "palm" },
    { name: "Jerusalem", icon: "tomb" },
  ];
  const W = 380, H = 50, X0 = 16, X1 = W - 16;
  // a gently wandering road, like the bookmark's path
  const yAt = (i) => 30 + Math.sin(i * 1.3) * 5;
  const xAt = (i) => X0 + (i / (STOPS.length - 1)) * (X1 - X0);
  const ICON = {
    house: (x, y) => `<path d="M${x - 6} ${y}v-6l6-5 6 5v6zM${x - 1.5} ${y}v-4h3v4"/>`,
    waves: (x, y) => [0, 4].map((d) => `<path d="M${x - 8} ${y - 2 - d}q2-2 4 0t4 0 4 0 4 0"/>`).join(""),
    hills: (x, y) => `<path d="M${x - 10} ${y}l5-8 3 4 3-6 7 10"/>`,
    jar: (x, y) => `<path d="M${x - 3} ${y - 12}h6M${x - 2} ${y - 12}v2q-4 2-3 6t5 4 5-4-3-6v-2"/>`,
    lake: (x, y) => `<path d="M${x - 5} ${y - 13}q7-3 8 4t-2 9-6-1-3-7 3-5z"/>`,
    mount: (x, y) => `<path d="M${x - 10} ${y}l10-11 10 11M${x} ${y - 11}v-6M${x - 2.5} ${y - 15}h5"/>`,
    well: (x, y) => `<path d="M${x - 5} ${y}v-6h10v6zM${x - 5} ${y - 10}h10M${x - 4} ${y - 10}v4M${x + 4} ${y - 10}v4M${x - 6} ${y - 12}l6-3 6 3"/>`,
    palm: (x, y) => `<path d="M${x} ${y}q1-6 0-11M${x} ${y - 11}q-5-1-7 2M${x} ${y - 11}q5-1 7 2M${x} ${y - 11}q-3-4-6-4M${x} ${y - 11}q3-4 6-4"/>`,
    tomb: (x, y) => `<path d="M${x - 9} ${y}q0-9 7-9t7 9M${x - 4} ${y}v-4q0-2 2-2t2 2v4"/><circle cx="${x + 7}" cy="${y - 3}" r="3"/><path d="M${x + 4} ${y - 18}v8M${x + 2} ${y - 15}h4M${x + 9} ${y - 16}v6M${x + 7.5} ${y - 14}h3"/>`,
  };
  let root = null, marker = null, done = null, label = null, last = -1;
  function pathD(upto) {
    let d = `M${xAt(0)} ${yAt(0)}`;
    const n = Math.floor(upto), f = upto - n;
    for (let i = 1; i <= Math.min(n, STOPS.length - 1); i++) d += `L${xAt(i)} ${yAt(i)}`;
    if (f > 0 && n < STOPS.length - 1) d += `L${xAt(n) + (xAt(n + 1) - xAt(n)) * f} ${yAt(n) + (yAt(n + 1) - yAt(n)) * f}`;
    return d;
  }
  function mount(el) {
    root = el;
    const stops = STOPS.map((s, i) => {
      const x = xAt(i), y = yAt(i);
      return `<g class="jm-stop" data-i="${i}"><g class="jm-icon">${ICON[s.icon](x, y - 6)}</g><circle class="jm-dot" cx="${x}" cy="${y}" r="2.6"/></g>`;
    }).join("");
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
      <path class="jm-road" d="${pathD(STOPS.length - 1)}"/>
      <path class="jm-done" d=""/>
      ${stops}
      <circle class="jm-here" r="5"/><circle class="jm-here-core" r="2.6"/>
    </svg><div class="jm-label"></div>`;
    marker = el.querySelectorAll(".jm-here, .jm-here-core");
    done = el.querySelector(".jm-done");
    label = el.querySelector(".jm-label");
    last = -1;
  }
  function set(pos) {
    if (!root) return;
    pos = Math.max(0, Math.min(STOPS.length - 1, pos));
    if (Math.abs(pos - last) < 0.002) return;
    last = pos;
    const n = Math.floor(pos), f = pos - n, n2 = Math.min(STOPS.length - 1, n + 1);
    const x = xAt(n) + (xAt(n2) - xAt(n)) * f, y = yAt(n) + (yAt(n2) - yAt(n)) * f;
    marker.forEach((m) => { m.setAttribute("cx", x); m.setAttribute("cy", y); });
    done.setAttribute("d", pathD(pos));
    root.querySelectorAll(".jm-stop").forEach((g) => g.classList.toggle("seen", Number(g.dataset.i) <= pos + 0.01));
    const near = Math.round(pos);
    label.textContent = STOPS[near].name;
    label.style.left = `${xAt(near)}px`;
  }
  return { mount, set, STOPS };
})();
