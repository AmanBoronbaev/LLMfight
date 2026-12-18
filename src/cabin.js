/*
 * KANAT / Biamino - premium gondola cabin (close-up hero object)
 * three.js r180 via global window.THREE. No imports, no network, no DOM except a canvas texture.
 *
 *   var cab = window.buildCabin();            // optional: buildCabin({ number: 3 })
 *   scene.add(cab.root);
 *   cab.update(open, night, swing);           // open 0..1, night 0..1, swing = roll (rad, optional)
 *
 * Local frame: origin = centre of the cabin floor surface, metres, Y up, +Z front (travel, best view),
 * sliding doors on the -X side (leaves plug out to -X, then slide along Z).
 * Outer body 2.84 x 3.30 m, body top y = 2.68, cable grip clamp centred at [0, 6.565, 0].
 * The haul rope itself is NOT part of this module.
 */
(function () {
  'use strict';
  var THREE = window.THREE;
  if (!THREE) { return; }

  var PI = Math.PI, HP = PI / 2, V3 = THREE.Vector3;

  /* ------------------------------------------------------------------ dimensions */
  var HX = 1.42, HZ = 1.65, RC = 0.5, CZ = HZ - RC, GRIP_Y = 6.565;
  var JAMB = 0.635, JAMB_W = 0.065;            // clear door half width (Z) and jamb post width
  var LEAF_A = 0.004, LEAF_B = 0.628;          // closed leaf extent |z|
  var PLUG = 0.075, SLIDE = 0.665;             // door motion
  var ST = 0.03;                               // arc sampling step (m)

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  /* outward offset of the panoramic glass versus the outer outline: slight barrel + tumblehome */
  function og(y) { var t = clamp01((y - 0.43) / 1.84); return -0.022 - 0.032 * Math.pow(t, 1.6) + 0.008 * Math.sin(PI * t); }

  /* ------------------------------------------------------------------ rounded-rectangle path */
  function RRPath(hx, hz, r) {
    var a = PI * r / 2, lens = [hz - r, a, 2 * (hx - r), a, 2 * (hz - r), a, 2 * (hx - r), a, hz - r], b = [0];
    for (var i = 0; i < 9; i++) { b.push(b[i] + lens[i]); }
    this.hx = hx; this.hz = hz; this.r = r; this.b = b; this.P = b[9];
  }
  RRPath.prototype.seg = function (s) {
    var P = this.P, b = this.b, i = 0;
    s = ((s % P) + P) % P;
    while (i < 8 && s >= b[i + 1]) { i++; }
    return { i: i, t: s - b[i] };
  };
  RRPath.prototype.at = function (s, o, out) {
    var q = this.seg(s), hx = this.hx, hz = this.hz, r = this.r, cx = hx - r, cz = hz - r, t = q.t, x, z, nx, nz, th;
    switch (q.i) {
      case 0: x = hx; z = t; nx = 1; nz = 0; break;
      case 1: th = t / r; nx = Math.cos(th); nz = Math.sin(th); x = cx + r * nx; z = cz + r * nz; break;
      case 2: x = cx - t; z = hz; nx = 0; nz = 1; break;
      case 3: th = HP + t / r; nx = Math.cos(th); nz = Math.sin(th); x = -cx + r * nx; z = cz + r * nz; break;
      case 4: x = -hx; z = cz - t; nx = -1; nz = 0; break;
      case 5: th = PI + t / r; nx = Math.cos(th); nz = Math.sin(th); x = -cx + r * nx; z = -cz + r * nz; break;
      case 6: x = -cx + t; z = -hz; nx = 0; nz = -1; break;
      case 7: th = 1.5 * PI + t / r; nx = Math.cos(th); nz = Math.sin(th); x = cx + r * nx; z = -cz + r * nz; break;
      default: x = hx; z = -cz + t; nx = 1; nz = 0;
    }
    out = out || {};
    out.x = x + nx * o; out.z = z + nz * o; out.nx = nx; out.nz = nz;
    return out;
  };
  RRPath.prototype.stations = function (s0, s1, step, maxStraight) {
    var arr = [s0, s1], b = this.b, P = this.P, k, m, v, i, q, n;
    for (k = -1; k <= 2; k++) { for (m = 0; m < 10; m++) { v = b[m] + k * P; if (v > s0 + 1e-6 && v < s1 - 1e-6) { arr.push(v); } } }
    arr.sort(function (x, y) { return x - y; });
    var out = [arr[0]];
    for (i = 1; i < arr.length; i++) {
      var a0 = out[out.length - 1], a1 = arr[i];
      if (a1 - a0 < 1e-6) { continue; }
      var arc = this.seg((a0 + a1) / 2).i % 2 === 1;
      n = arc ? Math.ceil((a1 - a0) / step) : (maxStraight ? Math.ceil((a1 - a0) / maxStraight) : 1);
      for (q = 1; q < n; q++) { out.push(a0 + (a1 - a0) * q / n); }
      out.push(a1);
    }
    return out;
  };
  var PATH = new RRPath(HX, HZ, RC);
  var PANEL = new RRPath(0.62, 0.86, 0.14);

  /* ------------------------------------------------------------------ geometry helpers */
  function mergeGeos(list) {
    var geos = [], nv = 0, ni = 0, hasCol = false, i;
    for (i = 0; i < list.length; i++) {
      var g = list[i];
      if (!g) { continue; }
      if (!g.attributes.normal) { g.computeVertexNormals(); }
      if (g.attributes.color) { hasCol = true; }
      geos.push(g);
      nv += g.attributes.position.count;
      ni += g.index ? g.index.count : g.attributes.position.count;
    }
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    var col = hasCol ? new Float32Array(nv * 3) : null;
    var idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), vo = 0, io = 0;
    geos.forEach(function (g) {
      var p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, c = g.attributes.color, cnt = p.count, k;
      for (k = 0; k < cnt; k++) {
        var o3 = (vo + k) * 3;
        pos[o3] = p.getX(k); pos[o3 + 1] = p.getY(k); pos[o3 + 2] = p.getZ(k);
        nor[o3] = n.getX(k); nor[o3 + 1] = n.getY(k); nor[o3 + 2] = n.getZ(k);
        if (t) { uv[(vo + k) * 2] = t.getX(k); uv[(vo + k) * 2 + 1] = t.getY(k); }
        if (col) {
          if (c) { col[o3] = c.getX(k); col[o3 + 1] = c.getY(k); col[o3 + 2] = c.getZ(k); } else { col[o3] = col[o3 + 1] = col[o3 + 2] = 1; }
        }
      }
      if (g.index) { for (k = 0; k < g.index.count; k++) { idx[io + k] = g.index.getX(k) + vo; } io += g.index.count; } else { for (k = 0; k < cnt; k++) { idx[io + k] = vo + k; } io += cnt; }
      vo += cnt;
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) { out.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingBox(); out.computeBoundingSphere();
    return out;
  }
  function tint(g, c) {
    var n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }
  function boxUV(g, sc) {
    var p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (var i = 0; i < p.count; i++) {
      var ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), u, v;
      if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getY(i) + 0.37; v = p.getZ(i); } else { u = p.getY(i) + 0.61; v = p.getX(i); }
      uv[i * 2] = u * sc; uv[i * 2 + 1] = v * sc;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  function xf(g, x, y, z, rx, ry, rz) {
    if (rx || ry || rz) { g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'XYZ'))); }
    g.translate(x || 0, y || 0, z || 0);
    return g;
  }
  function boxAt(w, h, d, x, y, z) { return xf(new THREE.BoxGeometry(w, h, d), x, y, z); }
  /* rounded box with uniform angular corner distribution and exact normals */
  function rbox(w, h, d, r, n) {
    n = n || 3;
    var hs = [w / 2, h / 2, d / 2], seg = 2 * n + 1, i, a;
    r = Math.max(1e-4, Math.min(r, hs[0] - 1e-4, hs[1] - 1e-4, hs[2] - 1e-4));
    var g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, nr = g.attributes.normal, c = [0, 0, 0], q = [0, 0, 0];
    for (i = 0; i < p.count; i++) {
      c[0] = p.getX(i); c[1] = p.getY(i); c[2] = p.getZ(i);
      for (a = 0; a < 3; a++) {
        var H = hs[a], kk = Math.round((c[a] + H) / (2 * H) * seg), inner = H - r;
        c[a] = kk <= n ? -inner - r * Math.tan((n - kk) / n * PI / 4) : inner + r * Math.tan((kk - n - 1) / n * PI / 4);
        q[a] = Math.max(-inner, Math.min(inner, c[a]));
      }
      var dx = c[0] - q[0], dy = c[1] - q[1], dz = c[2] - q[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (L > 1e-7) { dx /= L; dy /= L; dz /= L; p.setXYZ(i, q[0] + dx * r, q[1] + dy * r, q[2] + dz * r); nr.setXYZ(i, dx, dy, dz); } else { p.setXYZ(i, c[0], c[1], c[2]); }
    }
    return g;
  }
  function rb(w, h, d, r, x, y, z, rx, ry, rz, n) { return xf(rbox(w, h, d, r, n), x, y, z, rx, ry, rz); }
  function cyl(r, h, axis, x, y, z, seg, r2) {
    var g = new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg || 24);
    if (axis === 'x') { g.rotateZ(-HP); } else if (axis === 'z') { g.rotateX(HP); }
    return g.translate(x, y, z);
  }
  function bolt(p, n, r, h) {
    var g = new THREE.CylinderGeometry(r, r, h, 6);
    g.translate(0, h / 2 - 0.001, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), n.clone().normalize()));
    return g.translate(p.x, p.y, p.z);
  }
  function arcPts(co, cy, r, a0, a1, n) {
    var out = [];
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([co + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return out;
  }
  function rrShape(hx, hz, r) {
    var s = new THREE.Shape(), cx = hx - r, cz = hz - r;
    s.moveTo(hx, -cz); s.lineTo(hx, cz); s.absarc(cx, cz, r, 0, HP, false);
    s.lineTo(-cx, hz); s.absarc(-cx, cz, r, HP, PI, false);
    s.lineTo(-hx, -cz); s.absarc(-cx, -cz, r, PI, 1.5 * PI, false);
    s.lineTo(cx, -hz); s.absarc(cx, -cz, r, 1.5 * PI, 2 * PI, false);
    return s;
  }
  function capY(shape, y, up) {
    var g = new THREE.ShapeGeometry(shape, 16);
    g.rotateX(up ? -HP : HP);
    return g.translate(0, y, 0);
  }
  /* sweep an (offset, y) profile along the rounded-rectangle path. Duplicate points = crease. */
  function sweep(path, ss, prof, flip) {
    var np = prof.length, ns = ss.length, pos = new Float32Array(ns * np * 3), nor = new Float32Array(ns * np * 3), uv = new Float32Array(ns * np * 2);
    var pn = [], vl = [], acc = 0, i, j, o = {}, sg = flip ? -1 : 1, L;
    for (i = 0; i < np; i++) {
      var nA = null, nB = null, dO, dY;
      if (i > 0) { dO = prof[i][0] - prof[i - 1][0]; dY = prof[i][1] - prof[i - 1][1]; L = Math.sqrt(dO * dO + dY * dY); acc += L; if (L > 1e-9) { nA = [dY / L, -dO / L]; } }
      if (i < np - 1) { dO = prof[i + 1][0] - prof[i][0]; dY = prof[i + 1][1] - prof[i][1]; L = Math.sqrt(dO * dO + dY * dY); if (L > 1e-9) { nB = [dY / L, -dO / L]; } }
      var nn = nA && nB ? [nA[0] + nB[0], nA[1] + nB[1]] : (nA || nB || [1, 0]);
      L = Math.sqrt(nn[0] * nn[0] + nn[1] * nn[1]) || 1;
      pn.push([nn[0] / L, nn[1] / L]); vl.push(acc);
    }
    for (j = 0; j < ns; j++) {
      for (i = 0; i < np; i++) {
        path.at(ss[j], prof[i][0], o);
        var k = j * np + i;
        pos[k * 3] = o.x; pos[k * 3 + 1] = prof[i][1]; pos[k * 3 + 2] = o.z;
        nor[k * 3] = sg * o.nx * pn[i][0]; nor[k * 3 + 1] = sg * pn[i][1]; nor[k * 3 + 2] = sg * o.nz * pn[i][0];
        uv[k * 2] = ss[j]; uv[k * 2 + 1] = vl[i];
      }
    }
    var idx = [];
    for (j = 0; j < ns - 1; j++) {
      for (i = 0; i < np - 1; i++) {
        if (Math.abs(prof[i + 1][0] - prof[i][0]) + Math.abs(prof[i + 1][1] - prof[i][1]) < 1e-9) { continue; }
        var a = j * np + i, b = a + np, c = b + 1, d = a + 1;
        if (flip) { idx.push(a, b, d, b, c, d); } else { idx.push(a, d, b, b, d, c); }
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  /* loft a closed CCW section along a spine of frames {p, a, b, su, sv} (spine tangent = a x b) */
  function loft(spine, sec, caps) {
    var ns = spine.length, nc = sec.length, pos = [], idx = [], uvs = [], j, k;
    for (j = 0; j < ns; j++) {
      var S = spine[j], su = S.su || 1, sv = S.sv || 1;
      for (k = 0; k < nc; k++) {
        var u = sec[k][0] * su, v = sec[k][1] * sv;
        pos.push(S.p.x + S.a.x * u + S.b.x * v, S.p.y + S.a.y * u + S.b.y * v, S.p.z + S.a.z * u + S.b.z * v);
        uvs.push(k / nc, j / Math.max(1, ns - 1));
      }
    }
    for (j = 0; j < ns - 1; j++) {
      for (k = 0; k < nc; k++) {
        var k2 = (k + 1) % nc, A = j * nc + k, B = A + nc, C = (j + 1) * nc + k2, D = j * nc + k2;
        idx.push(A, D, B, B, D, C);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (!caps) { return g; }
    var list = [g];
    [0, ns - 1].forEach(function (jj, e) {
      var S = spine[jj], T = new V3().crossVectors(S.a, S.b).normalize(), cp = [], cn = [], ci = [], cx = 0, cy = 0, cz = 0, base = jj * nc, m;
      if (e === 0) { T.negate(); }
      for (m = 0; m < nc; m++) { cx += pos[(base + m) * 3]; cy += pos[(base + m) * 3 + 1]; cz += pos[(base + m) * 3 + 2]; }
      cp.push(cx / nc, cy / nc, cz / nc); cn.push(T.x, T.y, T.z);
      for (m = 0; m < nc; m++) { cp.push(pos[(base + m) * 3], pos[(base + m) * 3 + 1], pos[(base + m) * 3 + 2]); cn.push(T.x, T.y, T.z); }
      for (m = 0; m < nc; m++) { var a1 = 1 + m, a2 = 1 + (m + 1) % nc; if (e === 0) { ci.push(0, a2, a1); } else { ci.push(0, a1, a2); } }
      var cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
      cg.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
      cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((nc + 1) * 2).fill(0), 2));
      cg.setIndex(ci);
      list.push(cg);
    });
    return mergeGeos(list);
  }
  function rrSec(hu, hv, r, nc) {
    var pts = [], c = [[hu - r, hv - r, 0], [-(hu - r), hv - r, HP], [-(hu - r), -(hv - r), PI], [hu - r, -(hv - r), 1.5 * PI]];
    for (var k = 0; k < 4; k++) { for (var i = 0; i <= nc; i++) { var a = c[k][2] + HP * i / nc; pts.push([c[k][0] + r * Math.cos(a), c[k][1] + r * Math.sin(a)]); } }
    return pts;
  }
  /* superellipse section (rounded-rectangular, machined look) */
  function seSec(n, e) {
    var p = [];
    for (var i = 0; i < n; i++) { var a = 2 * PI * i / n, c = Math.cos(a), s = Math.sin(a); p.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / e), Math.sign(s) * Math.pow(Math.abs(s), 2 / e)]); }
    return p;
  }
  /* vertical member following the glass line at path position s; section: hu along outward, hv along tangent */
  function post(path, s, y0, y1, oc, hu, hv, r, n, caps) {
    var spine = [], o = {};
    for (var i = 0; i <= n; i++) {
      var y = y0 + (y1 - y0) * i / n;
      path.at(s, oc(y), o);
      spine.push({ p: new V3(o.x, y, o.z), a: new V3(o.nx, 0, o.nz), b: new V3(o.nz, 0, -o.nx) });
    }
    return loft(spine, rrSec(hu, hv, r, 3), caps !== false);
  }

  /* ------------------------------------------------------------------ geometric lettering (real extruded strokes) */
  var SW = 0.165;
  function R4(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function PA(x1, y1, x2, y2, w) { var dx = x2 - x1, dy = y2 - y1, hw = w / 2 * Math.sqrt(dx * dx + dy * dy) / Math.abs(dy); return [[x1 - hw, y1], [x1 + hw, y1], [x2 + hw, y2], [x2 - hw, y2]]; }
  function RRP(x0, y0, x1, y1, r) {
    var p = [], c = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, HP], [x0 + r, y0 + r, PI], [x1 - r, y0 + r, 1.5 * PI]];
    for (var k = 0; k < 4; k++) { for (var i = 0; i <= 6; i++) { var a = c[k][2] + HP * i / 6; p.push([c[k][0] + r * Math.cos(a), c[k][1] + r * Math.sin(a)]); } }
    return p;
  }
  var DW = 0.62, SEGS = {
    t: R4(0, 1 - SW, DW, 1), m: R4(0, 0.5 - SW / 2, DW, 0.5 + SW / 2), b: R4(0, 0, DW, SW),
    lu: R4(0, 0.5, SW, 1), ll: R4(0, 0, SW, 0.5), ru: R4(DW - SW, 0.5, DW, 1), rl: R4(DW - SW, 0, DW, 0.5)
  };
  function digit(list) { return { w: DW, p: list.split(' ').map(function (k) { return SEGS[k]; }) }; }
  var GL = {
    K: { w: 0.74, p: [R4(0, 0, SW, 1), PA(0.20, 0.38, 0.637, 1, SW), PA(0.327, 0.56, 0.6455, 0, SW)] },
    A: { w: 0.80, p: [PA(0.0865, 0, 0.40, 1, SW), PA(0.7135, 0, 0.40, 1, SW), R4(0.17, 0.25, 0.63, 0.40)] },
    N: { w: 0.74, p: [R4(0, 0, SW, 1), R4(0.74 - SW, 0, 0.74, 1), PA(0.12, 1, 0.62, 0, SW)] },
    T: { w: 0.70, p: [R4(0, 1 - SW, 0.70, 1), R4(0.35 - SW / 2, 0, 0.35 + SW / 2, 1 - SW + 0.005)] },
    '/': { w: 0.44, p: [PA(0.08, 0, 0.36, 1, SW * 0.8)] },
    ' ': { w: 0.26, p: [] },
    '0': { w: 0.66, p: [RRP(0, 0, 0.66, 1, 0.27)], h: RRP(SW, SW, 0.66 - SW, 1 - SW, 0.27 - SW * 0.75) },
    '1': { w: 0.40, p: [R4(0.40 - SW, 0, 0.40, 1), [[0.02, 0.70], [0.26, 0.86], [0.26, 1.0], [0.02, 0.84]]] },
    '2': digit('t ru m ll b'), '3': digit('t ru m rl b'), '4': digit('lu m ru rl'), '5': digit('t lu m rl b'),
    '6': digit('t lu ll m rl b'), '7': digit('t ru rl'), '8': digit('t lu ll ru rl m b'), '9': digit('t lu ru m rl b')
  };
  function textGeo(str, cap, depth) {
    var x = 0, geos = [], track = 0.16;
    for (var i = 0; i < str.length; i++) {
      var gl = GL[str[i]] || GL[' '], shapes = [];
      gl.p.forEach(function (poly, pi) {
        var sh = new THREE.Shape(poly.map(function (v) { return new THREE.Vector2(x + v[0], v[1]); }));
        if (gl.h && pi === 0) { sh.holes.push(new THREE.Path(gl.h.map(function (v) { return new THREE.Vector2(x + v[0], v[1]); }))); }
        shapes.push(sh);
      });
      if (shapes.length) { geos.push(new THREE.ExtrudeGeometry(shapes, { depth: depth / cap, bevelEnabled: false, curveSegments: 6 })); }
      x += gl.w + track;
    }
    var g = mergeGeos(geos);
    g.scale(cap, cap, cap);
    g.userData.width = (x - track) * cap;
    return g;
  }
  function placeText(str, cap, right, origin, center) {
    var g = textGeo(str, cap, 0.0035), up = new V3(0, 1, 0), out = right.clone().cross(up);
    if (center) { g.translate(-g.userData.width / 2, 0, 0); }
    g.applyMatrix4(new THREE.Matrix4().makeBasis(right, up, out).setPosition(origin));
    return g;
  }

  /* ------------------------------------------------------------------ profiles (offset from outer outline, y) */
  var PROF = (function () {
    var p = {}, i, y;
    p.lowA = arcPts(-0.172, -0.045, 0.16, -HP, 0, 10).concat([[-0.012, 0.0]]);
    var groove = [[-0.012, 0.333], [-0.012, 0.333], [-0.020, 0.336], [-0.020, 0.336], [-0.020, 0.342], [-0.020, 0.342], [-0.012, 0.345], [-0.012, 0.345], [-0.012, 0.392], [-0.017, 0.400], [-0.036, 0.404]];
    p.lowB = [[-0.012, 0.0]].concat(groove);
    p.leafLow = [[-0.058, 0.012], [-0.020, 0.0135], [-0.0135, 0.019], [-0.012, 0.028]].concat(groove);
    p.bump = [[-0.017, -0.083], [-0.007, -0.077], [-0.0015, -0.063], [0, -0.047], [-0.0015, -0.031], [-0.007, -0.017], [-0.017, -0.011]];
    p.sill = [[-0.038, 0.398], [-0.015, 0.401], [-0.0075, 0.413], [-0.008, 0.431], [og(0.45) + 0.0045, 0.4495], [og(0.45) - 0.003, 0.4545]];
    p.glass = []; p.leafGlass = [];
    for (i = 0; i <= 16; i++) { y = 0.432 + (2.266 - 0.432) * i / 16; p.glass.push([og(y), y]); y = 0.432 + (2.262 - 0.432) * i / 16; p.leafGlass.push([og(y), y]); }
    p.topG = [[og(2.232) - 0.006, 2.230], [og(2.236) + 0.006, 2.234], [og(2.25) + 0.0115, 2.249], [og(2.27) + 0.009, 2.271], [og(2.282) + 0.0015, 2.2835], [og(2.286) - 0.014, 2.2875]];
    p.leafTopG = [[og(2.226) - 0.006, 2.224], [og(2.23) + 0.006, 2.228], [og(2.243) + 0.0115, 2.242], [og(2.258) + 0.008, 2.2595], [og(2.266) - 0.002, 2.2665], [og(2.268) - 0.012, 2.268]];
    p.rim = [[-0.062, 2.280], [-0.041, 2.2895], [-0.023, 2.304], [-0.011, 2.328], [-0.0045, 2.358], [-0.002, 2.40], [-0.002, 2.468], [-0.002, 2.468], [-0.010, 2.4715], [-0.010, 2.4715], [-0.010, 2.4775], [-0.010, 2.4775], [-0.002, 2.481], [-0.002, 2.481], [-0.002, 2.52]]
      .concat(arcPts(-0.162, 2.52, 0.16, 0, HP, 12).slice(1));
    p.lining = [[-0.085, 0.0], [-0.085, 0.40]];
    p.sillCap = [[-0.085, 0.40], [-0.103, 0.40], [-0.103, 0.40], [-0.103, 0.43], [-0.103, 0.43], [-0.016, 0.43]];
    p.topLin = [[og(2.258) - 0.006, 2.252], [-0.074, 2.29], [-0.10, 2.33], [-0.10, 2.33], [-0.20, 2.33]];
    p.topLinDoor = [[-0.10, 2.29], [-0.10, 2.33], [-0.10, 2.33], [-0.20, 2.33]];
    p.cove = [[-0.20, 2.33], [-0.20, 2.37]];
    return p;
  })();

  /* ------------------------------------------------------------------ shared canvas texture (honey pine) */
  var TEX = null;
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function textures() {
    if (TEX) { return TEX; }
    TEX = {};
    var N = 1024, cv = document.createElement('canvas'), g, R = rng(11), i, k;
    cv.width = cv.height = N; g = cv.getContext('2d');
    var planks = 7, pw = N / planks;
    for (i = 0; i < planks; i++) {
      var x0 = Math.round(i * pw), x1 = Math.round((i + 1) * pw), joint = Math.floor(R() * N);
      for (var part = 0; part < 2; part++) {
        var r = 222 + R() * 16 - 8, gg = 178 + R() * 14 - 7, bb = 122 + R() * 14 - 7;
        g.fillStyle = 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (bb | 0) + ')';
        if (part === 0) { g.fillRect(x0, 0, x1 - x0, joint); } else { g.fillRect(x0, joint, x1 - x0, N - joint); }
      }
      for (k = 0; k < 46; k++) {
        var gx = x0 + R() * (x1 - x0), amp = 1 + R() * 3.5, f = (1 + Math.floor(R() * 3)) * 2 * PI / N, ph = R() * 7, dark = R() < 0.6;
        g.strokeStyle = dark ? 'rgba(150,96,46,' + (0.05 + R() * 0.16).toFixed(3) + ')' : 'rgba(255,236,200,' + (0.05 + R() * 0.12).toFixed(3) + ')';
        g.lineWidth = 0.6 + R() * 1.8;
        g.beginPath();
        for (var yy = 0; yy <= N; yy += 16) { var xx = gx + Math.sin(yy * f + ph) * amp + Math.sin(yy * f * 3.1 + ph * 2) * amp * 0.3; if (yy === 0) { g.moveTo(xx, yy); } else { g.lineTo(xx, yy); } }
        g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, N); g.clip();
        g.restore();
        g.stroke();
      }
      g.fillStyle = 'rgba(92,60,30,0.55)'; g.fillRect(x0, 0, 2, N);
      g.fillRect(x0, joint - 1, x1 - x0, 2);
    }
    var t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    TEX.wood = t;
    return TEX;
  }

  /* ------------------------------------------------------------------ materials (procedural sky reflections, no envmap) */
  var SKY_GLSL = [
    'uniform float uNight;', 'uniform float uEnvK;',
    'vec3 kanatSky( vec3 r, float rough ) {',
    '  float h = r.y; float sf = 0.012 + rough * 0.55;',
    '  vec3 zen = mix( vec3( 0.20, 0.38, 0.72 ), vec3( 0.018, 0.035, 0.10 ), uNight );',
    '  vec3 hor = mix( vec3( 0.80, 0.86, 0.91 ), vec3( 0.20, 0.24, 0.42 ), uNight );',
    '  vec3 gnd = mix( vec3( 0.16, 0.15, 0.12 ), vec3( 0.012, 0.014, 0.02 ), uNight );',
    '  vec3 sky = mix( hor, zen, pow( clamp( h, 0.0, 1.0 ), 0.6 ) );',
    '  float rid = smoothstep( -0.01, 0.012 + sf, h ) * ( 1.0 - smoothstep( 0.035, 0.11 + sf, h ) );',
    '  sky = mix( sky, mix( vec3( 0.96, 0.97, 0.99 ), vec3( 0.30, 0.33, 0.46 ), uNight ), rid * ( 0.6 - 0.4 * rough ) );',
    '  vec3 g2 = gnd * ( 0.7 + 0.3 * smoothstep( -0.6, 0.0, h ) );',
    '  return mix( g2, sky, smoothstep( -sf, sf, h ) );',
    '}',
    'vec3 kanatBRDF( vec3 f0, float rough, float nv ) {',
    '  vec4 c0 = vec4( -1.0, -0.0275, -0.572, 0.022 ); vec4 c1 = vec4( 1.0, 0.0425, 1.04, -0.04 );',
    '  vec4 r = rough * c0 + c1; float a = min( r.x * r.x, exp2( -9.28 * nv ) ) * r.x + r.y;',
    '  vec2 ab = vec2( -1.04, 1.04 ) * a + r.zw; return f0 * ab.x + ab.y;',
    '}'
  ].join('\n');
  var INJ = [
    '#ifdef KANAT_GLASS',
    '{',
    '  float kNV = clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );',
    '  float kF = 0.04 + 0.96 * pow( 1.0 - kNV, 5.0 );',
    '  vec3 kE = vec3( 0.0 );',
    '  #ifndef USE_ENVMAP',
    '    vec3 kR = inverseTransformDirection( reflect( -geometryViewDir, normal ), viewMatrix );',
    '    kE = ( gl_FrontFacing ? kanatSky( kR, material.roughness ) : mix( vec3( 0.30, 0.29, 0.27 ), vec3( 0.95, 0.72, 0.50 ), uNight ) ) * kF * uEnvK;',
    '  #endif',
    '  vec3 kC = totalDiffuse * diffuseColor.a + totalSpecular + kE + totalEmissiveRadiance;',
    '  float kA = 1.0 - ( 1.0 - diffuseColor.a ) * ( 1.0 - kF * 0.85 );',
    '  kA = clamp( max( kA, max( kC.r, max( kC.g, kC.b ) ) ), 0.0, 1.0 );',
    '  outgoingLight = kC / max( kA, 0.0001 );',
    '  diffuseColor.a = kA;',
    '}',
    '#else',
    '  #ifndef USE_ENVMAP',
    '  {',
    '    float kNV = clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );',
    '    vec3 kR = inverseTransformDirection( reflect( -geometryViewDir, normal ), viewMatrix );',
    '    outgoingLight += kanatSky( kR, material.roughness ) * kanatBRDF( material.specularColor, material.roughness, kNV ) * uEnvK;',
    '    #ifdef USE_CLEARCOAT',
    '      float kNc = clamp( dot( geometryClearcoatNormal, geometryViewDir ), 0.0, 1.0 );',
    '      vec3 kRc = inverseTransformDirection( reflect( -geometryViewDir, geometryClearcoatNormal ), viewMatrix );',
    '      float kFc = 0.04 + 0.96 * pow( 1.0 - kNc, 5.0 );',
    '      outgoingLight += kanatSky( kRc, material.clearcoatRoughness ) * kFc * material.clearcoat * uEnvK;',
    '    #endif',
    '  }',
    '  #endif',
    '#endif'
  ].join('\n');
  function envify(mat, nightU, k, glass) {
    var envK = { value: k };
    mat.userData.envK = envK;
    if (glass) { mat.defines = { KANAT_GLASS: '' }; }
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uNight = nightU;
      sh.uniforms.uEnvK = envK;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + SKY_GLSL)
        .replace('#include <opaque_fragment>', INJ + '\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = function () { return glass ? 'kanat-glass-1' : 'kanat-env-1'; };
    return mat;
  }
  var WARM = new THREE.Color(1.0, 0.78, 0.56);
  function makeMaterials(nightU) {
    var tex = textures(), M = {};
    M.red = envify(new THREE.MeshPhysicalMaterial({ color: 0xdc3526, roughness: 0.3, metalness: 0.04, clearcoat: 1, clearcoatRoughness: 0.05 }), nightU, 1.0);
    M.white = envify(new THREE.MeshPhysicalMaterial({ color: 0xf3f0ea, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }), nightU, 1.0);
    M.rubber = envify(new THREE.MeshPhysicalMaterial({ color: 0x1b1d1f, roughness: 0.66, metalness: 0 }), nightU, 0.7);
    M.graphite = envify(new THREE.MeshPhysicalMaterial({ color: 0x5b6169, roughness: 0.32, metalness: 0.82, clearcoat: 0.45, clearcoatRoughness: 0.14 }), nightU, 1.6);
    M.steel = envify(new THREE.MeshPhysicalMaterial({ color: 0xd5d8dc, roughness: 0.16, metalness: 1 }), nightU, 1.0);
    M.dark = envify(new THREE.MeshPhysicalMaterial({ color: 0x0b131b, roughness: 0.1, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 }), nightU, 1.0);
    M.lining = new THREE.MeshStandardMaterial({ color: 0xede9e2, roughness: 0.82, emissive: WARM, emissiveIntensity: 0.18 });
    M.ceiling = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.9, emissive: WARM, emissiveIntensity: 0.45 });
    M.wood = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.62, emissive: WARM, emissiveMap: tex.wood, emissiveIntensity: 0.06 });
    M.fabric = new THREE.MeshPhysicalMaterial({ color: 0xd9d1c4, roughness: 0.86, sheen: 0.6, sheenRoughness: 0.55, sheenColor: 0xffffff, emissive: WARM, emissiveIntensity: 0.06 });
    function glass(single) {
      var m = envify(new THREE.MeshPhysicalMaterial({ color: 0x2c6466, roughness: 0.03, metalness: 0, ior: 1.5, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), nightU, 1.9, true);
      m.forceSinglePass = single;
      return m;
    }
    M.glass = glass(false);
    M.glassLeaf = glass(true);
    /* multiplicative smoky-turquoise transmission filter (paired with every glass mesh, order independent) */
    M.tint = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.66, 0.83, 0.83), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor
    });
    M.tint.forceSinglePass = true;
    M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    M.signal = new THREE.MeshBasicMaterial({ color: 0xfff1dc });
    return M;
  }

  /* ------------------------------------------------------------------ geometry build (cached per cabin number) */
  var CACHE = {};
  var LED_COVE = [1.0, 0.80, 0.58], LED_PANEL = [1.0, 0.93, 0.82], LED_TOE = [1.0, 0.68, 0.40];

  function buildGeometry(num) {
    if (CACHE[num]) { return CACHE[num]; }
    var S = {}, LF = {}, LB = {}, path = PATH, b = path.b, P = path.P, tmp = {}, i;
    function add(B, k, g) { (B[k] = B[k] || []).push(g); }
    function sx(z) { return b[4] + CZ - z; }
    var ringAll = path.stations(0, P, ST);
    var ringND = path.stations(sx(-(JAMB + 0.025)), sx(JAMB + 0.025) + P, ST);
    var doorSS = path.stations(sx(JAMB + 0.025), sx(-(JAMB + 0.025)), ST);

    /* ---- outer shell */
    add(S, 'red', sweep(path, ringAll, PROF.lowA));
    add(S, 'red', sweep(path, ringND, PROF.lowB));
    add(S, 'red', sweep(path, ringAll, PROF.rim));
    add(S, 'red', capY(rrShape(HX - 0.162, HZ - 0.162, RC - 0.162), 2.68, true));
    add(S, 'red', capY(rrShape(HX - 0.172, HZ - 0.172, RC - 0.172), -0.205, false));
    add(S, 'rubber', sweep(path, ringAll, PROF.bump));
    add(S, 'rubber', sweep(path, ringND, PROF.sill));
    add(S, 'rubber', sweep(path, ringND, PROF.topG));
    [[b[8] - P + 0.002, b[1] - 0.002], [b[1] + 0.002, b[4] - 0.002], [b[4] + 0.002, sx(0.675)], [sx(-0.675), b[5] - 0.002], [b[5] + 0.002, b[8] - 0.002]].forEach(function (r) {
      add(S, 'glass', sweep(path, path.stations(r[0], r[1], ST), PROF.glass));
    });
    /* corner glazing joints: slim black outer cover + graphite inner post */
    [b[1], b[4], b[5], b[8]].forEach(function (s) {
      add(S, 'rubber', post(path, s, 0.405, 2.284, function (y) { return og(y) + 0.0025; }, 0.0065, 0.026, 0.0045, 14));
      add(S, 'graphite', post(path, s, 0.424, 2.262, function (y) { return og(y) - 0.033; }, 0.025, 0.03, 0.008, 14));
    });
    /* underside skids and corner bumpers */
    add(S, 'rubber', rb(0.08, 0.02, 2.5, 0.008, 0.78, -0.212, 0));
    add(S, 'rubber', rb(0.08, 0.02, 2.5, 0.008, -0.78, -0.212, 0));
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) { add(S, 'rubber', cyl(0.05, 0.024, 'y', c[0] * 1.02, -0.214, c[1] * 1.25, 20)); });

    /* ---- door frame (static) */
    [JAMB + JAMB_W / 2, -(JAMB + JAMB_W / 2)].forEach(function (z) {
      add(S, 'graphite', post(path, sx(z), -0.004, 2.33, function (y) { return og(Math.max(y, 0.43)) - 0.040; }, 0.046, JAMB_W / 2, 0.007, 18));
      var zs = z > 0 ? 1 : -1;
      add(S, 'signal', rb(0.012, 0.07, 0.022, 0.005, -(HX + og(2.0) + 0.009), 2.0, zs * (JAMB + JAMB_W / 2)));
    });
    add(S, 'graphite', boxAt(0.07, 0.018, 2 * JAMB, -(HX - 0.065), 2.281, 0));
    add(S, 'steel', boxAt(0.086, 0.016, 2 * JAMB, -(HX - 0.055), -0.004, 0));
    for (i = 0; i < 6; i++) { add(S, 'steel', boxAt(0.0045, 0.003, 2 * JAMB - 0.05, -(HX - 0.024) + i * 0.0125, 0.0055, 0)); }

    /* ---- lettering */
    var txt = 'KANAT / ' + num;
    add(S, 'white', placeText(txt, 0.13, new V3(0, 0, -1), new V3(HX - 0.0128, 0.105, 0.98)));
    add(S, 'white', placeText(num, 0.17, new V3(1, 0, 0), new V3(0, 0.085, HZ - 0.0128), true));
    add(S, 'white', placeText(txt, 0.085, new V3(-1, 0, 0), new V3(0, 0.13, -(HZ - 0.0128)), true));
    add(S, 'white', placeText('KANAT', 0.055, new V3(0, 0, 1), new V3(-(HX - 0.0128), 0.17, -1.06)));

    /* ---- interior */
    add(S, 'wood', capY(rrShape(HX - 0.085, HZ - 0.085, RC - 0.085), 0, true));
    add(S, 'lining', sweep(path, ringND, PROF.lining, true));
    add(S, 'wood', sweep(path, ringND, PROF.sillCap, true));
    add(S, 'ceiling', sweep(path, ringND, PROF.topLin, true));
    add(S, 'ceiling', sweep(path, doorSS, PROF.topLinDoor, true));
    add(S, 'glow', tint(sweep(path, ringAll, PROF.cove, true), LED_COVE));
    var ceil = rrShape(HX - 0.2, HZ - 0.2, RC - 0.2);
    ceil.holes.push(rrShape(0.62, 0.86, 0.14));
    add(S, 'ceiling', capY(ceil, 2.37, false));
    add(S, 'glow', tint(capY(rrShape(0.62, 0.86, 0.14), 2.385, false), LED_PANEL));
    add(S, 'ceiling', sweep(PANEL, PANEL.stations(0, PANEL.P, 0.03), [[0, 2.37], [0, 2.385]], true));
    /* exterior warm accent line tucked under the roof rim */
    add(S, 'glow', tint(sweep(path, ringND, [[-0.047, 2.2875], [-0.0475, 2.2825], [-0.0445, 2.2788], [-0.0405, 2.2778], [-0.0365, 2.2795], [-0.0342, 2.284], [-0.0335, 2.298]]), LED_COVE));
    /* ceiling speaker / vent grilles */
    for (i = 0; i < 9; i++) {
      add(S, 'graphite', boxAt(0.16, 0.004, 0.008, 0.0, 2.368, 1.07 + i * 0.016));
      add(S, 'graphite', boxAt(0.16, 0.004, 0.008, 0.0, 2.368, -1.07 - i * 0.016));
    }

    /* benches: back wall (-Z) and opposite-door wall (+X); centre and -X aisle stay free */
    var wz = -(HZ - 0.085), wx = HX - 0.085;
    add(S, 'wood', rb(1.84, 0.03, 0.48, 0.008, 0, 0.345, wz + 0.245));
    add(S, 'graphite', rb(1.72, 0.33, 0.34, 0.01, 0, 0.162, wz + 0.18));
    add(S, 'glow', tint(boxAt(1.66, 0.012, 0.012, 0, 0.01, wz + 0.356), LED_TOE));
    [-1, 1].forEach(function (sd) {
      add(S, 'fabric', rb(0.905, 0.10, 0.47, 0.038, sd * 0.4555, 0.412, wz + 0.243, 0, 0, 0, 4));
      add(S, 'fabric', rb(0.905, 0.40, 0.085, 0.034, sd * 0.4555, 0.705, wz + 0.06, -0.1, 0, 0, 4));
    });
    var bz = -0.07;
    add(S, 'wood', rb(0.48, 0.03, 1.74, 0.008, wx - 0.245, 0.345, bz));
    add(S, 'graphite', rb(0.34, 0.33, 1.62, 0.01, wx - 0.18, 0.162, bz));
    add(S, 'glow', tint(boxAt(0.012, 0.012, 1.56, wx - 0.356, 0.01, bz), LED_TOE));
    [-1, 1].forEach(function (sd) {
      add(S, 'fabric', rb(0.47, 0.10, 0.855, 0.038, wx - 0.243, 0.412, bz + sd * 0.4295, 0, 0, 0, 4));
      add(S, 'fabric', rb(0.085, 0.40, 0.855, 0.034, wx - 0.06, 0.705, bz + sd * 0.4295, 0, 0, -0.1, 4));
    });
    /* handrail loop (interrupted at the door) with wall brackets on the glazing posts */
    var rs = path.stations(sx(-0.80), sx(0.80) + P, 0.05, 0.25), rpts = [];
    rs.forEach(function (s) { path.at(s, -0.15, tmp); rpts.push(new V3(tmp.x, 1.05, tmp.z)); });
    add(S, 'steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rpts, false, 'centripetal'), 360, 0.0165, 12, false));
    [b[1], b[4], b[5], b[8]].forEach(function (s) {
      var oi = og(1.05) - 0.058, a = path.at(s, (oi - 0.15) / 2, {});
      var g = new THREE.CylinderGeometry(0.009, 0.009, 0.15 + oi + 0.004, 12);
      g.rotateZ(-HP); g.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.atan2(a.nz, a.nx)));
      add(S, 'steel', g.translate(a.x, 1.05, a.z));
      var f = path.at(s, oi - 0.003, {}), fg = new THREE.CylinderGeometry(0.022, 0.022, 0.006, 20);
      fg.rotateZ(-HP); fg.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.atan2(f.nz, f.nx)));
      add(S, 'steel', fg.translate(f.x, 1.05, f.z));
    });
    [-0.80, 0.80].forEach(function (z) {
      add(S, 'steel', cyl(0.0165, 2.33, 'y', -(HX - 0.15), 1.165, z, 16));
      add(S, 'steel', cyl(0.034, 0.008, 'y', -(HX - 0.15), 0.004, z, 24));
      add(S, 'steel', cyl(0.034, 0.008, 'y', -(HX - 0.15), 2.326, z, 24));
    });

    /* ---- roof equipment */
    var RY = 2.68;
    add(S, 'graphite', rb(0.92, 0.10, 0.62, 0.035, 0, RY + 0.045, 0));
    add(S, 'graphite', rb(0.06, 0.05, 0.55, 0.012, 0.30, RY + 0.115, 0));
    add(S, 'graphite', rb(0.06, 0.05, 0.55, 0.012, -0.30, RY + 0.115, 0));
    var PY = RY + 0.215;
    [-1, 1].forEach(function (sd) {
      add(S, 'graphite', rb(0.10, 0.19, 0.22, 0.02, sd * 0.175, RY + 0.18, 0));
      add(S, 'graphite', cyl(0.066, 0.03, 'x', sd * 0.24, PY, 0, 32));
      add(S, 'rubber', cyl(0.07, 0.012, 'x', sd * 0.117, PY, 0, 32));
      for (var k = 0; k < 4; k++) {
        var an = k * HP + PI / 4;
        add(S, 'steel', bolt(new V3(sd * 0.255, PY + Math.sin(an) * 0.042, Math.cos(an) * 0.042), new V3(sd, 0, 0), 0.008, 0.008));
      }
      [-1, 1].forEach(function (s2) {
        add(S, 'steel', bolt(new V3(sd * 0.175 + 0.03, RY + 0.275, s2 * 0.075), new V3(0, 1, 0), 0.009, 0.01));
        add(S, 'steel', bolt(new V3(sd * 0.175 - 0.03, RY + 0.275, s2 * 0.075), new V3(0, 1, 0), 0.009, 0.01));
      });
    });
    for (i = 0; i < 10; i++) {
      var bxp = i < 5 ? -0.40 + i * 0.2 : -0.40 + (i - 5) * 0.2;
      add(S, 'steel', bolt(new V3(bxp, RY + 0.095, i < 5 ? 0.27 : -0.27), new V3(0, 1, 0), 0.011, 0.01));
    }
    add(S, 'steel', cyl(0.048, 0.50, 'x', 0, PY, 0, 28));
    add(S, 'graphite', cyl(0.105, 0.22, 'x', 0, PY, 0, 40));
    /* door drive housing with louvres */
    add(S, 'graphite', rb(0.30, 0.09, 1.30, 0.03, -0.82, RY + 0.035, 0));
    for (i = 0; i < 9; i++) { add(S, 'graphite', rb(0.22, 0.012, 0.03, 0.004, -0.82, RY + 0.083, -0.40 + i * 0.1)); }
    /* roof hatch with hinges */
    add(S, 'rubber', rb(0.68, 0.02, 0.60, 0.008, 0.42, RY + 0.005, -0.80));
    add(S, 'red', rb(0.66, 0.035, 0.58, 0.012, 0.42, RY + 0.0125, -0.80));
    [-1, 1].forEach(function (sd) {
      add(S, 'steel', cyl(0.013, 0.10, 'x', 0.42 + sd * 0.19, RY + 0.022, -1.104, 16));
      add(S, 'steel', rb(0.10, 0.005, 0.07, 0.002, 0.42 + sd * 0.19, RY + 0.032, -1.065));
      add(S, 'steel', bolt(new V3(0.42 + sd * 0.19 - 0.03, RY + 0.034, -1.055), new V3(0, 1, 0), 0.005, 0.004));
      add(S, 'steel', bolt(new V3(0.42 + sd * 0.19 + 0.03, RY + 0.034, -1.055), new V3(0, 1, 0), 0.005, 0.004));
      add(S, 'steel', cyl(0.007, 0.03, 'y', 0.42 + sd * 0.07, RY + 0.043, -0.54, 12));
    });
    add(S, 'steel', cyl(0.008, 0.16, 'x', 0.42, RY + 0.058, -0.54, 12));
    /* solar panel (front right) */
    add(S, 'graphite', rb(0.72, 0.035, 0.56, 0.01, 0.48, RY + 0.0125, 0.78));
    for (var cxi = 0; cxi < 4; cxi++) { for (var czi = 0; czi < 3; czi++) { add(S, 'dark', boxAt(0.165, 0.008, 0.168, 0.48 - 0.2625 + cxi * 0.175, RY + 0.032, 0.78 - 0.178 + czi * 0.178)); } }
    /* ventilation hood (front left) */
    add(S, 'graphite', rb(0.50, 0.07, 0.26, 0.028, -0.30, RY + 0.03, 1.02));
    for (i = 0; i < 4; i++) { add(S, 'graphite', boxAt(0.44, 0.007, 0.012, -0.30, RY + 0.018 + i * 0.012, 1.153)); }
    /* antenna fin */
    var fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(0.16, 0); fin.quadraticCurveTo(0.05, 0.03, 0.02, 0.085); fin.quadraticCurveTo(0.0, 0.07, 0, 0);
    add(S, 'graphite', xf(new THREE.ExtrudeGeometry(fin, { depth: 0.026, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 10 }), -0.62, RY - 0.004, -1.02, 0, HP, 0));

    /* ---- hanger arm: curved C-arm from roof pivot to the cable grip head */
    var armPts = [[0, 2.92], [0, 3.22], [0.04, 3.58], [0.21, 4.08], [0.44, 4.62], [0.575, 5.12], [0.58, 5.56], [0.485, 5.96], [0.33, 6.26], [0.215, 6.42]]
      .map(function (p) { return new V3(p[0], p[1], 0); });
    var curve = new THREE.CatmullRomCurve3(armPts, false, 'centripetal');
    function armFrame(t, sc) {
      var p = curve.getPointAt(t), T = curve.getTangentAt(t), a = new V3(-T.y, T.x, 0).normalize();
      var su = (0.088 - 0.03 * t) * (sc || 1), sv = (0.095 + 0.03 * Math.sin(Math.min(1, t * 2.2) * HP) - 0.045 * t) * (sc || 1);
      return { p: p, a: a, b: new V3(0, 0, 1), su: su, sv: sv, T: T };
    }
    var spine = [], armSec = seSec(40, 3.2);
    for (i = 0; i <= 120; i++) { spine.push(armFrame(i / 120)); }
    add(S, 'graphite', loft(spine, armSec, false));
    /* bolted flange nodes on the arm */
    [0.5, 0.86].forEach(function (tc) {
      var sp = [];
      for (var q = 0; q <= 3; q++) { var fr = armFrame(tc - 0.012 + 0.024 * q / 3, 1.22); sp.push(fr); }
      add(S, 'graphite', loft(sp, armSec, true));
      [0, 1].forEach(function (e) {
        var fr = armFrame(e ? tc + 0.012 : tc - 0.012), dir = fr.T.clone().multiplyScalar(e ? 1 : -1);
        for (var m = 0; m < 8; m++) {
          var an = (m + 0.5) / 8 * 2 * PI, c = Math.cos(an), s = Math.sin(an);
          var u = Math.sign(c) * Math.pow(Math.abs(c), 2 / 3.2) * fr.su * 1.11, v = Math.sign(s) * Math.pow(Math.abs(s), 2 / 3.2) * fr.sv * 1.11;
          add(S, 'steel', bolt(fr.p.clone().addScaledVector(fr.a, u).addScaledVector(fr.b, v), dir, 0.0075, 0.009));
        }
      });
    });
    /* red ID plate with white number on the arm */
    (function () {
      var fr = armFrame(0.2), ang = Math.atan2(fr.T.y, fr.T.x) - HP, zf = fr.sv + 0.004;
      add(S, 'graphite', rb(0.05, 0.04, 0.03, 0.006, fr.p.x, fr.p.y, zf - 0.008, 0, 0, ang));
      add(S, 'red', rb(0.075, 0.11, 0.008, 0.003, fr.p.x, fr.p.y, zf + 0.008, 0, 0, ang));
      var ng = textGeo(num, 0.04, 0.0015);
      ng.translate(-ng.userData.width / 2, -0.02, 0); ng.rotateZ(ang + HP); ng.rotateZ(-HP);
      add(S, 'white', ng.translate(fr.p.x, fr.p.y, zf + 0.0118));
    })();
    /* grip head, jaws around the rope axis, spring pack, balancer with guide rollers */
    add(S, 'graphite', rb(0.22, 0.20, 0.30, 0.035, 0.235, 6.47, 0));
    (function () {
      var RO = 0.062, RI = 0.036, a40 = 40 * PI / 180, a150 = 150 * PI / 180, sh = new THREE.Shape();
      sh.moveTo(RO * Math.cos(-a150), RO * Math.sin(-a150));
      sh.absarc(0, 0, RO, -a150, -a40, false);
      sh.lineTo(0.14, -0.046); sh.lineTo(0.14, 0.046);
      sh.lineTo(RO * Math.cos(a40), RO * Math.sin(a40));
      sh.absarc(0, 0, RO, a40, a150, false);
      sh.lineTo(RI * Math.cos(a150), RI * Math.sin(a150));
      sh.absarc(0, 0, RI, a150, -a150, true);
      sh.closePath();
      var jg = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 24 });
      add(S, 'graphite', jg.translate(0, GRIP_Y, -0.11));
      for (var m = -1; m <= 1; m += 2) {
        add(S, 'steel', bolt(new V3(0.085, GRIP_Y + 0.03, m * 0.08), new V3(0, 0, m), 0.0095, 0.01));
        add(S, 'steel', bolt(new V3(0.085, GRIP_Y - 0.03, m * 0.08), new V3(0, 0, m), 0.0095, 0.01));
      }
    })();
    add(S, 'graphite', rb(0.17, 0.03, 0.18, 0.01, 0.13, GRIP_Y + 0.052, 0, 0, 0, -0.22));
    add(S, 'steel', cyl(0.034, 0.34, 'z', 0.235, 6.60, 0, 28));
    for (i = 0; i < 7; i++) { add(S, 'graphite', cyl(0.038, 0.012, 'z', 0.235, 6.60, -0.15 + i * 0.05, 28)); }
    add(S, 'graphite', rb(0.07, 0.085, 0.92, 0.02, 0.385, 6.50, 0));
    add(S, 'steel', cyl(0.022, 0.11, 'x', 0.385, 6.50, 0, 20));
    add(S, 'steel', cyl(0.032, 0.012, 'x', 0.426, 6.50, 0, 24));
    [-1, 1].forEach(function (sd) {
      add(S, 'steel', cyl(0.015, 0.03, 'x', 0.43, 6.50, sd * 0.39, 16));
      add(S, 'rubber', cyl(0.072, 0.05, 'x', 0.465, 6.50, sd * 0.39, 36));
      add(S, 'steel', cyl(0.04, 0.062, 'x', 0.465, 6.50, sd * 0.39, 28));
      add(S, 'steel', bolt(new V3(0.496, 6.50, sd * 0.39), new V3(1, 0, 0), 0.014, 0.012));
      add(S, 'steel', bolt(new V3(0.42, 6.53, sd * 0.30), new V3(1, 0, 0), 0.008, 0.008));
      add(S, 'steel', bolt(new V3(0.42, 6.47, sd * 0.30), new V3(1, 0, 0), 0.008, 0.008));
    });

    /* ---- sliding door leaves (built at closed position) */
    function leaf(B, zA, zB) {
      var ss = [sx(zB), sx(zA)];
      add(B, 'red', sweep(path, ss, PROF.leafLow));
      add(B, 'rubber', sweep(path, ss, PROF.sill));
      add(B, 'glassLeaf', sweep(path, ss, PROF.leafGlass));
      add(B, 'rubber', sweep(path, ss, PROF.leafTopG));
      add(B, 'lining', sweep(path, ss, [[-0.058, 0.014], [-0.058, 0.40]], true));
      add(B, 'graphite', sweep(path, ss, [[-0.058, 0.40], [-0.066, 0.40], [-0.066, 0.40], [-0.066, 0.43], [-0.066, 0.43], [-0.016, 0.43]], true));
      var o1 = og(2.21), o2 = og(2.262);
      add(B, 'graphite', sweep(path, ss, [[o1 - 0.003, 2.21], [o1 - 0.02, 2.21], [o1 - 0.02, 2.21], [o2 - 0.02, 2.262], [o2 - 0.02, 2.262], [o2 - 0.003, 2.262]], true));
      [zA + 0.006, zB - 0.006].forEach(function (z) {
        add(B, 'rubber', post(path, sx(z), 0.013, 0.43, function () { return -0.0355; }, 0.0245, 0.007, 0.004, 2));
        add(B, 'rubber', post(path, sx(z), 0.43, 2.266, function (y) { return og(y) - 0.022; }, 0.025, 0.007, 0.004, 12));
      });
      /* inner grab bar on each leaf */
      var zc = (zA + zB) / 2 + (zA > 0 ? 0.12 : -0.12);
      add(B, 'steel', cyl(0.012, 0.36, 'y', -(HX - 0.094), 1.10, zc, 14));
      add(B, 'steel', cyl(0.007, 0.034, 'x', -(HX - 0.075), 0.95, zc, 10));
      add(B, 'steel', cyl(0.007, 0.034, 'x', -(HX - 0.075), 1.25, zc, 10));
    }
    leaf(LF, LEAF_A, LEAF_B);
    leaf(LB, -LEAF_B, -LEAF_A);

    function finish(B) { var o = {}; Object.keys(B).forEach(function (k) { o[k] = mergeGeos(B[k]); if (k === 'wood') { boxUV(o[k], 1); } }); return o; }
    CACHE[num] = { body: finish(S), leafF: finish(LF), leafB: finish(LB) };
    return CACHE[num];
  }

  /* ------------------------------------------------------------------ public factory */
  window.buildCabin = function (opts) {
    opts = opts || {};
    var n = opts.number !== undefined ? Math.max(0, Math.floor(+opts.number) || 0) : 1, num = (n < 10 ? '0' : '') + n;
    var geo = buildGeometry(num), nightU = { value: 0 }, M = makeMaterials(nightU);
    var root = new THREE.Group(), sw = new THREE.Group(), body = new THREE.Group(), leafF = new THREE.Group(), leafB = new THREE.Group();
    root.name = 'KANAT-cabin-' + num;
    sw.position.set(0, GRIP_Y, 0);
    body.position.set(0, -GRIP_Y, 0);
    root.add(sw); sw.add(body); body.add(leafF); body.add(leafB);
    var calls = 0;
    function fill(group, set) {
      Object.keys(set).forEach(function (k) {
        var mesh = new THREE.Mesh(set[k], M[k]), isGlass = k === 'glass' || k === 'glassLeaf', lit = !isGlass && k !== 'glow' && k !== 'signal';
        mesh.name = 'kanat-' + k;
        mesh.castShadow = lit; mesh.receiveShadow = lit;
        group.add(mesh);
        calls += (k === 'glass') ? 2 : 1;
        if (isGlass) {
          var tm = new THREE.Mesh(set[k], M.tint);
          tm.name = 'kanat-' + k + '-tint';
          group.add(tm);
          calls += 1;
        }
      });
    }
    fill(body, geo.body); fill(leafF, geo.leafF); fill(leafB, geo.leafB);
    root.userData.grip = new V3(0, GRIP_Y, 0);
    root.userData.drawCalls = calls;
    root.userData.size = { width: 2 * HX, depth: 2 * HZ, top: 2.68 };

    var last = { open: -1, night: -1, swing: NaN };
    function update(open, night, swing) {
      open = clamp01(+open || 0); night = clamp01(+night || 0); swing = isFinite(+swing) ? +swing : 0;
      if (open !== last.open) {
        var plug = PLUG * smooth(0, 0.22, open), slide = SLIDE * smooth(0.22, 1, open);
        leafF.position.set(-plug, 0, slide);
        leafB.position.set(-plug, 0, -slide);
        if (open <= 0.001) { M.signal.color.setRGB(1.0, 0.92, 0.80); } else if (open >= 0.999) { M.signal.color.setRGB(0.35, 1.6, 0.6); } else { M.signal.color.setRGB(2.2, 0.75, 0.12); }
      }
      if (night !== last.night) {
        nightU.value = night;
        var k = 0.9 + 4.6 * night;
        M.glow.color.setRGB(k, k, k);
        M.lining.emissiveIntensity = 0.18 + 0.62 * night;
        M.ceiling.emissiveIntensity = 0.45 + 0.75 * night;
        M.fabric.emissiveIntensity = 0.07 + 0.55 * night;
        M.wood.emissiveIntensity = 0.06 + 0.52 * night;
      }
      if (swing !== last.swing) { sw.rotation.z = swing; }
      last.open = open; last.night = night; last.swing = swing;
    }
    update(0, 0, 0);
    function dispose() {
      Object.keys(M).forEach(function (k) { M[k].dispose(); });
    }
    return { root: root, update: update, dispose: dispose };
  };
})();
