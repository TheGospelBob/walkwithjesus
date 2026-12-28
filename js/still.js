// Things that stand still cost nothing to stand still.
// Before every picture three.js works out where each thing in the scene is, about 3,000 of them in Nazareth, although
// nearly all are houses, walls and pots that never move, or are hidden. Here a thing is only worked out again when it,
// or something it sits in, was really moved, turned or resized. Hidden things wait until they are shown.
// The result is the same to the last digit. Load it right after three.min.js.
(() => {
  if (typeof THREE === "undefined" || THREE.Object3D.prototype._stillOn) return;
  const P = THREE.Object3D.prototype; P._stillOn = true;
  let drawing = false;          // inside a scene's own update for a picture (not one a script asked for)

  // was it moved since last time? Notes where it is now. (Its own matrix is made again if so.)
  // The .5s make the browser keep the list as plain decimals, which it reads fastest.
  function moved(o) {
    const p = o.position, q = o.quaternion, s = o.scale; let a = o._at;
    if (a === undefined) { a = o._at = [.5, .5, .5, .5, .5, .5, .5, .5, .5, .5]; }
    else if (a[0] === p.x && a[2] === p.z && a[1] === p.y && a[3] === q._x && a[4] === q._y && a[5] === q._z && a[6] === q._w && a[7] === s.x && a[8] === s.y && a[9] === s.z) return false;
    a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q._x; a[4] = q._y; a[5] = q._z; a[6] = q._w; a[7] = s.x; a[8] = s.y; a[9] = s.z;
    return true;
  }
  // Every time a thing's place in the world changes its number (_wv) goes up, and what sits in it remembers the number
  // it was worked out from, so nothing is missed: not a new parent, not a parent moved while this was hidden.
  function place(o, force) {
    const up = o.parent; let go = force === true || o.matrixWorldNeedsUpdate;
    if (o.matrixAutoUpdate) { if (moved(o) || go) { o.updateMatrix(); go = true; } } else go = true;
    if (!go && o._up === up && (up === null || o._uv === up._wv)) return;
    if (up === null) o.matrixWorld.copy(o.matrix); else { o.matrixWorld.multiplyMatrices(up.matrixWorld, o.matrix); if (up._wv === undefined) up._wv = 0; o._uv = up._wv; }
    o._up = up; o._wv = (o._wv || 0) + 1; o.matrixWorldNeedsUpdate = false;
  }
  function kids(o, force) {
    const c = o.children;
    for (let i = 0, n = c.length; i < n; i++) { const k = c[i]; if (force === true || (k.matrixWorldAutoUpdate && (k.visible || !drawing))) k.updateMatrixWorld(force); }
  }
  P.updateMatrixWorld = function (force) {
    place(this, force);
    if (this.isScene && this.parent === null && force !== true && !drawing) { drawing = true; try { kids(this, force); } finally { drawing = false; } }
    else kids(this, force);
  };
  P.updateWorldMatrix = function (parents, children) {
    if (parents === true && this.parent !== null) this.parent.updateWorldMatrix(true, false);
    place(this, false);
    if (children === true) for (const k of this.children) if (k.matrixWorldAutoUpdate) k.updateWorldMatrix(false, true);
  };
})();
