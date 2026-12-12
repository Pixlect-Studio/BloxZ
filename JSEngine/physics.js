/*!
 * BloxZ JSEngine - 2D rigid-body physics
 * Sequential-impulse solver (warm-started, Coulomb friction, restitution),
 * SAT + reference/incident clipping manifolds, revolute joints, sleeping,
 * contact begin/end events and a fixed-timestep accumulator with render
 * interpolation. Units are SI: metres, kilograms, seconds, radians.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Physics = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const EPS = 1e-12;
  const LINEAR_SLOP = 0.005;          // allowed penetration before correction
  const BAUMGARTE = 0.2;              // fraction of penetration corrected per step
  const RESTITUTION_THRESHOLD = 1.0;  // m/s; slower impacts are inelastic
  const SLEEP_LINEAR = 0.02;          // m/s
  const SLEEP_ANGULAR = 0.03;         // rad/s
  const SLEEP_TIME = 0.5;             // s of rest before sleeping
  const MAX_LINEAR = 300;             // m/s safety clamp
  const MAX_ANGULAR = 100;            // rad/s safety clamp
  const CONTACT_MATCH_DIST2 = 0.05 * 0.05;

  let nextBodyId = 1;

  // ---------------------------------------------------------------- geometry

  function convexHull(points) {
    const pts = points.map(p => ({ x: +p.x, y: +p.y }))
      .sort((a, b) => a.x - b.x || a.y - b.y);
    if (pts.length < 3) return pts;
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lower = [], upper = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    }
    upper.pop(); lower.pop();
    return lower.concat(upper); // counter-clockwise
  }

  // Shapes are stored in a local frame whose origin is the centroid (= body origin).
  function makeCircle(radius) {
    if (!(radius > 0)) throw new Error('Circle radius must be > 0');
    return {
      type: 'circle',
      radius,
      area: Math.PI * radius * radius,
      inertiaUnit: Math.PI * radius ** 4 / 2, // I per unit density about centroid
    };
  }

  function makePolygon(points) {
    const hull = convexHull(points);
    const n = hull.length;
    if (n < 3) throw new Error('Polygon needs at least 3 non-collinear points');
    let a2 = 0, cx = 0, cy = 0;
    for (let i = 0; i < n; i++) {
      const p = hull[i], q = hull[(i + 1) % n];
      const c = p.x * q.y - q.x * p.y;
      a2 += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c;
    }
    if (a2 <= EPS) throw new Error('Polygon is degenerate');
    cx /= 3 * a2; cy /= 3 * a2;
    const vertices = hull.map(p => ({ x: p.x - cx, y: p.y - cy }));
    const normals = vertices.map((p, i) => {
      const q = vertices[(i + 1) % n];
      const ex = q.x - p.x, ey = q.y - p.y, l = Math.hypot(ex, ey);
      return { x: ey / l, y: -ex / l }; // outward for CCW winding
    });
    let inertia = 0, radius = 0;
    for (let i = 0; i < n; i++) {
      const p = vertices[i], q = vertices[(i + 1) % n];
      const d = p.x * q.y - q.x * p.y;
      inertia += d * (p.x * p.x + p.x * q.x + q.x * q.x + p.y * p.y + p.y * q.y + q.y * q.y);
      radius = Math.max(radius, Math.hypot(p.x, p.y));
    }
    return {
      type: 'polygon',
      vertices,
      normals,
      radius,
      area: a2 / 2,
      inertiaUnit: inertia / 12,
    };
  }

  // ------------------------------------------------------------------- bodies

  class Body {
    constructor(shape, o = {}) {
      this.id = nextBodyId++;
      this.shape = shape;
      this.type = o.type || 'dynamic';            // 'dynamic' | 'kinematic' | 'static'
      this.x = o.x || 0; this.y = o.y || 0; this.angle = o.angle || 0;
      this.px = this.x; this.py = this.y; this.pa = this.angle; // previous step (render)
      this.vx = o.vx || 0; this.vy = o.vy || 0; this.w = o.w || 0;
      this.fx = 0; this.fy = 0; this.torque = 0;
      this.density = o.density ?? 1;
      this.restitution = o.restitution ?? 0.2;
      this.friction = o.friction ?? 0.6;
      this.linearDamping = o.linearDamping ?? 0.01;
      this.angularDamping = o.angularDamping ?? 0.01;
      this.canSleep = this.type === 'dynamic' ? (o.canSleep ?? true) : false;
      this.userData = o.userData ?? null;
      this.sleepTime = 0;
      this.awake = this.type !== 'static';
      this.joined = new Set();                    // ids of jointed bodies (no self-collision)
      this.mass = 0; this.invMass = 0; this.inertia = 0; this.invInertia = 0;
      this._computeMass();
      this._updateTransform();
    }

    get isDynamic() { return this.type === 'dynamic'; }

    _computeMass() {
      if (this.type !== 'dynamic') return;
      if (!(this.density > 0)) throw new Error('Dynamic bodies need density > 0');
      this.mass = this.density * this.shape.area;
      this.inertia = this.density * this.shape.inertiaUnit;
      this.invMass = 1 / this.mass;
      this.invInertia = 1 / this.inertia;
    }

    _updateTransform() {
      const c = Math.cos(this.angle), s = Math.sin(this.angle);
      this.cos = c; this.sin = s;
      const sh = this.shape;
      if (sh.type === 'circle') {
        const r = sh.radius;
        this.minX = this.x - r; this.maxX = this.x + r;
        this.minY = this.y - r; this.maxY = this.y + r;
        return;
      }
      const V = sh.vertices, N = sh.normals, n = V.length;
      const wv = new Array(n), wn = new Array(n);
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < n; i++) {
        const v = V[i];
        const x = this.x + v.x * c - v.y * s, y = this.y + v.x * s + v.y * c;
        wv[i] = { x, y };
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        const m = N[i];
        wn[i] = { x: m.x * c - m.y * s, y: m.x * s + m.y * c };
      }
      this.wv = wv; this.wn = wn;
      this.minX = minX; this.maxX = maxX; this.minY = minY; this.maxY = maxY;
    }

    wake() {
      if (this.type === 'static') return;
      this.awake = true;
      this.sleepTime = 0;
    }

    setPose(x, y, angle = this.angle) {
      this.x = x; this.y = y; this.angle = angle;
      this.px = x; this.py = y; this.pa = angle;
      this._updateTransform();
      this.wake();
    }

    setVelocity(vx, vy, w = 0) {
      this.vx = vx; this.vy = vy; this.w = w;
      this.wake();
    }

    /** Force at a world point (default: centre of mass). Cleared after every step. */
    applyForce(fx, fy, px = this.x, py = this.y) {
      this.wake();
      this.fx += fx; this.fy += fy;
      this.torque += (px - this.x) * fy - (py - this.y) * fx;
    }

    /** Instantaneous impulse at a world point. */
    applyImpulse(ix, iy, px = this.x, py = this.y) {
      if (this.type !== 'dynamic') return;
      this.wake();
      applyImp(this, ix, iy, px - this.x, py - this.y);
    }

    velocityAt(px, py) {
      return { x: this.vx - this.w * (py - this.y), y: this.vy + this.w * (px - this.x) };
    }

    containsPoint(px, py) {
      if (px < this.minX || px > this.maxX || py < this.minY || py > this.maxY) return false;
      if (this.shape.type === 'circle') {
        const dx = px - this.x, dy = py - this.y, r = this.shape.radius;
        return dx * dx + dy * dy <= r * r;
      }
      for (let i = 0; i < this.wv.length; i++) {
        const n = this.wn[i], v = this.wv[i];
        if (n.x * (px - v.x) + n.y * (py - v.y) > 0) return false;
      }
      return true;
    }

    kineticEnergy() {
      if (this.type !== 'dynamic') return 0;
      return 0.5 * this.mass * (this.vx * this.vx + this.vy * this.vy) + 0.5 * this.inertia * this.w * this.w;
    }
  }

  function applyImp(b, ix, iy, rx, ry) {
    b.vx += ix * b.invMass;
    b.vy += iy * b.invMass;
    b.w += b.invInertia * (rx * iy - ry * ix);
  }

  // ------------------------------------------------------------ collision

  function circleCircle(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const ra = a.shape.radius, rb = b.shape.radius, r = ra + rb;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return null;
    const d = Math.sqrt(d2);
    const nx = d > EPS ? dx / d : 1, ny = d > EPS ? dy / d : 0;
    return {
      normal: { x: nx, y: ny },
      points: [{ x: a.x + nx * ra, y: a.y + ny * ra, depth: r - d }],
    };
  }

  // Returns a manifold whose normal points from the polygon towards the circle.
  function circlePolygon(c, p) {
    const r = c.shape.radius, cx = c.x, cy = c.y;
    const V = p.wv, N = p.wn, n = V.length;
    let best = -Infinity, idx = 0;
    for (let i = 0; i < n; i++) {
      const s = N[i].x * (cx - V[i].x) + N[i].y * (cy - V[i].y);
      if (s > best) { best = s; idx = i; }
    }
    if (best > r) return null;
    const v1 = V[idx], v2 = V[(idx + 1) % n];
    const ex = v2.x - v1.x, ey = v2.y - v1.y;
    const u1 = (cx - v1.x) * ex + (cy - v1.y) * ey;
    const u2 = (cx - v2.x) * -ex + (cy - v2.y) * -ey;
    if (u1 <= 0 || u2 <= 0) {              // closest feature is a vertex
      const v = u1 <= 0 ? v1 : v2;
      const dx = cx - v.x, dy = cy - v.y, d = Math.hypot(dx, dy);
      if (d > r) return null;
      const nx = d > EPS ? dx / d : N[idx].x, ny = d > EPS ? dy / d : N[idx].y;
      return { normal: { x: nx, y: ny }, points: [{ x: v.x, y: v.y, depth: r - d }] };
    }
    const nx = N[idx].x, ny = N[idx].y;   // closest feature is the face
    return {
      normal: { x: nx, y: ny },
      points: [{ x: cx - nx * best, y: cy - ny * best, depth: r - best }],
    };
  }

  function findMaxSeparation(P, Q) {
    let best = -Infinity, edge = 0;
    const PN = P.wn, PV = P.wv, QV = Q.wv;
    for (let i = 0; i < PN.length; i++) {
      const n = PN[i], v = PV[i];
      let minS = Infinity;
      for (let j = 0; j < QV.length; j++) {
        const s = n.x * (QV[j].x - v.x) + n.y * (QV[j].y - v.y);
        if (s < minS) minS = s;
      }
      if (minS > best) { best = minS; edge = i; }
    }
    return { sep: best, edge };
  }

  function clipSegment(pts, nx, ny, off) {
    const d0 = nx * pts[0].x + ny * pts[0].y - off;
    const d1 = nx * pts[1].x + ny * pts[1].y - off;
    const out = [];
    if (d0 <= 0) out.push(pts[0]);
    if (d1 <= 0) out.push(pts[1]);
    if (d0 * d1 < 0) {
      const t = d0 / (d0 - d1);
      out.push({ x: pts[0].x + t * (pts[1].x - pts[0].x), y: pts[0].y + t * (pts[1].y - pts[0].y) });
    }
    return out.length ? out : null;
  }

  // Reference/incident face clipping (Box2D-style). Normal points A -> B.
  function polygonPolygon(A, B) {
    const s1 = findMaxSeparation(A, B);
    if (s1.sep > 0) return null;
    const s2 = findMaxSeparation(B, A);
    if (s2.sep > 0) return null;
    const flip = s2.sep > s1.sep + 0.1 * LINEAR_SLOP; // prefer A as reference face
    const R = flip ? B : A, I = flip ? A : B, ri = flip ? s2.edge : s1.edge;
    const n = R.wn[ri];
    const rv = R.wv, v1 = rv[ri], v2 = rv[(ri + 1) % rv.length];

    const IN = I.wn, iv = I.wv, m = iv.length;
    let minDot = Infinity, ii = 0;
    for (let j = 0; j < m; j++) {
      const d = n.x * IN[j].x + n.y * IN[j].y;
      if (d < minDot) { minDot = d; ii = j; }
    }
    let pts = [iv[ii], iv[(ii + 1) % m]];

    const tl = Math.hypot(v2.x - v1.x, v2.y - v1.y);
    const tx = (v2.x - v1.x) / tl, ty = (v2.y - v1.y) / tl;
    pts = clipSegment(pts, tx, ty, tx * v2.x + ty * v2.y);
    if (!pts) return null;
    pts = clipSegment(pts, -tx, -ty, -(tx * v1.x + ty * v1.y));
    if (!pts) return null;

    const out = [];
    for (const p of pts) {
      const sep = n.x * (p.x - v1.x) + n.y * (p.y - v1.y);
      if (sep <= 0) out.push({ x: p.x, y: p.y, depth: -sep });
    }
    if (!out.length) return null;
    const normal = flip ? { x: -n.x, y: -n.y } : { x: n.x, y: n.y };
    return { normal, points: out };
  }

  /** Narrow phase. Returned normal always points from a to b. */
  function collide(a, b) {
    const ta = a.shape.type, tb = b.shape.type;
    if (ta === 'circle' && tb === 'circle') return circleCircle(a, b);
    if (ta === 'polygon' && tb === 'circle') return circlePolygon(b, a);
    if (ta === 'circle' && tb === 'polygon') {
      const m = circlePolygon(a, b);
      if (m) m.normal = { x: -m.normal.x, y: -m.normal.y };
      return m;
    }
    return polygonPolygon(a, b);
  }

  // ------------------------------------------------------------------ joints

  function localPoint(b, wx, wy) {
    const dx = wx - b.x, dy = wy - b.y;
    return { x: dx * b.cos + dy * b.sin, y: -dx * b.sin + dy * b.cos };
  }
  function worldOffset(b, l) {
    return { x: l.x * b.cos - l.y * b.sin, y: l.x * b.sin + l.y * b.cos };
  }

  /** Pin two bodies at a shared world point. */
  class RevoluteJoint {
    constructor(bodyA, bodyB, ax, ay, opts = {}) {
      this.type = 'revolute';
      this.bodyA = bodyA; this.bodyB = bodyB;
      this.collideConnected = !!opts.collideConnected;
      this.localA = localPoint(bodyA, ax, ay);
      this.localB = localPoint(bodyB, ax, ay);
      this.acc = { x: 0, y: 0 };
      if (!this.collideConnected) { bodyA.joined.add(bodyB.id); bodyB.joined.add(bodyA.id); }
    }

    _prepare(dt) {
      const A = this.bodyA, B = this.bodyB;
      const rA = worldOffset(A, this.localA), rB = worldOffset(B, this.localB);
      this.rA = rA; this.rB = rB;
      const mSum = A.invMass + B.invMass, iA = A.invInertia, iB = B.invInertia;
      const k11 = mSum + iA * rA.y * rA.y + iB * rB.y * rB.y;
      const k12 = -(iA * rA.x * rA.y + iB * rB.x * rB.y);
      const k22 = mSum + iA * rA.x * rA.x + iB * rB.x * rB.x;
      const det = k11 * k22 - k12 * k12;
      if (Math.abs(det) > EPS) {
        this.ik11 = k22 / det; this.ik12 = -k12 / det; this.ik22 = k11 / det;
      } else { this.ik11 = this.ik12 = this.ik22 = 0; }
      const ex = (B.x + rB.x) - (A.x + rA.x), ey = (B.y + rB.y) - (A.y + rA.y);
      this.biasX = -BAUMGARTE / dt * ex;
      this.biasY = -BAUMGARTE / dt * ey;
      // warm start
      applyImp(B, this.acc.x, this.acc.y, rB.x, rB.y);
      applyImp(A, -this.acc.x, -this.acc.y, rA.x, rA.y);
    }

    _solve() {
      const A = this.bodyA, B = this.bodyB, rA = this.rA, rB = this.rB;
      const cdx = (B.vx - B.w * rB.y) - (A.vx - A.w * rA.y);
      const cdy = (B.vy + B.w * rB.x) - (A.vy + A.w * rA.x);
      const tx = this.biasX - cdx, ty = this.biasY - cdy;
      const lx = this.ik11 * tx + this.ik12 * ty;
      const ly = this.ik12 * tx + this.ik22 * ty;
      this.acc.x += lx; this.acc.y += ly;
      applyImp(B, lx, ly, rB.x, rB.y);
      applyImp(A, -lx, -ly, rA.x, rA.y);
    }
  }

  // ------------------------------------------------------------------- world

  function prepareContact(c, dt) {
    const a = c.a, b = c.b, nx = c.normal.x, ny = c.normal.y;
    const tx = ny, ty = -nx;
    const mSum = a.invMass + b.invMass, iSum_a = a.invInertia, iSum_b = b.invInertia;
    for (const p of c.points) {
      p.rax = p.x - a.x; p.ray = p.y - a.y;
      p.rbx = p.x - b.x; p.rby = p.y - b.y;
      const rnA = p.rax * ny - p.ray * nx, rnB = p.rbx * ny - p.rby * nx;
      const kN = mSum + iSum_a * rnA * rnA + iSum_b * rnB * rnB;
      p.massN = kN > EPS ? 1 / kN : 0;
      const rtA = p.rax * ty - p.ray * tx, rtB = p.rbx * ty - p.rby * tx;
      const kT = mSum + iSum_a * rtA * rtA + iSum_b * rtB * rtB;
      p.massT = kT > EPS ? 1 / kT : 0;

      const v = relVel(a, b, p);
      const vn = v.x * nx + v.y * ny;
      let bias = Math.max(BAUMGARTE / dt * Math.max(p.depth - LINEAR_SLOP, 0), 0);
      if (vn < -RESTITUTION_THRESHOLD) bias = Math.max(bias, -c.restitution * vn);
      p.bias = bias;

      // warm start
      const Px = p.acc * nx + p.tacc * tx, Py = p.acc * ny + p.tacc * ty;
      applyImp(b, Px, Py, p.rbx, p.rby);
      applyImp(a, -Px, -Py, p.rax, p.ray);
    }
  }

  function relVel(a, b, p) {
    return {
      x: (b.vx - b.w * p.rby) - (a.vx - a.w * p.ray),
      y: (b.vy + b.w * p.rbx) - (a.vy + a.w * p.rax),
    };
  }

  function solveContact(c) {
    const a = c.a, b = c.b, nx = c.normal.x, ny = c.normal.y, tx = ny, ty = -nx;
    for (const p of c.points) {
      const v = relVel(a, b, p);
      const vn = v.x * nx + v.y * ny;
      let lambda = p.massN * (p.bias - vn);
      const newAcc = Math.max(p.acc + lambda, 0);
      lambda = newAcc - p.acc; p.acc = newAcc;
      applyImp(b, lambda * nx, lambda * ny, p.rbx, p.rby);
      applyImp(a, -lambda * nx, -lambda * ny, p.rax, p.ray);
    }
    for (const p of c.points) {
      const v = relVel(a, b, p);
      const vt = v.x * tx + v.y * ty;
      let lambda = p.massT * -vt;
      const maxF = c.friction * p.acc;
      const newT = Math.min(Math.max(p.tacc + lambda, -maxF), maxF);
      lambda = newT - p.tacc; p.tacc = newT;
      applyImp(b, lambda * tx, lambda * ty, p.rbx, p.rby);
      applyImp(a, -lambda * tx, -lambda * ty, p.rax, p.ray);
    }
  }

  class World {
    constructor(opts = {}) {
      this.gravity = { x: opts.gravity?.x ?? 0, y: opts.gravity?.y ?? -9.81 };
      this.iterations = opts.iterations ?? 12;
      this.fixedDt = opts.fixedDt ?? 1 / 120;
      this.maxSteps = opts.maxSteps ?? 8;
      this.bodies = [];
      this.joints = [];
      this.contacts = [];
      this.time = 0;
      this.alpha = 0;                 // interpolation factor for rendering
      this.onPreStep = null;          // (dt) => void, e.g. for mouse springs
      this.onBeginContact = null;     // (contact) => void
      this.onEndContact = null;       // (key) => void
      this._acc = 0;
      this._prev = new Map();
    }

    createBody(shape, opts = {}) {
      const b = new Body(shape, opts);
      this.bodies.push(b);
      return b;
    }
    createCircle(x, y, radius, opts = {}) { return this.createBody(makeCircle(radius), { ...opts, x, y }); }
    createPolygon(x, y, points, opts = {}) { return this.createBody(makePolygon(points), { ...opts, x, y }); }
    createBox(x, y, w, h, opts = {}) {
      const hw = w / 2, hh = h / 2;
      return this.createBody(makePolygon([
        { x: -hw, y: -hh }, { x: hw, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh },
      ]), { ...opts, x, y });
    }

    removeBody(body) {
      this.bodies = this.bodies.filter(b => b !== body);
      this.joints = this.joints.filter(j => {
        if (j.bodyA !== body && j.bodyB !== body) return true;
        j.bodyA.joined.delete(j.bodyB.id); j.bodyB.joined.delete(j.bodyA.id);
        return false;
      });
    }

    createRevoluteJoint(bodyA, bodyB, ax, ay, opts = {}) {
      const j = new RevoluteJoint(bodyA, bodyB, ax, ay, opts);
      this.joints.push(j);
      return j;
    }

    /** Topmost dynamic/kinematic/static body under a world point. */
    queryPoint(x, y) {
      for (let i = this.bodies.length - 1; i >= 0; i--) {
        const b = this.bodies[i];
        if (b.containsPoint(x, y)) return b;
      }
      return null;
    }

    getKineticEnergy() {
      let e = 0;
      for (const b of this.bodies) e += b.kineticEnergy();
      return e;
    }

    /** Advance by real frame time using fixed steps. Returns number of steps taken. */
    update(frameDt) {
      const cap = this.fixedDt * this.maxSteps;
      this._acc = Math.min(this._acc + Math.max(0, frameDt), cap);
      let n = 0;
      while (this._acc >= this.fixedDt && n < this.maxSteps) {
        this.step(this.fixedDt);
        this._acc -= this.fixedDt;
        n++;
      }
      this.alpha = this._acc / this.fixedDt;
      return n;
    }

    /** Body pose interpolated for rendering between the last two steps. */
    static renderPose(body, alpha) {
      return {
        x: body.px + (body.x - body.px) * alpha,
        y: body.py + (body.y - body.py) * alpha,
        angle: body.pa + (body.angle - body.pa) * alpha,
      };
    }

    step(dt) {
      if (!(dt > 0)) return;
      const bodies = this.bodies;
      for (const b of bodies) {
        b.px = b.x; b.py = b.y; b.pa = b.angle;
        b._updateTransform();
      }
      if (this.onPreStep) this.onPreStep(dt);
      this.time += dt;

      this._collect();

      const g = this.gravity;
      for (const b of bodies) {
        if (b.type !== 'dynamic' || !b.awake) continue;
        const kl = 1 / (1 + dt * b.linearDamping);
        const ka = 1 / (1 + dt * b.angularDamping);
        b.vx = clamp((b.vx + (g.x + b.fx * b.invMass) * dt) * kl, MAX_LINEAR);
        b.vy = clamp((b.vy + (g.y + b.fy * b.invMass) * dt) * kl, MAX_LINEAR);
        b.w = clamp((b.w + b.torque * b.invInertia * dt) * ka, MAX_ANGULAR);
      }

      for (const c of this.contacts) prepareContact(c, dt);
      for (const j of this.joints) if (j.bodyA.awake || j.bodyB.awake) j._prepare(dt);

      for (let it = 0; it < this.iterations; it++) {
        for (const j of this.joints) if (j.bodyA.awake || j.bodyB.awake) j._solve();
        for (const c of this.contacts) solveContact(c);
      }

      for (const b of bodies) {
        if (b.type === 'static' || !b.awake) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.w * dt;
        b._updateTransform();
      }

      for (const b of bodies) {
        b.fx = b.fy = b.torque = 0;
        if (b.type !== 'dynamic' || !b.awake || !b.canSleep) continue;
        const slow = b.vx * b.vx + b.vy * b.vy < SLEEP_LINEAR * SLEEP_LINEAR &&
                     b.w * b.w < SLEEP_ANGULAR * SLEEP_ANGULAR;
        b.sleepTime = slow ? b.sleepTime + dt : 0;
        if (b.sleepTime >= SLEEP_TIME) { b.awake = false; b.vx = b.vy = b.w = 0; }
      }
    }

    _collect() {
      const bodies = this.bodies;
      for (const j of this.joints) {
        if (j.bodyA.awake && !j.bodyB.awake) j.bodyB.wake();
        if (j.bodyB.awake && !j.bodyA.awake) j.bodyA.wake();
      }
      const list = bodies.slice().sort((p, q) => p.minX - q.minX);
      const prev = this._prev, next = new Map(), contacts = [];

      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length && list[j].minX <= a.maxX; j++) {
          const b = list[j];
          if (b.minY > a.maxY || b.maxY < a.minY) continue;
          if (!a.awake && !b.awake) continue;
          if (a.joined.has(b.id)) continue;

          let p = a, q = b;
          if (p.id > q.id) { p = b; q = a; }
          if (p.awake && !q.awake && q.type === 'dynamic') q.wake();
          if (q.awake && !p.awake && p.type === 'dynamic') p.wake();

          const m = collide(p, q);
          if (!m) continue;

          const key = p.id + ':' + q.id;
          const old = prev.get(key);
          for (const pt of m.points) {
            pt.acc = 0; pt.tacc = 0;
            if (old) {
              let best = null, bd = CONTACT_MATCH_DIST2;
              for (const o of old.points) {
                const d2 = (pt.x - o.x) ** 2 + (pt.y - o.y) ** 2;
                if (d2 < bd) { bd = d2; best = o; }
              }
              if (best) { pt.acc = best.acc; pt.tacc = best.tacc; }
            }
          }
          m.a = p; m.b = q; m.key = key;
          m.friction = Math.sqrt(p.friction * q.friction);
          m.restitution = Math.max(p.restitution, q.restitution);
          next.set(key, m);
          contacts.push(m);
          if (!old && this.onBeginContact) this.onBeginContact(m);
        }
      }
      if (this.onEndContact) {
        for (const key of prev.keys()) if (!next.has(key)) this.onEndContact(key);
      }
      this._prev = next;
      this.contacts = contacts;
    }
  }

  function clamp(v, max) {
    return v > max ? max : v < -max ? -max : v;
  }

  return {
    version: '1.0.0',
    World,
    Body,
    RevoluteJoint,
    makeCircle,
    makePolygon,
    convexHull,
    collide,
    constants: { LINEAR_SLOP, BAUMGARTE, SLEEP_TIME },
  };
});
