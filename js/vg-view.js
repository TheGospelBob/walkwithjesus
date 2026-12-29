// Only what the camera can see is sent to be drawn.
// Walls, trees, baskets and bushes are drawn in one go per kind, which is quick, but it also meant that all of them were
// drawn wherever they stood: in the middle of the village about 9 out of 10 of those triangles were behind the camera or
// off to the side. Here each kind hands over only the ones in view, with a few metres to spare on every side, so nothing
// can pop in at the edge. Worked out again when the camera has gone a metre, turned or zoomed, not every frame.
// Shadows go the same way: something out of view still casts its shadow if that can reach into the picture, and only then.
const VGView = (() => {
  const SPARE = 3, STEP = 1, TURN = 0.003;          // metres to spare; how far the camera goes, or turns, before it is worked out again
  const planes = Array.from({ length: 6 }, () => [0, 0, 0, 0]), at = new THREE.Vector3(1e9, 0, 0), turn = new THREE.Quaternion(), proj = new THREE.Matrix4(), M = new THREE.Matrix4(), F = new THREE.Frustum();
  const sun = new THREE.Vector3(0, -1, 0), sunWas = new THREE.Vector3(), LOW = -7;          // the way the light falls; the lowest ground a shadow lands on
  const kinds = []; let stamp = 0;
  // is any part of a ball of this size in view (or nearly)?
  function sees(x, y, z, r) {
    for (let i = 0; i < 6; i++) { const p = planes[i]; if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; }
    return true;
  }
  // can its shadow be seen? The ball is slid along the light down to the lowest ground: if all of that way is outside one
  // edge of the view, no part of the shadow is in the picture. (Things in view themselves always pass.)
  function shades(x, y, z, r) {
    const far = Math.max(0, y + r - LOW) / Math.max(0.12, -sun.y);
    for (let i = 0; i < 6; i++) { const p = planes[i], d = p[0] * x + p[1] * y + p[2] * z + p[3]; if (d < -r && d + (p[0] * sun.x + p[1] * sun.y + p[2] * sun.z) * far < -r) return false; }
    return true;
  }
  // the sun's own sorting of what to draw into the shadow picture asks shades() as well
  const S = new THREE.Sphere();
  function sunlight(light) {
    const f = light.shadow.getFrustum(), was = f.intersectsObject;
    f.intersectsObject = function (o) {
      if (!was.call(this, o)) return false; if (stamp < 0) return true;
      const b = o.boundingSphere || o.geometry.boundingSphere; if (!b) return true;
      S.copy(b).applyMatrix4(o.matrixWorld); return shades(S.center.x, S.center.y, S.center.z, S.radius);
    };
  }
  // the ball around one thing: its shape's own ball, moved and sized by where it stands -> [x, y, z, r]
  function ball(geo, m) {
    if (!geo.boundingSphere) geo.computeBoundingSphere(); const c = geo.boundingSphere.center.clone().applyMatrix4(m), r = geo.boundingSphere.radius * m.getMaxScaleOnAxis(); return [c.x, c.y, c.z, r];
  }
  // send the first n of a list that was just filled again
  function sent(im, n) { im.count = n; for (const a of [im.instanceMatrix, im.instanceColor]) if (a) { a.setUsage(THREE.DynamicDrawUsage); a.needsUpdate = true; } }          // the whole list goes: sending only the first part of one still being drawn is where phones can slip
  // things that never move and cast no shadow (bushes on the slopes): give the finished InstancedMesh, the rest happens here
  function watch(im) {
    const n = im.count, m = new THREE.Matrix4(), mats = im.instanceMatrix.array.slice(), cols = im.instanceColor && im.instanceColor.array.slice(), balls = [];
    im.updateWorldMatrix(true, false); for (let i = 0; i < n; i++) { im.getMatrixAt(i, m); balls.push(ball(im.geometry, m.premultiply(im.matrixWorld))); }
    im.frustumCulled = false; const was = new Uint8Array(n).fill(1);
    kinds.push(() => {
      let same = true; for (let i = 0; i < n; i++) { const b = balls[i], v = sees(b[0], b[1], b[2], b[3]) ? 1 : 0; if (was[i] !== v) { was[i] = v; same = false; } }
      if (same) return; let k = 0;
      for (let i = 0; i < n; i++) if (was[i]) { im.instanceMatrix.array.set(mats.subarray(i * 16, i * 16 + 16), k * 16); if (cols) im.instanceColor.array.set(cols.subarray(i * 3, i * 3 + 3), k * 3); k++; }
      sent(im, k);
    });
    stamp = -1;
  }
  // straight before a picture is drawn, with the camera that draws it
  function look(cam, light) {
    cam.updateMatrixWorld(); if (light) sun.subVectors(light.target.position, light.position).normalize();
    const q = cam.quaternion, moved = stamp < 0 || at.distanceToSquared(cam.position) > STEP * STEP || Math.abs(q.x - turn.x) > TURN || Math.abs(q.y - turn.y) > TURN || Math.abs(q.z - turn.z) > TURN || Math.abs(q.w - turn.w) > TURN || !proj.equals(cam.projectionMatrix) || sun.distanceToSquared(sunWas) > 1e-6;
    if (!moved) return;
    stamp = 1; at.copy(cam.position); turn.copy(q); proj.copy(cam.projectionMatrix); sunWas.copy(sun);
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    F.planes.forEach((p, i) => { const o = planes[i]; o[0] = p.normal.x; o[1] = p.normal.y; o[2] = p.normal.z; o[3] = p.constant + SPARE; });
    for (const k of kinds) k();
  }
  // add(fn): fn runs whenever the view has changed; again(): something was put somewhere else, so look again next time
  return { look, sees, shades, sunlight, ball, sent, watch, add: (fn) => { kinds.push(fn); stamp = -1; }, again: () => { stamp = -1; } };
})();
