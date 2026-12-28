// Village edge scenery MOCKUP (2026-12-12, thread "Improve the village edge scenery"). Not live.
// Replaces the flat stretched rock plane, the box cliffs and the cut-off slab band around Nazareth with one soft
// clay terrain that falls away or rises past each edge, plus rounded clay terrace banks inside the village.
// Turned on with localStorage wwj.edges = "A" (red clay cliffs) or "B" (soft rolling hills),
// and wwj.banks = "1" (rounded earth banks) or "2" (rounded fieldstone walls). Off = the old edges.
const VGEdges = (() => {
  const mode = () => { try { const v = localStorage.getItem("wwj.edges"); return v === "old" ? "" : v || "B"; } catch (_) { return "B"; } };   // Bobby picked B, soft rolling hills (2026-12-12)
  const banksMode = () => { try { const v = localStorage.getItem("wwj.banks"); return v === "old" ? "" : v || "2"; } catch (_) { return "2"; } };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
  function vnoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 5.2, z * 2.1 + 1.3) * 0.3 + vnoise(x * 4.3 + 9.1, z * 4.3 + 7.7) * 0.15;

  // the clay palette
  const C = {
    dry: new THREE.Color("#bf9a68"), dry2: new THREE.Color("#a98858"), grass: new THREE.Color("#8f9a48"), grass2: new THREE.Color("#a3a352"),
    red: new THREE.Color("#a85e3c"), red2: new THREE.Color("#bf7a52"), ochre: new THREE.Color("#d39a5c"), cream: new THREE.Color("#e2c08a"),
    far: new THREE.Color("#b9a488"), farG: new THREE.Color("#a3a07a"), haze: new THREE.Color("#e6d2b2"),
  };

  // one material for every terrain piece: vertex colours, the village dirt/turf grain on flat ground (world xz, the same
  // tiles as the village floor) and the rocky hill grain on steep faces (side projections), so it reads as one clay world
  const MATS = {};
  function terrainMat(two) {
    if (MATS[two ? 2 : 1]) return MATS[two ? 2 : 1];
    let MAT;
    const T = VG.textures ? VG.textures() : null;
    const ld = new THREE.TextureLoader(), v = "?v=" + (window.WWJ_BUILD || "");
    const tex = (n) => { const t = ld.load(`data/tex/toy/${n}.jpg${v}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };
    const dirt = tex("dirt"), turf = tex("turf"), hill = tex("hill");
    MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: two ? THREE.DoubleSide : THREE.FrontSide });
    MAT.onBeforeCompile = (sh) => {
      sh.uniforms.uDirt = { value: dirt }; sh.uniforms.uTurf = { value: turf }; sh.uniforms.uHillT = { value: hill };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vEdW; varying vec3 vEdN; attribute float green;\nvarying float vGreen;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvEdW = (modelMatrix * vec4(transformed, 1.0)).xyz; vEdN = normalize(mat3(modelMatrix) * objectNormal); vGreen = green;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vEdW; varying vec3 vEdN; varying float vGreen; uniform sampler2D uDirt; uniform sampler2D uTurf; uniform sampler2D uHillT;")
        .replace("#include <color_fragment>", `#include <color_fragment>
vec3 en = normalize(vEdN); float steep = smoothstep(0.55, 0.85, 1.0 - en.y);
vec2 fw = vec2(vEdW.x, -vEdW.z);
vec3 flatT = mix(texture2D(uDirt, fw / 2.6).rgb / 0.55, texture2D(uTurf, fw / 5.5).rgb / 0.42, vGreen);
vec3 sideT = texture2D(uHillT, vec2(vEdW.x + vEdW.z, vEdW.y) / 6.0).rgb / 0.62;
vec3 grain = mix(flatT, sideT, steep);
diffuseColor.rgb *= mix(vec3(1.0), clamp(grain, 0.4, 1.6), 0.9);` + (typeof VGProps !== "undefined" && VGProps.enabled ? `
float el = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(el), diffuseColor.rgb, 0.6) * vec3(1.16, 1.14, 1.10), 1.0 - vGreen);` : ""));
    };
    MATS[two ? 2 : 1] = MAT; return MAT;
  }

  // the height of the land outside the village. d* = metres past each inner edge of the solid border strips.
  function profile(M, W, D) {
    const A = M === "A";
    const west = (d, x, z) => {          // A: a soft rim, then an eroded red cliff down to the valley, a far ridge across it
      const rim = 0.35 * Math.sin(Math.PI * Math.min(d, 2.5) / 2.5) * (0.7 + 0.6 * fbm(z * 0.3, 1));
      const n = fbm(z * 0.18, x * 0.18);
      if (A) {
        const edge = 2.9 + n * 1.2, gul = Math.sin(z * 0.9 + n * 6) * 0.35;      // gullies, not shelves (no steps)
        const drop = -10 * Math.pow(ss(edge, edge + 3.8 + gul, d), 0.8);
        const ridge = 4.5 * ss(42, 75, d) * (0.6 + 0.8 * fbm(z * 0.05, 3));
        return rim * (1 - ss(edge - 0.4, edge + 0.6, d)) + drop + (fbm(x * 0.07, z * 0.07) - 0.5) * 1.6 * ss(10, 20, d) + ridge;
      }
      const fall = -7.5 * ss(2.6, 26, d), roll = (fbm(x * 0.09, z * 0.09) - 0.5) * 2.2 * ss(3, 12, d), ridge = 5 * ss(45, 80, d) * (0.6 + 0.8 * fbm(z * 0.05, 3));
      return rim * 0.6 + fall + roll + ridge;
    };
    const south = (d, x, z) => {          // the hill falls away to the south (Nazareth sat up in the hills)
      const n = fbm(x * 0.12, z * 0.12);
      const rim = 0.25 * Math.sin(Math.PI * Math.min(d, 1.6) / 1.6);
      if (A) return rim - 5.5 * Math.pow(ss(1.2, 9 + n * 4, d), 1.1) - 3 * ss(14, 40, d) + (n - 0.5) * 1.4 * ss(4, 12, d) + 5 * ss(55, 90, d);
      return rim - 4.5 * ss(1.0, 22, d) + (fbm(x * 0.08, z * 0.08) - 0.5) * 2.6 * ss(3, 12, d) - 2 * ss(25, 45, d) + 5 * ss(55, 90, d);
    };
    const east = (d, x, z) => {           // the land rises: A red bluffs, B soft grassy hills
      const n = fbm(x * 0.15, z * 0.15);
      if (A) return 0.2 + 3.6 * ss(0.4, 4.5 + n * 2, d) + 2.5 * ss(10, 26, d) * fbm(z * 0.08, 2) + (n - 0.5) * 0.9;
      return 0.15 + 2.2 * ss(0.2, 10, d) + 3.5 * ss(10, 32, d) * fbm(z * 0.06, 4) + (fbm(x * 0.1, z * 0.1) - 0.5) * 1.6 * ss(2, 8, d);
    };
    const north = (d, x, z) => -0.62 - 3 * ss(6, 30, d);   // hidden under the hillside backdrop (which has its own ground)
    const IN = { w: 2.5, e: W - 1.5, s: D - 0.8, n: 1.5 };
    return (x, z) => {
      const dw = IN.w - x, de = x - IN.e, ds = z - IN.s, dn = IN.n - z;
      if (dw <= 0 && de <= 0 && ds <= 0 && dn <= 0) return { h: -1, inside: true };
      const parts = [];
      if (dw > 0) parts.push([dw, west(dw, x, z)]);
      if (de > 0) parts.push([de, east(de, x, z)]);
      if (ds > 0) parts.push([ds, south(ds, x, z)]);
      if (dn > 0) parts.push([dn, north(dn, x, z)]);
      let sw = 0, sh = 0; for (const [d, h] of parts) { const w = d * d + 1e-4; sw += w; sh += h * w; }
      return { h: sh / sw, inside: false, dw, de, ds, dn };
    };
  }

  // coordinates: dense (0.5 m) near the village edges, coarser far out
  function axis(a0, a1, edges) {
    const out = []; let a = a0;
    while (a < a1) {
      out.push(a);
      let dmin = 1e9; for (const e of edges) dmin = Math.min(dmin, Math.abs(a - e));
      const step = dmin < 6 ? 0.6 : dmin < 16 ? 1.2 : dmin < 40 ? 2.6 : 5;
      let n = a + step; for (const e of edges) if (a < e && n > e) n = e;   // land exactly on each edge
      a = n;
    }
    out.push(a1); return out;
  }

  function terrain(M, W, D) {
    const H = profile(M, W, D);
    const xs = axis(-95, W + 85, [0, 2.5, W - 1.5, W]), zs = axis(-40, D + 85, [0, 1.5, D - 0.8, D]);
    const NX = xs.length, NZ = zs.length, pos = new Float32Array(NX * NZ * 3), col = new Float32Array(NX * NZ * 3), grn = new Float32Array(NX * NZ);
    const hs = new Float32Array(NX * NZ), ins = new Uint8Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, r = H(xs[i], zs[j]); hs[k] = r.h; ins[k] = r.inside ? 1 : 0;
      pos[k * 3] = xs[i]; pos[k * 3 + 1] = r.h; pos[k * 3 + 2] = zs[j];
    }
    const idx = [];
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
      if (ins[a] && ins[b] && ins[c] && ins[d]) continue;      // the village slab covers these
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // colours from height and slope: red clay strata on steep faces, dry tan ground, green patches, hazier far away
    const nr = g.attributes.normal.array, tmp = new THREE.Color();
    for (let k = 0; k < NX * NZ; k++) {
      const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], steep = ss(0.35, 0.75, 1 - nr[k * 3 + 1]);
      const n = fbm(x * 0.13, z * 0.13), n2 = fbm(x * 0.05 + 3, z * 0.05 + 7);
      let gr = M === "A" ? ss(0.45, 0.7, n2) * 0.85 : ss(0.32, 0.6, n2);
      gr *= 1 - steep;
      tmp.copy(C.dry).lerp(C.dry2, ss(0.3, 0.7, n)).lerp(C.cream, ss(0.62, 0.8, fbm(x * 0.31 + 4, z * 0.31)) * 0.45);
      const cliff = new THREE.Color();
      if (M === "A") { const band = Math.sin(y * 2.6 + fbm(x * 0.2, z * 0.2) * 3) * 0.5 + 0.5; cliff.copy(C.red).lerp(C.red2, ss(0.2, 0.6, band)).lerp(C.cream, ss(0.85, 1, band) * 0.7); }
      else cliff.copy(C.dry2).lerp(C.red2, 0.35 + band2(y, x, z) * 0.3);
      tmp.lerp(cliff, steep);
      // far land fades toward the haze colour a little (the fog does the rest)
      const dist = Math.max(-x, x - W, z - D, -z, 0); tmp.lerp(gr > 0.4 ? C.farG : C.far, ss(30, 90, dist) * 0.45);
      tmp.lerp(C.haze, ss(-1.5, -10, y) * (M === "A" ? 0.5 : 0.4));          // low land sits in the valley haze
      col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b; grn[k] = gr;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("green", new THREE.BufferAttribute(grn, 1));
    const m = new THREE.Mesh(g, terrainMat()); m.receiveShadow = true; m.castShadow = false; m.name = "edgeTerrain";
    m.userData.height = (x, z) => H(x, z).h;
    return m;
  }
  const band2 = (y, x, z) => Math.sin(y * 1.7 + fbm(x * 0.2, z * 0.2) * 3) * 0.5 + 0.5;

  // instanced lumps in 16 m chunks, so the camera only draws the chunks it can see
  function chunked(geo, mat, list, place, color, cast) {
    const cells = new Map(), grp = new THREE.Group();
    for (const a of list) { const k = Math.floor(a[0] / 16) + "," + Math.floor(a[2] / 16); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(a); }
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (const L of cells.values()) {
      const im = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach((a, i) => { place(a, mt, q, e); im.setMatrixAt(i, mt); if (color) im.setColorAt(i, color(a, c)); });
      im.castShadow = !!cast; im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im);
    }
    return grp;
  }
  // rounded clay boulders and scrub, instanced
  function lumpGeo(seed, r, flat, det = 2) {
    const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.78 + 0.34 * fbm(x * 2.2 + seed, z * 2.2 + y * 1.7 + seed * 3) + 0.12 * vnoise(x * 6 + seed, y * 6 + z * 5);
      p.setXYZ(i, x * n, Math.max(y * n * flat, -0.25 * r), z * n);
    }
    g.computeVertexNormals(); return g;
  }
  function scatter(M, W, D, height) {
    const grp = new THREE.Group(), rock = [], scrub = [], trees = [];
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const spot = (x, z) => { const h = height(x, z); return h; };
    const slopeAt = (x, z) => Math.hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5));
    for (let i = 0; i < 1000; i++) {
      // ring around the village, denser near it
      const side = rnd(), t = rnd(), d = Math.pow(rnd(), 1.6) * 32 + 0.3;
      let x, z;
      if (side < 0.32) { x = 2.5 - d; z = -5 + t * (D + 15); }
      else if (side < 0.55) { x = W - 1.5 + d; z = -5 + t * (D + 15); }
      else if (side < 0.9) { z = D - 0.8 + d; x = -10 + t * (W + 20); }
      else { z = 1.5 - d * 0.4; x = t * W; }
      const h = spot(x, z), sl = slopeAt(x, z);
      if (x > 2.5 && x < W - 1.5 && z > 1.5 && z < D - 0.8) continue;
      const k = rnd();
      if (sl > 0.9) { if (k < 0.35) rock.push([x, h, z, 0.5 + rnd() * 1.3, rnd()]); continue; }      // cliff faces: a few lodged boulders
      if (k < 0.18) rock.push([x, h, z, 0.3 + rnd() * (d < 6 ? 0.7 : 1.4), rnd()]);
      else if (k < 0.7) scrub.push([x, h, z, 0.22 + rnd() * 0.3, rnd()]);
      else if (k < 0.73 && d > 9 && sl < 0.5 && trees.length < 14) trees.push({ x, z, y: h, s: 0.75 + rnd() * 0.4, k: "olive", bg: true });
    }
    const rg = lumpGeo(1.3, 1, 0.7, 2), sg = lumpGeo(4.1, 1, 0.75, 1);
    const rm = new THREE.MeshStandardMaterial({ color: M === "A" ? "#b98a66" : "#b7a284", roughness: 0.95 });
    const sm = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
    grp.add(chunked(rg, rm, rock, ([x, y, z, r, a], mt, q, e) => { q.setFromEuler(e.set(0, a * 6.28, (a - 0.5) * 0.4)); mt.compose(new THREE.Vector3(x, y - r * 0.15, z), q, new THREE.Vector3(r * (1 + a * 0.4), r * 0.75, r)); }, null, false));
    // scrub: three lumps per bush
    const sl = []; for (const [x, y, z, r, a] of scrub) for (let j = 0; j < 2; j++) sl.push([x + Math.cos(a * 9 + j * 2.1) * r * 0.6, y, z + Math.sin(a * 9 + j * 2.1) * r * 0.6, r * (0.75 + 0.25 * j), a + j]);
    const low = chunked(sg, sm, sl, ([x, y, z, r, a], mt, q, e) => { q.setFromEuler(e.set(0, a * 3, 0)); mt.compose(new THREE.Vector3(x, y + r * 0.25, z), q, new THREE.Vector3(r, r * 0.8, r)); }, (a, c) => c.setHSL(0.17 + (a[4] % 1) * 0.06, 0.42, 0.17 + (a[4] % 1) * 0.07), false); low.name = "scrub"; low.userData.at = scrub; grp.add(low);
    return { grp, trees, rock };
  }

  // ---------------------------------------------------------------- terrace banks
  // the terrace is the same box for walking; only its sides change. 1: a rounded earth bank with a soft grassy lip
  // (leaning in, so no foot sticks out where people walk); 2: rounded fieldstones under the same lip.
  function banks(out, t, gmat, W, D, kind, all) {
    const grp = new THREE.Group(), h = t.h, base = -0.02, R = 0.2, inset = 0.08;
    const sides = [
      { a: [t.x0, t.z1], b: [t.x1, t.z1], n: [0, 1] }, { a: [t.x1, t.z0], b: [t.x0, t.z0], n: [0, -1] },
      { a: [t.x0, t.z0], b: [t.x0, t.z1], n: [-1, 0] }, { a: [t.x1, t.z1], b: [t.x1, t.z0], n: [1, 0] },
    ];
    const pos = [], col = [], grn = [], idx = [], lp = [], luv = [], lidx = [];
    const earth = new THREE.Color("#9a7250"), earth2 = new THREE.Color("#b8946a"), tmp = new THREE.Color();
    for (const S of sides) {
      const len = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), ux = (S.b[0] - S.a[0]) / len, uz = (S.b[1] - S.a[1]) / len, nx = S.n[0], nz = S.n[1];
      const NU = Math.max(2, Math.ceil(len / 0.35));
      // profile from the top (rounded lip) down the bank: [outward offset, height, isLip]
      const prof = [];
      for (let k = 0; k <= 4; k++) { const a = (k / 4) * Math.PI / 2; prof.push([-inset - R + R * Math.sin(a) + 0.0, h - R + R * Math.cos(a), 1]); }
      const NV = 7; for (let k = 1; k <= NV; k++) { const f = k / NV; prof.push([kind === "2" ? -inset - 0.16 * Math.min(1, f * 3) : -inset * (1 - f) * (1 - f), h - R - (h - R - base) * f, 0]); }   // fieldstones: the earth sits back behind them
      const P = prof.length, b0 = pos.length / 3, l0 = lp.length / 3;
      for (let iu = 0; iu <= NU; iu++) {
        const f = iu / NU, cx = S.a[0] + ux * len * f, cz = S.a[1] + uz * len * f;
        const end = Math.min(f * len, (1 - f) * len), cut = ss(0, 0.6, end);    // corners: the bank turns with its neighbour
        for (let k = 0; k < P; k++) {
          const [o, y] = prof[k], wob = k > 4 ? (fbm(cx * 1.3 + k, cz * 1.3) - 0.5) * 0.12 * cut : 0;
          const x = cx + nx * (o + wob), z = cz + nz * (o + wob);
          if (k <= 4) { lp.push(x, y, z); luv.push(x / W, 1 - z / D); }
          pos.push(x, y, z);
          const strata = Math.sin(y * 9 + fbm(cx * 0.8, cz * 0.8) * 4) * 0.5 + 0.5;
          tmp.copy(earth).lerp(earth2, strata * 0.7); col.push(tmp.r, tmp.g, tmp.b); grn.push(0);
        }
      }
      for (let iu = 0; iu < NU; iu++) for (let k = 4; k < P - 1; k++) { const a = b0 + iu * P + k, b = a + P; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const li0 = lidx.length;
      for (let iu = 0; iu < NU; iu++) for (let k = 0; k < 4; k++) { const a = l0 + iu * 5 + k, b = a + 5; lidx.push(a, a + 1, b, b, a + 1, b + 1); }
      { // face the lip up and out (gmat is single sided)
        const V = (i) => new THREE.Vector3(lp[i * 3], lp[i * 3 + 1], lp[i * 3 + 2]), [i0, i1, i2] = lidx.slice(li0 + 6, li0 + 9);
        const nrm = V(i1).sub(V(i0)).cross(V(i2).sub(V(i0)));
        if (nrm.x * nx + nrm.y + nrm.z * nz < 0) for (let i = li0; i < lidx.length; i += 3) { const t = lidx[i + 1]; lidx[i + 1] = lidx[i + 2]; lidx[i + 2] = t; }
      }
      // the flat top strip from the lip to the box edge is covered by the lip itself; the box top stays as it was
      // stones only where the camera can see them: never on north faces (the camera looks from the south), and not where
      // a taller terrace stands right in front of the face
      const mx = (S.a[0] + S.b[0]) / 2 + nx * 0.6, mz = (S.a[1] + S.b[1]) / 2 + nz * 0.6;
      const hidden = nz < 0 || (all || []).some((o) => o !== t && o.h >= h && mx > o.x0 && mx < o.x1 && mz > o.z0 && mz < o.z1);
      if (kind === "2" && !hidden && typeof VGProps !== "undefined" && VGProps.have) {
        // a dry-stone retaining wall: the clay wall piece without its capstones, its face just inside the terrace edge, its top under the lip
        const n = Math.max(1, Math.round(len / 1.5)), top = h - R + 0.1, rows = Math.max(1, Math.round((top - base) / 0.9)), rh = (top - base) / rows, o = -0.04 - 0.2, list = [], T = ["#ffffff", "#f1ece4", "#fff6e6", "#e9e2d8"];
        for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const m = (i + 0.5) * len / n; list.push([S.a[0] + ux * m + nx * o, base + r * rh, S.a[1] + uz * m + nz * o, 1, Math.atan2(nx, nz) + ((i + r) % 2 ? Math.PI : 0), { sx: len / n / 1.5 * 1.015, sy: rh / 0.8, sz: 0.4 / 0.45, col: T[(i * 7 + r * 5 + Math.round(mx)) & 3] }]); }
        VGProps.add(grp, "bank", list);
      } else if (kind === "2" && !hidden) {
        // fieldstones set in the bank face, rows that follow the bank (rounded clay lumps, one instanced mesh per terrace)
        const rows = Math.max(2, Math.round((h - R) / 0.24));
        grp.userData.stones = grp.userData.stones || [];
        for (let r = 0; r < rows; r++) {
          const y = base + (r + 0.5) * (h - R - base) / rows, off = r % 2 ? 0.25 : 0;
          for (let u = 0.2 + off * 0.7; u < len - 0.15; u += 0.36 + hash(u, r) * 0.14) {
            const f = u / len, cx = S.a[0] + ux * u, cz = S.a[1] + uz * u, frac = (h - R - y) / (h - R - base), o = -0.15;          // the stone faces stop at the terrace edge: nothing pokes out where people walk
            grp.userData.stones.push([cx + nx * o, y, cz + nz * o, 0.16 + hash(cx, cz) * 0.07, Math.atan2(nx, nz), hash(cz, cx)]);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("green", new THREE.Float32BufferAttribute(grn, 1));
    g.setIndex(idx); g.computeVertexNormals();
    const bank = new THREE.Mesh(g, terrainMat(true)); bank.receiveShadow = true; bank.castShadow = true; grp.add(bank);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute("uv", new THREE.Float32BufferAttribute(luv, 2));
    lg.setAttribute("bev", new THREE.Float32BufferAttribute(new Array(lp.length / 3 * 4).fill(0), 4));
    lg.setIndex(lidx); lg.computeVertexNormals();
    const lip = new THREE.Mesh(lg, gmat); lip.receiveShadow = true; grp.add(lip);
    if (grp.userData.stones) {
      const sg = lumpGeo(2.7, 1, 0.8, 1), sm = new THREE.MeshStandardMaterial({ color: "#d8bf98", roughness: 0.95 });
      grp.add(chunked(sg, sm, grp.userData.stones, ([x, y, z, r, ry, a], mt, q, e) => { q.setFromEuler(e.set(0, ry + (a - 0.5) * 0.5, 0)); mt.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r * 1.25, r * 0.78, r * 0.7)); }, (a, c) => c.setHSL(0.08 + a[5] * 0.04, 0.22 + a[5] * 0.12, 0.42 + a[5] * 0.18), false));
    }
    return grp;
  }

  return { mode, banksMode, terrain, scatter, banks, profile };
})();
