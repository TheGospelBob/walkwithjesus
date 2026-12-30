// Simon and Andrew: the rigged clay figures, animated in code.
// Legs: each foot follows a path (planted on the ground at exactly his speed, then swung through) and the
// hip and knee are solved from it, so feet never skate. Upper body: every joint is a small spring that
// chases its pose, so motion overlaps and settles instead of snapping.
const Simon = (() => {
  const UP = ["hips", "spine", "chest", "neck", "head", "upper_armL", "forearmL", "handL", "upper_armR", "forearmR", "handR"], LEG = ["thigh", "shin", "foot"];
  const { sin, cos, PI, max, min, abs, exp, acos, atan2, sqrt } = Math, TAU = PI * 2;
  const mix = (a, b, k) => a + (b - a) * k, sat = (x) => min(1, max(0, x)), ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  function make(gltf, height, own = {}) {
    const O = Object.assign({ arm: 1, tempo: 1, sway: 1, first: 0, quick: 1 }, own);   // each man's own way of moving
    const model = gltf.scene, group = new THREE.Group(), rig = new THREE.Group(); group.add(rig); rig.add(model); model.updateMatrixWorld(true);
    model.traverse((n) => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; n.frustumCulled = false; const o = n.material; n.material = new THREE.MeshStandardMaterial({ map: o.map, roughness: 0.72, metalness: 0 }); n.material.map.anisotropy = 8; } });
    const box = new THREE.Box3().setFromObject(model), k = height / (box.max.y - box.min.y); model.scale.setScalar(k); model.updateMatrixWorld(true);
    const J = {}, pos = {}; model.traverse((n) => { if (n.isBone && (UP.includes(n.name) || LEG.includes(n.name.slice(0, -1)))) { const w = n.getWorldQuaternion(new THREE.Quaternion()), p = n.parent.getWorldQuaternion(new THREE.Quaternion()); J[n.name] = { b: n, w, pi: p.invert(), a: [0, 0, 0], v: [0, 0, 0] }; pos[n.name] = n.getWorldPosition(new THREE.Vector3()); } });
    // leg measurements from the figure itself
    const legs = ["L", "R"].map((s) => { const h = pos["thigh" + s], kn = pos["shin" + s], f = pos["foot" + s], ang = (a, b) => -atan2(b.z - a.z, a.y - b.y); return { s, l1: Math.hypot(kn.y - h.y, kn.z - h.z), l2: Math.hypot(f.y - kn.y, f.z - kn.z), a1: ang(h, kn), a2: ang(kn, f), hip: h, ank: f, foot: [0, 0, 0] }; });
    const LEN = legs[0].l1 + legs[0].l2, HIP = legs[0].hip.y - legs[0].ank.y, TOE = max(0.12, LEN * 0.34);
    const e = new THREE.Euler(), r = new THREE.Quaternion(), S = { ph: 0, t: 0, run: 0, move: 0, air: 0, vy: 0, lean: 0, leanV: 0, drop: 0, dropV: 0, reach: 0, wave: 0, skid: 0, sx: 0, idle: 0, side: 1, still: 0, fid: 0, fk: O.first, puffed: 0, br: O.first, edge: 0, fall: 0, look: 0, lookV: 0, tw: 1, foot: 0 };
    const apply = (n, x, y, z) => { const j = J[n]; r.setFromEuler(e.set(x, y, z, "ZXY")); j.b.quaternion.copy(j.pi).multiply(r).multiply(j.w); };
    // where a foot is at phase u of a stride: [forward, up, pitch]
    function stride(u, len, duty, lift, run) {
      if (u < duty) { const s = u / duty, off = ss(0.52, 1, s) * mix(0.55, 0.85, run), pitch = -mix(0.30, 0.10, run) * (1 - ss(0, 0.22, s)) + off; return [len * (0.5 - s), TOE * sin(max(0, pitch)) * 0.8, pitch]; }
      const s = (u - duty) / (1 - duty), m = -len * min(1.35, (1 - duty) / duty), s2 = s * s, s3 = s2 * s, z = -len / 2 * (2 * s3 - 3 * s2 + 1) + m * (s3 - 2 * s2 + s) + len / 2 * (3 * s2 - 2 * s3) + m * (s3 - s2), p0 = mix(0.55, 0.85, run);
      return [z, lift * sin(PI * Math.pow(s, 0.78)) + TOE * sin(p0) * 0.8 * (1 - ss(0, 0.55, s)), mix(p0, -mix(0.30, 0.10, run), ss(0.15, 0.95, s)) + 0.35 * run * sin(PI * s)];
    }
    function pose(o, dt) {
      const n = Math.ceil(dt / 0.009) || 1; dt /= n; for (let i = 0; i < n; i++) step(o, dt, i === 0); solve(o);
    }
    const P = {}; // targets for the upper body
    function step(o, dt, first) {
      S.t += dt; const near = (k) => 1 - exp(-k * dt), v = o.speed, air = o.mode === "air";
      S.sx += (v - S.sx) * near(18); S.run += (ss(2.0, 4.6, v) - S.run) * near(9); S.move += (sat(v / 0.9) - S.move) * near(air ? 6 : 13); S.air += ((air ? 1 : 0) - S.air) * near(air ? 20 : 17); S.vy += (max(-1.4, min(1.2, o.vy / 10)) - S.vy) * near(15); S.skid += ((o.skid && !air ? 1 : 0) - S.skid) * near(16); S.wave += ((o.wave ? 1 : 0) - S.wave) * near(9);
      // lean into speeding up, sit back when braking
      const want = max(-0.24, min(0.2, (o.acc || 0) * 0.0042)); S.leanV += ((want - S.lean) * 150 - S.leanV * 22) * dt; S.lean += S.leanV * dt;
      // a landing pushes the hips down into bent knees, then they rise again
      if (first && o.land) S.dropV += LEN * (1.2 + 4.2 * o.land); S.dropV += (-S.drop * 210 - S.dropV * 25) * dt; S.drop += S.dropV * dt;
      if (first && o.reach) S.reach = 0.5; S.reach = max(0, S.reach - dt);
      // which foot he takes off from decides which knee leads, so no two jumps in a row look the same
      if (air && !S.was) { S.side = sin(S.ph * TAU) >= 0 ? 1 : -1; } S.was = air;
      // running hard leaves him breathing hard for a while
      S.puffed += (S.run - S.puffed) * (1 - exp(-dt * (S.run > S.puffed ? 0.22 : 0.16))); S.br += dt * mix(1.9, 5.2, S.puffed) * O.tempo; S.edge += ((o.edge && !air && v < 0.4 ? o.edge : 0) - S.edge) * near(8); S.fall += ((air && o.vy < -9.5 ? 1 : 0) - S.fall) * near(5);
      S.lookV += (((o.look || 0) - S.look) * 60 - S.lookV * 15) * dt; S.look += S.lookV * dt; if (o.turning && v < 0.6 && !air) S.tw = 0; S.tw = min(1, S.tw + dt * 3.4);
      // left alone, he finds something to do with his hands
      const rest_ = o.idle && v < 0.15 && !air && !o.act && !o.wave && !S.reach && abs(S.edge) < 0.1 && abs(S.look) < 0.2; S.still = rest_ ? S.still + dt : 0; if (S.fid > 0) { S.fid = rest_ ? S.fid - dt : min(S.fid, 0.25) - dt; if (S.fid <= 0) { S.fid = 0; S.still = -1.5 - 2.5 * ((S.fk * 0.37) % 1); } } else if (S.still > 3.0) { S.fk++; S.fid = S.fl = [3.4, 3.2, 2.6, 4.2, 2.8][S.fk % 5]; }
      S.duty = mix(0.60, 0.29, S.run); S.len = LEN * mix(0.86, 1.42, S.run) * sat(0.25 + v / 2); if (!air) S.ph = (S.ph + dt * v * S.duty / max(0.05, S.len)) % 1; else S.ph = (S.ph + dt * 0.25) % 1;
      const a = sin(S.ph * TAU), c = cos(S.ph * TAU), al = sin(S.ph * TAU - 0.45), R = S.run, M = S.move * (1 - S.air) * (1 - S.skid), A = S.air, b = sin(S.br) * (1 + 1.6 * S.puffed), look = sin(S.t * 0.43) * sin(S.t * 0.29 + 1), I = (1 - S.move) * (1 - A), up = sat(S.vy * 1.1 + 0.15), dn = sat(-S.vy), sp = sat(S.sx / 5);
      // one foot is forward when a is high: the opposite arm swings with it
      const sw = mix(0.42, 0.98, R) * M * O.arm, el = mix(0.30, 1.62, R), set = (n, x, y, z) => { P[n] = [x, y, z]; };
      set("hips", 0.02 * M, -0.16 * a * M * mix(0.6, 1, R), 0.060 * c * M * O.sway + 0.018 * sin(S.t * 0.8) * I);
      set("spine", mix(0.03, 0.20, R) * M + S.lean + A * (0.10 * up + 0.04 - 0.05 * dn) - 0.16 * S.skid + S.drop / LEN * 0.7, 0.10 * a * M, -0.045 * c * M * O.sway - 0.014 * sin(S.t * 0.8) * I);
      set("chest", 0.022 * b * I + 0.03 * R * M + S.drop / LEN * 0.35 + 0.05 * A * dn, 0.17 * al * M * mix(0.7, 1, R), 0);
      set("neck", -0.04 * R * M - S.lean * 0.4 - S.drop / LEN * 0.4, -0.08 * a * M, 0);
      set("head", -0.09 * R * M - S.lean * 0.4 - S.drop / LEN * 0.4 - 0.10 * up * A + 0.12 * dn * A + 0.012 * b * I, -0.06 * al * M + 0.24 * look * I, 0.02 * c * M);
      for (const q of [1, -1]) { const L = q > 0 ? "L" : "R", f = al * q, back = q * S.side > 0 ? 1 : 0;
        // on the ground: swing; in the air: one arm drives up, both open out as he drops; at rest: hang and breathe
        let x = f * sw + 0.20 * R * M, z = -q * mix(0.13, 0.10, M), y = 0, fx = -(el + mix(0.10, 0.34, R) * -f) * M - (0.20 + 0.03 * b) * I;
        const jx = back ? mix(-0.10, 0.95, up) : mix(-0.75, -1.85, up) * mix(0.7, 1, sp), jz = q * mix(0.10, 0.62, dn), jf = back ? -0.75 : mix(-0.65, -1.15, up); x = mix(x, jx, A) + (0.035 * sin(S.br + 0.5 * q) * (1 + S.puffed) - 0.03) * I; z = mix(z, jz, A) + q * 0.22 * S.drop / LEN * 3; fx = mix(fx, jf, A);
        x = mix(x, back ? 0.35 : -0.55, S.skid); z = mix(z, q * 0.42, S.skid); fx = mix(fx, -0.7, S.skid);
        if (q < 0) { const g = sin(sat(S.reach / 0.5) * PI); x = mix(x, -1.35, g); fx = mix(fx, -0.45, g); x = mix(x, -2.55, S.wave); z = mix(z, -0.35, S.wave); fx = mix(fx, -0.35, S.wave); y = 0; }
        set("upper_arm" + L, x, y, z); P["forearm" + L] = [fx, 0, q < 0 ? 0.34 * sin(S.t * 6.5) * S.wave : 0]; P["hand" + L] = [-0.10 * M * f - 0.08, 0, 0]; }
      // the trunk twists into a jump, away from the leading knee
      P.chest[1] += 0.20 * S.side * A * (0.4 + 0.6 * up); P.spine[1] += 0.10 * S.side * A; P.head[1] -= 0.18 * S.side * A * (0.4 + 0.6 * up);
      // a long drop: both arms go up and wheel for balance
      if (S.fall > 0.01) for (const q of [1, -1]) { const L = q > 0 ? "L" : "R", k = S.fall * A, w = S.t * 9 + q * 1.3; P["upper_arm" + L] = [mix(P["upper_arm" + L][0], -2.2 + 0.45 * sin(w), k), 0, mix(P["upper_arm" + L][2], -q * 0.10 + 0.35 * cos(w), k)]; P["forearm" + L][0] = mix(P["forearm" + L][0], -0.45, k); }
      // toes over the edge: he sways and catches himself
      if (abs(S.edge) > 0.01) { const k = abs(S.edge), d = S.edge, w = S.t * 7.5; P.spine[0] = mix(P.spine[0], (d > 0 ? -0.10 : 0.12) + 0.10 * sin(w), k); P.chest[0] += 0.05 * sin(w + 0.8) * k; P.head[0] += 0.16 * k; for (const q of [1, -1]) { const L = q > 0 ? "L" : "R"; P["upper_arm" + L] = [mix(P["upper_arm" + L][0], -0.35 + 0.55 * sin(w + q * 1.2), k), 0, mix(P["upper_arm" + L][2], q * (1.05 + 0.22 * cos(w + q)), k)]; P["forearm" + L][0] = mix(P["forearm" + L][0], -0.40, k); } }
      // small habits while he waits: wiping his brow, a stretch, a hand to his beard, a hand on the hip, rolling a shoulder
      if (S.fid > 0) { const n = S.fk % 5, u = 1 - S.fid / S.fl, k = ss(0, 0.20, u) * (1 - ss(0.80, 1, u)), g = (j, x, y, z) => { const q = P[j]; P[j] = [mix(q[0], x, k), mix(q[1], y, k), mix(q[2], z, k)]; }, s = sin(u * TAU);
        if (n === 0) { g("upper_armR", -1.80 + 0.10 * s, 0, -0.30); g("forearmR", -1.42 - 0.22 * s, 0, -0.10); g("head", -0.05, 0.42 * s, 0); g("chest", -0.04, 0.16 * s, 0); g("upper_armL", 0.25, 0, 0.42); g("forearmL", -1.15, 0, 0); }
        else if (n === 1) { for (const q of [1, -1]) { const L = q > 0 ? "L" : "R"; g("upper_arm" + L, -2.95 + 0.1 * s, 0, q * 0.16); g("forearm" + L, -0.40 + 0.35 * ss(0.3, 0.6, u), 0, 0); } g("spine", -0.17, 0.05 * s, 0.05 * s); g("chest", -0.14, 0, 0); g("head", -0.28, 0, 0.04 * s); }
        else if (n === 2) { g("upper_armR", -1.0, 0, 0); g("forearmR", -1.80 + 0.09 * sin(S.t * 5), 0, -0.32); g("head", 0.10, 0.12, 0.05); g("spine", 0.05, 0, 0.03); }
        else if (n === 3) { g("upper_armL", 0.28, 0, 0.50); g("forearmL", -1.25, 0, 0); g("hips", 0, 0.05, 0.075); g("spine", 0.02, 0, -0.085); g("head", 0.02, -0.34 * s, 0.03); g("upper_armR", 0.02, 0, -0.12); }
        else { const w = u * TAU * 2; g("upper_armL", 0.35 * sin(w), 0, 0.24 + 0.16 * cos(w)); g("upper_armR", 0.35 * sin(w + 0.4), 0, -0.24 - 0.16 * cos(w)); g("head", 0.05, 0, 0.16 * s); g("chest", -0.04 - 0.05 * sin(w), 0, 0); } }
      // his eyes go to whoever is speaking or waving; the head leads and the chest follows a little
      P.head[1] += 0.62 * S.look; P.neck[1] += 0.20 * S.look; P.chest[1] += 0.16 * S.look * (1 - M);
      if (o.act) Object.assign(P, o.act); S.sink = (S.sink || 0) + ((o.sink || 0) - (S.sink || 0)) * near(7);   // a held task, such as hauling or rowing
      for (const n of UP) { if (!J[n]) continue; const j = J[n], hz = n.startsWith("hand") ? 13 : n.startsWith("fore") ? 19 : n.startsWith("upper") ? 23 : 25; for (let i = 0; i < 3; i++) { j.v[i] += ((P[n][i] - j.a[i]) * hz * hz - 2 * 0.82 * hz * j.v[i]) * dt; j.a[i] += j.v[i] * dt; } }
    }
    function solve() {
      const R = S.run, M = S.move, A = S.air, up = sat(S.vy * 1.1 + 0.15), dn = sat(-S.vy), sp = sat(S.sx / 4);
      // hips: a little sunk so knees stay soft; they rise and fall twice each stride
      const bob = LEN * mix(0.022, 0.075, R) * -cos((S.ph * 2 - S.duty) * TAU), hip = HIP - LEN * (0.022 + 0.035 * M + 0.030 * R * M) * (1 - A) + bob * M * (1 - A) * (1 - S.skid) - LEN * 0.10 * S.skid - (S.sink || 0) * HIP - max(-LEN * 0.03, min(LEN * 0.42, S.drop)), y0 = hip - HIP;
      rig.position.y = y0;
      legs.forEach((g, i) => {
        const lead = i === (S.side > 0 ? 1 : 0); const w = stride((S.ph + i * 0.5) % 1, S.len, S.duty, LEN * mix(0.17, 0.50, R), R), rest = [(i ? -0.055 : 0.055) * LEN, 0, 0], q = i ? 1 : 0; let f = [0, 1, 2].map((n) => mix(rest[n], w[n], M));
        const sk = q ? [0.52 * LEN, 0, -0.22] : [0.02 * LEN, TOE * 0.25, 0.3]; f = f.map((x, n) => mix(x, sk[n], S.skid));
        // in the air the front knee drives up, the back leg trails, and both reach down for the landing
        if (S.tw < 1 && M < 0.5) { const s = sin(PI * sat(S.tw * 1.9 - i * 0.9)); f[1] += LEN * 0.13 * s * (1 - A); f[2] += 0.22 * s * (1 - A); }   // he steps round; he does not spin on the spot
        const rise = lead ? [0.52 * LEN * mix(0.4, 1, sp), 0.50 * LEN, 0.15] : [-0.62 * LEN * mix(0.3, 1, sp), 0.12 * LEN, 0.95], top = lead ? [0.40 * LEN * mix(0.6, 1, sp), 0.40 * LEN, 0.05] : [-0.50 * LEN * mix(0.4, 1, sp), 0.34 * LEN, 0.95], fall = lead ? [0.36 * LEN * mix(0.4, 1, sp), 0.08 * LEN, -0.12] : [-0.26 * LEN * mix(0.4, 1, sp), 0.20 * LEN, 0.55], jm = top.map((x, n) => mix(mix(x, rise[n], up), fall[n], dn)); f = f.map((x, n) => mix(x, jm[n], A));
        const tz = f[0], ty = hip - f[1], D = min((g.l1 + g.l2) * 0.998, max(abs(g.l1 - g.l2) + 0.02, sqrt(tz * tz + ty * ty))), phi = -atan2(tz, ty), al = acos(max(-1, min(1, (g.l1 * g.l1 + D * D - g.l2 * g.l2) / (2 * g.l1 * D)))), be = acos(max(-1, min(1, (g.l2 * g.l2 + D * D - g.l1 * g.l1) / (2 * g.l2 * D)))), T = phi - al - g.a1, K = phi + be - g.a2 - T, h = J.hips.a, tilt = h[0];
        apply("thigh" + g.s, T - tilt, -h[1] * 0.9, -h[2] * 0.9); apply("shin" + g.s, K, 0, 0); apply("foot" + g.s, f[2] - T - K, 0, 0); g.foot = f;
      });
      for (const n of UP) if (J[n]) apply(n, ...J[n].a);
    }
    return { group, pose, J, model, S, legs, LEN, HIP };
  }
  return { make };
})();
