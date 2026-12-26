// Bake soft ambient occlusion into a clay figure, the way Blender's renders darken the creases
// (under the veil, between arm and body, under the belt). Each vertex gets an _AO value from 0 (closed in)
// to 1 (open sky), stored as a custom glTF attribute. js/figures.js applies it to the soft fill light only,
// so the sun still lights the model directly.
// Usage: node tools/bake_ao.mjs in.glb out.glb [rays=96] [reach=0.22 of model height]
// Needs (outside the repo): npm i @gltf-transform/core @gltf-transform/extensions three@0.160 three-mesh-bvh@0.7
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const [inp, out, raysArg, reachArg] = process.argv.slice(2);
const RAYS = +raysArg || 96, REACH = +reachArg || 0.22;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE);          // separate arrays, as the originals are
const doc = await io.read(inp), root = doc.getRoot();

// every primitive in world space (bind pose), all in one triangle soup for the rays
const prims = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const M = new THREE.Matrix4().fromArray(node.getWorldMatrix()), N = new THREE.Matrix3().getNormalMatrix(M);
  for (const p of mesh.listPrimitives()) prims.push({ p, M, N });
}
const P = [], I = []; let base = 0;
const box = new THREE.Box3(), v = new THREE.Vector3();
for (const o of prims) {
  const pos = o.p.getAttribute('POSITION'), n = pos.getCount(), a = [0, 0, 0];
  o.world = new Float32Array(n * 3); o.wn = new Float32Array(n * 3);
  const nor = o.p.getAttribute('NORMAL');
  for (let i = 0; i < n; i++) {
    pos.getElement(i, a); v.fromArray(a).applyMatrix4(o.M); v.toArray(o.world, i * 3); box.expandByPoint(v); P.push(v.x, v.y, v.z);
    nor.getElement(i, a); v.fromArray(a).applyMatrix3(o.N).normalize(); v.toArray(o.wn, i * 3);
  }
  const idx = o.p.getIndices().getArray(); for (let i = 0; i < idx.length; i++) I.push(idx[i] + base);
  o.idx = idx; base += n;
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
const bvh = new MeshBVH(geo);
const H = box.max.y - box.min.y, reach = H * REACH, eps = H * 0.002, minD = H * 0.008, blurR = H * 0.03;
console.log(inp, 'height', H.toFixed(3), 'verts', base, 'rays', RAYS);

// cosine-weighted directions on a Fibonacci spiral (the same set for every vertex, turned to its normal)
const dirs = [];
for (let i = 0; i < RAYS; i++) {
  const u = (i + 0.5) / RAYS, r = Math.sqrt(u), phi = i * 2.399963;
  dirs.push(new THREE.Vector3(r * Math.cos(phi), r * Math.sin(phi), Math.sqrt(1 - u)));
}
const ray = new THREE.Ray(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), nn = new THREE.Vector3();
for (const o of prims) {
  const n = o.world.length / 3, ao = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    nn.fromArray(o.wn, i * 3); q.setFromUnitVectors(up, nn);
    let occ = 0;
    for (const dd of dirs) {
      d.copy(dd).applyQuaternion(q);
      // starting a little off the surface skips the clay's own small bumps (they read as black specks otherwise)
      ray.origin.fromArray(o.world, i * 3).addScaledVector(nn, eps).addScaledVector(d, minD); ray.direction.copy(d);
      const hit = bvh.raycastFirst(ray, THREE.FrontSide, 0, reach);
      if (hit) { const k = (hit.distance + minD) / reach; occ += 1 - k * k; }          // near hits close in more than far ones
    }
    ao[i] = 1 - occ / RAYS;
  }
  // a soft blur over the surface (every vertex within a few centimetres, nearer ones counting more),
  // so the shading is smooth like a render's, and split vertices at UV seams end up with the same value
  const cell = blurR, grid = new Map(), gk = (x, y, z) => x + ',' + y + ',' + z, W = o.world;
  for (let i = 0; i < n; i++) { const k = gk(Math.floor(W[i * 3] / cell), Math.floor(W[i * 3 + 1] / cell), Math.floor(W[i * 3 + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    let s = 0, ws = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const L = grid.get(gk(cx + a, cy + b, cz + c)); if (!L) continue;
      for (const j of L) {
        const dx = W[j * 3] - x, dy = W[j * 3 + 1] - y, dz = W[j * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > blurR * blurR) continue;
        // only neighbours facing the same way (not the other side of a thin veil)
        if (o.wn[i * 3] * o.wn[j * 3] + o.wn[i * 3 + 1] * o.wn[j * 3 + 1] + o.wn[i * 3 + 2] * o.wn[j * 3 + 2] < 0.2) continue;
        const w = 1 - d2 / (blurR * blurR); s += ao[j] * w; ws += w;
      }
    }
    sm[i] = ws ? s / ws : ao[i];
  }
  ao.set(sm);
  const acc = doc.createAccessor().setType('SCALAR').setArray(ao).setBuffer(root.listBuffers()[0]);
  o.p.setAttribute('_AO', acc);
  let mn = 1, mean = 0; for (const x of ao) { mn = Math.min(mn, x); mean += x / n; }
  console.log('  primitive', n, 'min', mn.toFixed(2), 'mean', mean.toFixed(2));
}
await io.write(out, doc);
