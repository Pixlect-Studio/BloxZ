/*!
 * BloxZ JSEngine - physics3d.js
 * Dependency-free 3D rigid-body engine.
 *  - Shapes: sphere, box (oriented). Static, dynamic and kinematic-free bodies.
 *  - Broadphase: sweep over AABBs. Narrowphase: sphere/sphere, sphere/box and
 *    box/box via SAT with reference-face clipping (edge-edge fallback).
 *  - Solver: sequential impulses with warm starting, Coulomb friction,
 *    restitution with a velocity threshold, and Baumgarte position correction.
 *  - Sleeping, fixed-timestep accumulator and render interpolation.
 * Units: metres, kilograms, seconds. Y is up. Quaternions are {w,x,y,z}.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Physics3D = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const EPS = 1e-9;
  const SLOP = 0.005;            // allowed penetration (m)
  const BAUMGARTE = 0.2;         // fraction of penetration corrected per step
  const REST_THRESH = 1.0;       // m/s; slower impacts are inelastic
  const SLEEP_LIN = 0.05;        // m/s
  const SLEEP_ANG = 0.05;        // rad/s
  const SLEEP_TIME = 0.5;        // s at rest before sleeping
  const MAX_SPEED = 200;         // m/s safety clamp
  const MATCH_DIST2 = 0.1 * 0.1; // warm-start matching radius²
  const MANIFOLD_MARGIN = 0.01;  // m; box-face points this close still count as contacts
  let nextId = 1;

  // ------------------------------------------------------------ vector math
  const V = (x = 0, y = 0, z = 0) => ({ x, y, z });
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const mul = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  const len = a => Math.sqrt(dot(a, a));
  const unit = a => { const l = len(a); return l > EPS ? mul(a, 1 / l) : V(0, 1, 0); };
  const lerpV = (a, b, t) => add(a, mul(sub(b, a), t));
  const arr = h => [h.x, h.y, h.z];
  const AX = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];

  // ------------------------------------------------------------- quaternions
  const QI = () => ({ w: 1, x: 0, y: 0, z: 0 });
  function qMul(a, b) {
    return {
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    };
  }
  function qNorm(q) {
    const l = Math.hypot(q.w, q.x, q.y, q.z) || 1;
    return { w: q.w / l, x: q.x / l, y: q.y / l, z: q.z / l };
  }
  function qConj(q) { return { w: q.w, x: -q.x, y: -q.y, z: -q.z }; }
  function qRotate(q, v) {
    // v' = v + 2w(u×v) + 2u×(u×v), u = (x,y,z)
    const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x);
    return {
      x: v.x + q.w * tx + (q.y * tz - q.z * ty),
      y: v.y + q.w * ty + (q.z * tx - q.x * tz),
      z: v.z + q.w * tz + (q.x * ty - q.y * tx),
    };
  }
  function qInvRotate(q, v) { return qRotate(qConj(q), v); }
  function qIntegrate(q, w, dt) {
    const dq = qMul({ w: 0, x: w.x, y: w.y, z: w.z }, q);
    const h = 0.5 * dt;
    return qNorm({ w: q.w + dq.w * h, x: q.x + dq.x * h, y: q.y + dq.y * h, z: q.z + dq.z * h });
  }
  /** Quaternion from a rotation axis and angle (radians). */
  function quatFromAxisAngle(axis, angle) {
    const n = unit(axis), s = Math.sin(angle / 2);
    return { w: Math.cos(angle / 2), x: n.x * s, y: n.y * s, z: n.z * s };
  }

  // ----------------------------------------------------------------- shapes
  function sphereShape(radius) {
    if (!(radius > 0)) throw new Error('Sphere radius must be > 0');
    return { type: 'sphere', radius, volume: 4 / 3 * Math.PI * radius ** 3 };
  }
  function boxShape(size) {
    const half = V(size.x / 2, size.y / 2, size.z / 2);
    if (!(half.x > 0 && half.y > 0 && half.z > 0)) throw new Error('Box sizes must be > 0');
    return { type: 'box', half, volume: 8 * half.x * half.y * half.z };
  }

  // ----------------------------------------------------------------- bodies
  class Body {
    constructor(shape, o = {}) {
      this.id = nextId++;
      this.shape = shape;
      this.type = o.type || 'dynamic';           // 'dynamic' | 'static'
      this.pos = V(o.x || 0, o.y || 0, o.z || 0);
      this.vel = V(o.vx || 0, o.vy || 0, o.vz || 0);
      this.angVel = V();
      this.q = o.q ? qNorm(o.q) : QI();
      this.prevPos = this.pos; this.prevQ = this.q;
      this.density = o.density ?? 1;
      // boxes default to no bounce: stacked boxes get launched by transient bounces
      this.restitution = o.restitution ?? (this.shape.type === 'sphere' ? 0.2 : 0);
      this.friction = o.friction ?? 0.5;
      this.linearDamping = o.linearDamping ?? 0.01;
      this.angularDamping = o.angularDamping ?? 0.05;
      this.canSleep = o.canSleep ?? true;
      this.userData = o.userData ?? null;
      this.color = o.color ?? null;
      this.awake = this.type === 'dynamic';
      this.sleepTime = 0;
      this.ax = AX;                               // world-space unit axes (set each step)
      if (this.type === 'dynamic') {
        if (!(this.density > 0)) throw new Error('Dynamic bodies need density > 0');
        this.mass = this.density * shape.volume;
        this.invMass = 1 / this.mass;
        this.invInertia = this._inertiaInv();     // local diagonal
      } else {
        this.mass = 0; this.invMass = 0; this.invInertia = V();
      }
      this._updateAxes();
    }
    _inertiaInv() {
      const m = this.mass, s = this.shape;
      let I;
      if (s.type === 'sphere') {
        const k = 2 / 5 * m * s.radius * s.radius;
        I = V(k, k, k);
      } else {
        const h = s.half;
        I = V(m / 3 * (h.y * h.y + h.z * h.z), m / 3 * (h.x * h.x + h.z * h.z), m / 3 * (h.x * h.x + h.y * h.y));
      }
      return V(1 / I.x, 1 / I.y, 1 / I.z);
    }
    _updateAxes() { this.ax = [qRotate(this.q, AX[0]), qRotate(this.q, AX[1]), qRotate(this.q, AX[2])]; }
    /** Inverse world-space inertia applied to a vector. */
    applyInvInertia(v) {
      const l = qInvRotate(this.q, v);
      return qRotate(this.q, V(l.x * this.invInertia.x, l.y * this.invInertia.y, l.z * this.invInertia.z));
    }
    velAt(r) { return add(this.vel, cross(this.angVel, r)); }
    wake() { if (this.type === 'dynamic') { this.awake = true; this.sleepTime = 0; } }
    setPose(pos, q = this.q) { this.pos = pos; this.q = qNorm(q); this.prevPos = pos; this.prevQ = this.q; this._updateAxes(); }
    setVelocity(v, w = V()) { this.vel = v; this.angVel = w; this.wake(); }
    applyImpulse(P, point = this.pos) {
      if (this.type !== 'dynamic') return;
      this.vel = add(this.vel, mul(P, this.invMass));
      this.angVel = add(this.angVel, this.applyInvInertia(cross(sub(point, this.pos), P)));

    }
    aabb() {
      if (this.shape.type === 'sphere') {
        const r = this.shape.radius;
        return { min: V(this.pos.x - r, this.pos.y - r, this.pos.z - r), max: V(this.pos.x + r, this.pos.y + r, this.pos.z + r) };
      }
      const h = arr(this.shape.half), ax = this.ax;
      const e = ['x', 'y', 'z'].map(c => Math.abs(ax[0][c]) * h[0] + Math.abs(ax[1][c]) * h[1] + Math.abs(ax[2][c]) * h[2]);
      return { min: V(this.pos.x - e[0], this.pos.y - e[1], this.pos.z - e[2]), max: V(this.pos.x + e[0], this.pos.y + e[1], this.pos.z + e[2]) };
    }
    kineticEnergy() {
      if (this.type !== 'dynamic') return 0;
      const lw = qInvRotate(this.q, this.angVel);
      const I = V(1 / this.invInertia.x, 1 / this.invInertia.y, 1 / this.invInertia.z);
      const L = V(lw.x * I.x, lw.y * I.y, lw.z * I.z);
      return 0.5 * this.mass * dot(this.vel, this.vel) + 0.5 * dot(lw, L);
    }
    /** Point-in-shape test in world space. */
    containsPoint(p) {
      const l = qInvRotate(this.q, sub(p, this.pos));
      if (this.shape.type === 'sphere') return dot(l, l) <= this.shape.radius ** 2;
      const h = this.shape.half;
      return Math.abs(l.x) <= h.x && Math.abs(l.y) <= h.y && Math.abs(l.z) <= h.z;
    }
  }

  // ---------------------------------------------------------- narrowphase
  const sumProj = (axes, h, L) => Math.abs(dot(L, axes[0])) * h[0] + Math.abs(dot(L, axes[1])) * h[1] + Math.abs(dot(L, axes[2])) * h[2];

  function clipPoly(poly, N, c) {
    const out = [], n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      const da = dot(N, a) - c, db = dot(N, b) - c;
      if (da <= 0) out.push(a);
      if (da * db < 0) out.push(lerpV(a, b, da / (da - db)));
    }
    return out;
  }

  /** Reference-face clipping. n points from ref box R toward incident box I. */
  function clipFace(R, I, n) {
    const aR = R.ax, hR = arr(R.shape.half), aI = I.ax, hI = arr(I.shape.half);
    let k = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(dot(aR[i], n)) > Math.abs(dot(aR[k], n))) k = i;
    const sR = dot(aR[k], n) >= 0 ? 1 : -1;
    const nRef = mul(aR[k], sR);
    const fc = add(R.pos, mul(nRef, hR[k]));

    let m = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(dot(aI[i], nRef)) > Math.abs(dot(aI[m], nRef))) m = i;
    const sI = dot(aI[m], nRef) > 0 ? -1 : 1;     // incident face opposes nRef
    const p = (m + 1) % 3, q = (m + 2) % 3;
    const c = add(I.pos, mul(aI[m], sI * hI[m]));
    let poly = [
      add(add(c, mul(aI[p], hI[p])), mul(aI[q], hI[q])),
      add(add(c, mul(aI[p], -hI[p])), mul(aI[q], hI[q])),
      add(add(c, mul(aI[p], -hI[p])), mul(aI[q], -hI[q])),
      add(add(c, mul(aI[p], hI[p])), mul(aI[q], -hI[q])),
    ];
    for (let j = 0; j < 3; j++) {
      if (j === k) continue;
      const u = aR[j], base = dot(u, R.pos), h = hR[j];
      poly = clipPoly(poly, u, base + h);
      poly = clipPoly(poly, mul(u, -1), -base + h);
      if (!poly.length) return [];
    }
    const pts = [];
    for (const x of poly) {
      const sep = dot(nRef, sub(x, fc));
      // keep a small speculative margin so the manifold does not flicker between steps
      if (sep <= MANIFOLD_MARGIN) pts.push({ p: add(x, mul(nRef, -sep * 0.5)), depth: -sep });
    }
    return pts;
  }

  function boxBox(A, B) {
    const aA = A.ax, aB = B.ax, hA = arr(A.shape.half), hB = arr(B.shape.half);
    const dC = sub(B.pos, A.pos);
    let bestFace = null, bestEdge = null;

    const test = (L, type, i, j) => {
      const d = dot(L, dC);
      const ov = sumProj(aA, hA, L) + sumProj(aB, hB, L) - Math.abs(d);
      if (ov < 0) return null;                    // separating axis found
      return { ov, L: d < 0 ? mul(L, -1) : L, type, i, j };
    };
    for (let i = 0; i < 3; i++) {
      const r = test(aA[i], 'A', i, -1); if (!r) return null;
      if (!bestFace || r.ov < bestFace.ov) bestFace = r;
    }
    for (let j = 0; j < 3; j++) {
      const r = test(aB[j], 'B', -1, j); if (!r) return null;
      if (!bestFace || r.ov < bestFace.ov) bestFace = r;
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const cx = cross(aA[i], aB[j]), l = len(cx);
      if (l < 1e-6) continue;
      const r = test(mul(cx, 1 / l), 'E', i, j); if (!r) return null;
      if (!bestEdge || r.ov < bestEdge.ov) bestEdge = r;
    }

    if (bestEdge && bestEdge.ov < bestFace.ov * 0.95 - 0.001) {
      // edge-edge: closest points between the two support edges
      const n = bestEdge.L, i = bestEdge.i, j = bestEdge.j;
      let pA = A.pos, pB = B.pos;
      for (let k = 0; k < 3; k++) {
        if (k !== i) pA = add(pA, mul(aA[k], hA[k] * (dot(aA[k], n) >= 0 ? 1 : -1)));
        if (k !== j) pB = sub(pB, mul(aB[k], hB[k] * (dot(aB[k], n) >= 0 ? 1 : -1)));
      }
      const d1 = aA[i], d2 = aB[j], r = sub(pA, pB);
      const b = dot(d1, d2), c = dot(d1, r), f = dot(d2, r), denom = 1 - b * b;
      let s = denom < 1e-6 ? 0 : (b * f - c) / denom;
      let t = denom < 1e-6 ? f : (f - b * c) / denom;
      s = Math.max(-hA[i], Math.min(hA[i], s));
      t = Math.max(-hB[j], Math.min(hB[j], t));
      const ca = add(pA, mul(d1, s)), cb = add(pB, mul(d2, t));
      return { a: A, b: B, n, pts: [{ p: lerpV(ca, cb, 0.5), depth: bestEdge.ov }] };
    }

    // face contact: reference face owned by the box with the best face axis
    const owner = bestFace.type;
    const ref = owner === 'A' ? A : B, inc = owner === 'A' ? B : A;
    const nRI = owner === 'A' ? bestFace.L : mul(bestFace.L, -1);   // ref -> inc
    const pts = clipFace(ref, inc, nRI);
    if (!pts.length) return null;
    return { a: A, b: B, n: owner === 'A' ? nRI : mul(nRI, -1), pts };
  }

  /** Returns the normal pointing from box B toward sphere S, plus one contact. */
  function sphereBox(S, B) {
    const l = qInvRotate(B.q, sub(S.pos, B.pos));
    const h = arr(B.shape.half), r = S.shape.radius;
    const li = [l.x, l.y, l.z];
    const cl = li.map((v, i) => Math.max(-h[i], Math.min(h[i], v)));
    const diff = V(li[0] - cl[0], li[1] - cl[1], li[2] - cl[2]);
    const dist = len(diff);
    let nLocal, closest, depth;
    if (dist > 1e-9) {
      if (dist > r) return null;
      nLocal = mul(diff, 1 / dist); closest = V(cl[0], cl[1], cl[2]); depth = r - dist;
    } else {
      // centre inside the box: push out through the nearest face
      let k = 0, best = Infinity;
      for (let i = 0; i < 3; i++) { const d = h[i] - Math.abs(li[i]); if (d < best) { best = d; k = i; } }
      const s = li[k] >= 0 ? 1 : -1;
      nLocal = mul(AX[k], s);
      closest = V(li[0], li[1], li[2]);
      if (k === 0) closest.x = s * h[0]; else if (k === 1) closest.y = s * h[1]; else closest.z = s * h[2];
      depth = r + best;
    }
    const n = qRotate(B.q, nLocal);
    const p = add(B.pos, qRotate(B.q, closest));
    return { n, pts: [{ p, depth }] };
  }

  function collide(a, b) {
    const ta = a.shape.type, tb = b.shape.type;
    if (ta === 'sphere' && tb === 'sphere') {
      const d = sub(b.pos, a.pos), dist = len(d);
      const depth = a.shape.radius + b.shape.radius - dist;
      if (depth < 0) return null;
      const n = dist > 1e-9 ? mul(d, 1 / dist) : V(0, 1, 0);
      return { a, b, n, pts: [{ p: add(a.pos, mul(n, a.shape.radius - depth * 0.5)), depth }] };
    }
    if (ta === 'sphere' && tb === 'box') {
      const r = sphereBox(a, b); if (!r) return null;
      return { a, b, n: mul(r.n, -1), pts: r.pts };
    }
    if (ta === 'box' && tb === 'sphere') {
      const r = sphereBox(b, a); if (!r) return null;
      return { a, b, n: r.n, pts: r.pts };
    }
    return boxBox(a, b);
  }

  // ------------------------------------------------------------------ world
  class World {
    constructor(opts = {}) {
      this.gravity = V(opts.gravity?.x ?? 0, opts.gravity?.y ?? -9.81, opts.gravity?.z ?? 0);
      this.iterations = opts.iterations ?? 12;
      this.fixedDt = opts.fixedDt ?? 1 / 120;
      this.maxSteps = opts.maxSteps ?? 8;
      this.bodies = [];
      this.contacts = [];
      this.time = 0;
      this.alpha = 0;                   // interpolation factor for rendering
      this.onPreStep = null;            // (dt) => void, e.g. custom forces
      this.onBeginContact = null;       // (contact) => void
      this.onEndContact = null;         // (key) => void
      this._acc = 0;
      this._prev = new Map();
    }

    add(shape, opts) { const b = new Body(shape, opts); this.bodies.push(b); return b; }
    addSphere(x, y, z, radius, opts = {}) { return this.add(sphereShape(radius), { ...opts, x, y, z }); }
    /** size is the full extent {x,y,z}. */
    addBox(x, y, z, size, opts = {}) { return this.add(boxShape(size), { ...opts, x, y, z }); }

    removeBody(body) {
      this.bodies = this.bodies.filter(b => b !== body);
    }

    /** Topmost body whose shape contains the world point. */
    queryPoint(p) {
      for (let i = this.bodies.length - 1; i >= 0; i--) if (this.bodies[i].containsPoint(p)) return this.bodies[i];
      return null;
    }

    getKineticEnergy() { let e = 0; for (const b of this.bodies) e += b.kineticEnergy(); return e; }

    /** Advance by real frame time with fixed sub-steps. */
    update(frameDt) {
      this._acc += Math.min(frameDt, this.fixedDt * this.maxSteps);
      let n = 0;
      while (this._acc >= this.fixedDt && n < this.maxSteps) {
        this.step(this.fixedDt);
        this._acc -= this.fixedDt;
        n++;
      }
      this.alpha = this._acc / this.fixedDt;
      return n;
    }

    /** Render pose at interpolation factor alpha. */
    static renderPose(body, alpha) {
      const pos = lerpV(body.prevPos, body.pos, alpha);
      const a = body.prevQ, b = body.q;
      const d = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
      const s = d < 0 ? -1 : 1;
      const q = qNorm({ w: a.w + (s * b.w - a.w) * alpha, x: a.x + (s * b.x - a.x) * alpha, y: a.y + (s * b.y - a.y) * alpha, z: a.z + (s * b.z - a.z) * alpha });
      return { pos, q };
    }

    step(dt) {
      if (!(dt > 0)) return;
      this.time += dt;
      for (const b of this.bodies) { b.prevPos = b.pos; b.prevQ = b.q; b._updateAxes(); }
      if (this.onPreStep) this.onPreStep(dt);

      // 1. external forces and damping
      for (const b of this.bodies) {
        if (b.type !== 'dynamic' || !b.awake) continue;
        b.vel = add(b.vel, mul(this.gravity, dt));
        b.vel = mul(b.vel, Math.max(0, 1 - b.linearDamping * dt));
        b.angVel = mul(b.angVel, Math.max(0, 1 - b.angularDamping * dt));
        const sp = len(b.vel); if (sp > MAX_SPEED) b.vel = mul(b.vel, MAX_SPEED / sp);
      }

      // 2. collisions and wake-ups
      this._collect();

      // 3. solve
      for (const c of this.contacts) prepare(c, dt);
      for (let it = 0; it < this.iterations; it++) for (const c of this.contacts) solve(c);

      // 4. integrate positions, then sleeping
      for (const b of this.bodies) {
        if (b.type !== 'dynamic' || !b.awake) continue;
        b.pos = add(b.pos, mul(b.vel, dt));
        b.q = qIntegrate(b.q, b.angVel, dt);
        b._updateAxes();
        if (!b.canSleep) continue;
        const slow = dot(b.vel, b.vel) < SLEEP_LIN * SLEEP_LIN && dot(b.angVel, b.angVel) < SLEEP_ANG * SLEEP_ANG;
        // hysteresis: a brief solver jolt drains the timer instead of resetting it
        b.sleepTime = slow ? b.sleepTime + dt : Math.max(0, b.sleepTime - 4 * dt);
        if (b.sleepTime >= SLEEP_TIME) { b.awake = false; b.vel = V(); b.angVel = V(); }
      }
    }

    _collect() {
      const list = this.bodies.slice();
      for (const b of list) b._updateAxes();
      const boxes = list.map(b => ({ b, box: b.aabb() }));
      const prev = this._prev, next = new Map(), contacts = [];
      for (let i = 0; i < boxes.length; i++) {
        const A = boxes[i];
        for (let j = i + 1; j < boxes.length; j++) {
          const B = boxes[j];
          const a = A.b, b = B.b;
          if (!a.awake && !b.awake) continue;     // includes static-static
          const x = A.box, y = B.box;
          if (x.max.x < y.min.x || y.max.x < x.min.x || x.max.y < y.min.y || y.max.y < x.min.y ||
              x.max.z < y.min.z || y.max.z < x.min.z) continue;
          let p = a, q = b;
          if (p.id > q.id) { p = b; q = a; }
          const c = collide(p, q);
          if (!c) continue;
          // only a moving awake body wakes a sleeping one; resting neighbours stay asleep
          const moving = (b) => dot(b.vel, b.vel) > SLEEP_LIN * SLEEP_LIN || dot(b.angVel, b.angVel) > SLEEP_ANG * SLEEP_ANG;
          if (p.awake && !q.awake && moving(p)) q.wake();
          else if (q.awake && !p.awake && moving(q)) p.wake();
          c.key = p.id + ':' + q.id;
          c.friction = Math.sqrt(p.friction * q.friction);
          c.restitution = Math.max(p.restitution, q.restitution);
          const old = prev.get(c.key);
          for (const pt of c.pts) {
            pt.accN = 0; pt.accT1 = 0; pt.accT2 = 0;
            if (old) {
              let best = null, bd = MATCH_DIST2;
              for (const o of old) {
                const d2 = (pt.p.x - o.p.x) ** 2 + (pt.p.y - o.p.y) ** 2 + (pt.p.z - o.p.z) ** 2;
                if (d2 < bd) { bd = d2; best = o; }
              }
              if (best) { pt.accN = best.accN; pt.accT1 = best.accT1; pt.accT2 = best.accT2; }
            }
          }
          next.set(c.key, c.pts);
          contacts.push(c);
          if (!old && this.onBeginContact) this.onBeginContact(c);
        }
      }
      if (this.onEndContact) for (const key of prev.keys()) if (!next.has(key)) this.onEndContact(key);
      this._prev = next;
      this.contacts = contacts;
    }
  }

  // ------------------------------------------------------------- solver
  function tangents(n) {
    const helper = Math.abs(n.x) < 0.8 ? V(1, 0, 0) : V(0, 1, 0);
    const t1 = unit(cross(n, helper));
    return [t1, cross(n, t1)];
  }

  function effMass(c, n, ra, rb) {
    const a = c.a, b = c.b;
    const ka = a.invMass + b.invMass;
    const ta = dot(n, cross(a.applyInvInertia(cross(ra, n)), ra));
    const tb = dot(n, cross(b.applyInvInertia(cross(rb, n)), rb));
    const k = ka + ta + tb;
    return k > EPS ? 1 / k : 0;
  }

  function prepare(c, dt) {
    const a = c.a, b = c.b, n = c.n, [t1, t2] = tangents(n);
    c.t1 = t1; c.t2 = t2;
    for (const pt of c.pts) {
      pt.ra = sub(pt.p, a.pos); pt.rb = sub(pt.p, b.pos);
      pt.mN = effMass(c, n, pt.ra, pt.rb);
      pt.m1 = effMass(c, t1, pt.ra, pt.rb);
      pt.m2 = effMass(c, t2, pt.ra, pt.rb);
      const vn = dot(sub(b.velAt(pt.rb), a.velAt(pt.ra)), n);
      let bias = BAUMGARTE / dt * Math.max(pt.depth - SLOP, 0);
      if (vn < -REST_THRESH) bias = Math.max(bias, -c.restitution * vn);
      pt.bias = bias;
      // warm start
      const P = add(add(mul(n, pt.accN), mul(t1, pt.accT1)), mul(t2, pt.accT2));
      b.applyImpulse(P, pt.p);
      a.applyImpulse(mul(P, -1), pt.p);
    }
  }

  function solve(c) {
    const a = c.a, b = c.b, n = c.n, t1 = c.t1, t2 = c.t2;
    for (const pt of c.pts) {
      const vn = dot(sub(b.velAt(pt.rb), a.velAt(pt.ra)), n);
      let lambda = pt.mN * (pt.bias - vn);
      const acc = Math.max(pt.accN + lambda, 0);
      lambda = acc - pt.accN; pt.accN = acc;
      const P = mul(n, lambda);
      b.applyImpulse(P, pt.p); a.applyImpulse(mul(P, -1), pt.p);
    }
    for (const pt of c.pts) {
      const maxF = c.friction * pt.accN;
      for (const [t, m, key] of [[t1, pt.m1, 'accT1'], [t2, pt.m2, 'accT2']]) {
        const vt = dot(sub(b.velAt(pt.rb), a.velAt(pt.ra)), t);
        let lambda = m * -vt;
        const acc = Math.max(-maxF, Math.min(maxF, pt[key] + lambda));
        lambda = acc - pt[key]; pt[key] = acc;
        const P = mul(t, lambda);
        b.applyImpulse(P, pt.p); a.applyImpulse(mul(P, -1), pt.p);
      }
    }
  }

  return {
    version: '1.0.0',
    World, Body,
    V, add, sub, mul, dot, cross, len, unit,
    QI, qMul, qNorm, qRotate, quatFromAxisAngle,
    sphereShape, boxShape,
    collide,
    constants: { SLOP, BAUMGARTE, SLEEP_LIN, SLEEP_ANG, SLEEP_TIME },
  };
});
