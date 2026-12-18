/* KANAT — подвесной привод верхней станции (drive.js)
   window.buildDrive() -> { root, update(distance, night) }
   Требует глобальный window.THREE (r180). Единицы — метры, Y вверх. */
(function () {
  'use strict';
  window.buildDrive = function () {
    var THREE = window.THREE;
    var PI = Math.PI;
    var root = new THREE.Group();
    root.name = 'kanat-drive';

    /* ---------- палитра ---------- */
    var GR = 0x3a3e45, GR2 = 0x4b5058, GR3 = 0x24262a, STEEL = 0x6f757b, MACH = 0xb9bec3, GALV = 0x9fa6ab,
      OR = 0xc8662f, OR2 = 0xd4884d, RED = 0xdc3526, RUB = 0x121314, MOTOR = 0x858c92, LGREY = 0xb3b9bd,
      CAB = 0x1a1b1e, ROPE = 0x4b4f53, WHITE = 0xe9e7e0;

    /* ---------- материалы ---------- */
    var matMetal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.5, emissive: 0x40280f, emissiveIntensity: 0 });
    var matPaint = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.08, roughness: 0.62, emissive: 0x40280f, emissiveIntensity: 0 });
    var matRubber = new THREE.MeshStandardMaterial({ color: 0x151617, metalness: 0.0, roughness: 0.93, emissive: 0x40280f, emissiveIntensity: 0 });
    var matLamp = new THREE.MeshBasicMaterial({ vertexColors: true });

    /* ---------- батчер: merge по материалу ---------- */
    var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(),
      _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _nm = new THREE.Matrix3(),
      UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
    function Batch() { this.p = []; this.n = []; this.c = []; }
    Batch.prototype.addM = function (g, col, m) {
      var ng = g.userData.ni || (g.userData.ni = g.index ? g.toNonIndexed() : g);
      var pa = ng.attributes.position, na = ng.attributes.normal, P = this.p, N = this.n, Cc = this.c;
      _nm.getNormalMatrix(m); _c.set(col);
      for (var i = 0, l = pa.count; i < l; i++) {
        _v.fromBufferAttribute(pa, i).applyMatrix4(m); P.push(_v.x, _v.y, _v.z);
        _v.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize(); N.push(_v.x, _v.y, _v.z);
        Cc.push(_c.r, _c.g, _c.b);
      }
    };
    Batch.prototype.add = function (g, col, x, y, z, rx, ry, rz, sx, sy, sz) {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
      _m.compose(_p.set(x || 0, y || 0, z || 0), _q, _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz));
      this.addM(g, col, _m);
    };
    Batch.prototype.geometry = function () {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.computeBoundingSphere(); g.computeBoundingBox();
      this.p = this.n = this.c = null;
      return g;
    };
    Batch.prototype.mesh = function (mat, name) {
      var m = new THREE.Mesh(this.geometry(), mat);
      m.name = name; m.castShadow = true; m.receiveShadow = true;
      return m;
    };

    /* ---------- примитивы ---------- */
    var B = new THREE.BoxGeometry(1, 1, 1);
    var CY = new THREE.CylinderGeometry(1, 1, 1, 24);
    var CY12 = new THREE.CylinderGeometry(1, 1, 1, 12);
    var CY8 = new THREE.CylinderGeometry(1, 1, 1, 8);
    var HX = new THREE.CylinderGeometry(1, 1, 1, 6);
    var SPH = new THREE.SphereGeometry(1, 16, 10);
    function box(b, col, x, y, z, sx, sy, sz, rx, ry, rz) { b.add(B, col, x, y, z, rx, ry, rz, sx, sy, sz); }
    function cylY(b, col, x, y, z, r, h, g) { b.add(g || CY, col, x, y, z, 0, 0, 0, r, h, r); }
    function cylX(b, col, x, y, z, r, l, g) { b.add(g || CY, col, x, y, z, 0, 0, PI / 2, r, l, r); }
    function cylZ(b, col, x, y, z, r, l, g) { b.add(g || CY, col, x, y, z, PI / 2, 0, 0, r, l, r); }
    function boltY(b, x, y, z, r, col) { cylY(b, col || STEEL, x, y, z, r, r * 1.1, HX); }
    function boltX(b, x, y, z, r, col) { cylX(b, col || STEEL, x, y, z, r, r * 1.1, HX); }
    function boltZ(b, x, y, z, r, col) { cylZ(b, col || STEEL, x, y, z, r, r * 1.1, HX); }
    function strut(b, col, x1, y1, z1, x2, y2, z2, w, d, g) {
      _d.set(x2 - x1, y2 - y1, z2 - z1); var L = _d.length(); _q.setFromUnitVectors(UP, _d.normalize());
      _m.compose(_p.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), _q, _s.set(w, L, d));
      b.addM(g || B, col, _m);
    }
    function ibeamX(b, col, x1, x2, cy, z, h, w) {
      var L = x2 - x1, m = (x1 + x2) / 2, tf = 0.022;
      box(b, col, m, cy + h / 2 - tf / 2, z, L, tf, w); box(b, col, m, cy - h / 2 + tf / 2, z, L, tf, w); box(b, col, m, cy, z, L, h - 2 * tf, 0.014);
    }
    function ibeamZ(b, col, z1, z2, cy, x, h, w) {
      var L = z2 - z1, m = (z1 + z2) / 2, tf = 0.02;
      box(b, col, x, cy + h / 2 - tf / 2, m, w, tf, L); box(b, col, x, cy - h / 2 + tf / 2, m, w, tf, L); box(b, col, x, cy, m, 0.012, h - 2 * tf, L);
    }
    function flat(g) { var n = g.toNonIndexed(); n.computeVertexNormals(); return n; }
    function lathe(pts, segs) {
      var a = []; for (var i = 0; i < pts.length; i += 2) a.push(new THREE.Vector2(pts[i], pts[i + 1]));
      return new THREE.LatheGeometry(a, segs);
    }
    function ringLathe(r1, r2, y1, y2, segs) { return flat(lathe([r1, y1, r2, y1, r2, y2, r1, y2, r1, y1], segs)); }

    /* ---------- опорные размеры ---------- */
    var YR = 6.6, WX = 0, WZ = -12.8, WR = 4.5, TX = 4.5, CX = 7.1;
    var FR = [-7.2, -2.0, 3.2, 8.4, 13.6];     // рядовые рамы
    var TRZ = [-13.8, -11.8];                  // фермы над шкивом
    var TIRE_R = 0.26, TIRE_Y = 7.12, TIRE_N = 40, TIRE_Z0 = -10.4, TIRE_DZ = 0.55;
    var SH_R = 0.24, SH_Y = YR + 0.026 + SH_R, SH_Z = [12.0, 12.55, 13.1, 13.65, 14.2, 14.75];

    var sm = new Batch(), sp = new Batch(), lamp = new Batch();
    var s, i, k, a, x, z;

    /* ================= КАРКАС ================= */
    function column(sx, cz) {
      var cx = sx * CX, H = 8.19, cy = 0.03 + H / 2;
      box(sm, GR, cx - 0.139, cy, cz, 0.022, H, 0.3); box(sm, GR, cx + 0.139, cy, cz, 0.022, H, 0.3); box(sm, GR, cx, cy, cz, 0.256, H, 0.014);
      box(sm, GR2, cx, 0.015, cz, 0.56, 0.03, 0.5);
      box(sm, GR2, cx, 8.215, cz, 0.36, 0.014, 0.34);
      for (var ix = -1; ix <= 1; ix += 2) for (var iz = -1; iz <= 1; iz += 2) {
        cylY(sm, MACH, cx + ix * 0.225, 0.06, cz + iz * 0.195, 0.012, 0.07, CY8);
        boltY(sm, cx + ix * 0.225, 0.045, cz + iz * 0.195, 0.026, STEEL);
        cylY(sm, STEEL, cx + ix * 0.225, 0.032, cz + iz * 0.195, 0.036, 0.005, CY12);
        box(sm, GR, cx + ix * 0.2, 0.13, cz + iz * 0.1, 0.1, 0.2, 0.012);
      }
      // рёбра жёсткости и стыковая накладка
      for (var yy = 2.6; yy < 8; yy += 2.6) { box(sm, GR, cx, yy, cz - 0.075, 0.25, 0.012, 0.13); box(sm, GR, cx, yy, cz + 0.075, 0.25, 0.012, 0.13); }
      box(sm, GR2, cx + sx * 0.152, 4.1, cz, 0.012, 0.42, 0.26);
      for (ix = -1; ix <= 1; ix += 2) for (iz = -1.5; iz <= 1.5; iz += 1) boltX(sm, cx + sx * 0.164, 4.1 + iz * 0.1, cz + ix * 0.085, 0.016);
      // небольшая метка
      box(sp, OR2, cx + sx * 0.1515, 1.5, cz, 0.004, 0.12, 0.3);
      box(sp, GR3, cx + sx * 0.1515, 1.62, cz, 0.004, 0.04, 0.3);
    }
    for (s = -1; s <= 1; s += 2) {
      for (i = 0; i < FR.length; i++) column(s, FR[i]);
      for (i = 0; i < TRZ.length; i++) column(s, TRZ[i]);
      // продольные связи по верху колонн
      ibeamZ(sm, GR, -13.95, 13.75, 8.02, s * CX, 0.24, 0.17);
      ibeamZ(sm, GR, -13.8, 13.6, 6.35, s * (CX + 0.02), 0.16, 0.1);
    }
    // рядовые рамы: ригель + подкосы
    for (i = 0; i < FR.length; i++) {
      z = FR[i];
      ibeamX(sm, GR, -CX - 0.15, CX + 0.15, 8.02, z, 0.4, 0.22);
      for (s = -1; s <= 1; s += 2) {
        strut(sm, GR, s * (CX - 0.15), 6.92, z, s * 6.27, 7.84, z, 0.1, 0.1);
        box(sm, GR2, s * 6.72, 7.42, z + 0.056, 0.2, 0.2, 0.012, 0, 0, s * 0.65);
        box(sm, GR2, s * (CX - 0.2), 7.0, z, 0.16, 0.3, 0.14); box(sm, GR2, s * 6.3, 7.79, z, 0.3, 0.05, 0.16);
        for (k = -1; k <= 1; k += 2) { boltY(sm, s * 6.3 + k * 0.1, 7.76, z + 0.06, 0.014); boltY(sm, s * 6.3 + k * 0.1, 7.76, z - 0.06, 0.014); }
        // рёбра ригеля над хребтовой балкой
        box(sm, GR, s * TX, 8.02, z - 0.06, 0.012, 0.35, 0.1); box(sm, GR, s * TX, 8.02, z + 0.06, 0.012, 0.35, 0.1);
        // вертикальные сервисные лампы на внешней полке колонны
        box(sm, GR3, s * (CX + 0.17), 5.5, z, 0.04, 1.0, 0.09);
        box(lamp, 0xfff0d2, s * (CX + 0.196), 5.5, z, 0.014, 0.94, 0.06);
      }
      // лампы под ригелем
      var LX = [0, -2.55, 2.55], LL = [1.5, 1.0, 1.0];
      for (k = 0; k < 3; k++) {
        box(sm, GR3, LX[k], 7.6, z, LL[k], 0.045, 0.1);
        box(lamp, 0xffefcf, LX[k], 7.57, z, LL[k] - 0.05, 0.018, 0.074);
        cylY(sm, STEEL, LX[k] - LL[k] * 0.36, 7.72, z, 0.006, 0.2, CY8); cylY(sm, STEEL, LX[k] + LL[k] * 0.36, 7.72, z, 0.006, 0.2, CY8);
      }
    }
    // фермы над шкивом
    var PN = 10, PW = 2 * CX / PN;
    for (i = 0; i < 2; i++) {
      z = TRZ[i];
      box(sm, GR, 0, 8.15, z, 2 * CX + 0.3, 0.14, 0.16); box(sm, GR, 0, 7.52, z, 2 * CX + 0.3, 0.14, 0.16);
      for (k = 0; k <= PN; k++) {
        x = -CX + k * PW;
        if (k > 0 && k < PN) box(sm, GR, x, 7.835, z, 0.08, 0.49, 0.1);
        if (k < PN) {
          var up = (k < PN / 2) ? (k % 2 === 0) : (k % 2 === 1);
          strut(sm, GR, x + 0.05, up ? 7.6 : 8.07, z, x + PW - 0.05, up ? 8.07 : 7.6, z, 0.07, 0.07);
        }
        for (var f = -1; f <= 1; f += 2) for (var t = 0; t < 2; t++) {
          var gy = t ? 8.07 : 7.6;
          box(sm, GR2, x, gy, z + f * 0.086, 0.3, 0.2, 0.012);
          for (var bx = -1; bx <= 1; bx += 2) for (var by = -1; by <= 1; by += 2) boltZ(sm, x + bx * 0.1, gy + by * 0.06, z + f * 0.097, 0.014);
        }
      }
      // лампы над шкивом
      for (s = -1; s <= 1; s += 2) {
        box(sm, GR3, s * 1.95, 7.425, z, 1.2, 0.045, 0.1);
        box(lamp, 0xffefcf, s * 1.95, 7.396, z, 1.14, 0.016, 0.074);
      }
      // выгоревшие оранжево-графитовые полосы на нижнем поясе
      for (k = -4; k <= 4; k++) if (k !== 0) box(sp, (k & 1) ? OR2 : GR3, k * 0.18 + (k > 0 ? 5.3 : -5.3), 7.52, z + (i ? 0.0815 : -0.0815), 0.18, 0.142, 0.004);
    }
    // распорки между фермами
    var TIEX = [-5.68, -2.84, 2.84, 5.68];
    for (k = 0; k < 4; k++) {
      box(sm, GR, TIEX[k], 8.15, WZ, 0.08, 0.08, 1.84);
      strut(sm, GR, TIEX[k], 8.12, TRZ[0] + 0.08, TIEX[k] + (k % 2 ? -1 : 1) * 1.42, 8.12, TRZ[1] - 0.08, 0.05, 0.05);
    }
    box(sm, GR, -5.68, 7.52, WZ, 0.08, 0.08, 1.84); box(sm, GR, 5.68, 7.52, WZ, 0.08, 0.08, 1.84);

    /* ================= ПРИВОДНОЙ БЛОК НА ОСИ ================= */
    box(sm, GR2, WX, 7.43, WZ, 2.0, 0.04, 2.16);
    for (k = 0; k < 14; k++) { a = k / 14 * PI * 2; boltY(sm, WX + Math.cos(a) * 0.9, 7.405, WZ + Math.sin(a) * 0.9, 0.022); }
    cylY(sm, MACH, WX, 6.9, WZ, 0.2, 0.12);                     // вал
    cylY(sm, GR2, WX, 7.0, WZ, 0.34, 0.1);
    cylY(sm, GR2, WX, 7.23, WZ, 0.46, 0.36);                    // корпус подшипника
    cylY(sm, GR, WX, 7.395, WZ, 0.62, 0.03);
    for (k = 0; k < 12; k++) { a = (k + 0.5) / 12 * PI * 2; boltY(sm, WX + Math.cos(a) * 0.55, 7.372, WZ + Math.sin(a) * 0.55, 0.02, MACH); }
    for (k = 0; k < 8; k++) { a = k / 8 * PI * 2; sm.add(B, GR, WX + Math.cos(a) * 0.62, 7.25, WZ + Math.sin(a) * 0.62, 0, -a, 0, 0.34, 0.28, 0.018); }
    cylY(sp, OR2, WX, 7.1, WZ, 0.463, 0.05);
    // редуктор
    box(sm, GR2, WX, 7.81, WZ, 0.9, 0.72, 1.0);
    box(sp, OR2, WX, 7.63, WZ, 0.906, 0.1, 1.006); box(sp, GR3, WX, 7.705, WZ, 0.906, 0.03, 1.006);
    for (k = -3; k <= 3; k++) { box(sm, GR, WX + k * 0.12, 7.93, WZ + 0.51, 0.02, 0.4, 0.04); box(sm, GR, WX + k * 0.12, 7.93, WZ - 0.51, 0.02, 0.4, 0.04); }
    box(sm, GR, WX, 8.18, WZ, 0.56, 0.02, 0.66);
    for (k = 0; k < 10; k++) { a = k / 10 * PI * 2; boltY(sm, WX + Math.cos(a) * 0.24, 8.195, WZ + Math.sin(a) * 0.29, 0.014, MACH); }
    cylY(sm, MACH, WX, 8.21, WZ, 0.035, 0.05, CY12);            // сапун
    cylZ(sm, MACH, WX - 0.25, 7.55, WZ + 0.505, 0.035, 0.02, CY12); cylZ(lamp, 0xc9a23a, WX - 0.25, 7.55, WZ + 0.517, 0.024, 0.006, CY12); // масломер
    box(sp, RED, WX + 0.3, 7.52, WZ + 0.503, 0.12, 0.05, 0.004);
    // главный двигатель (+X)
    var MY = 7.9, MZ = WZ;
    cylX(sm, MACH, 0.72, MY, MZ, 0.05, 0.56, CY12);
    cylX(sm, GR, 0.6, MY, MZ, 0.13, 0.2); cylX(sp, OR, 0.6, MY, MZ, 0.133, 0.05);
    for (k = 0; k < 8; k++) { a = k / 8 * PI * 2; boltX(sm, 0.705, MY + Math.cos(a) * 0.095, MZ + Math.sin(a) * 0.095, 0.014, MACH); }
    cylX(sm, MACH, 0.86, MY, MZ, 0.25, 0.022);                  // тормозной диск
    box(sp, OR, 0.86, MY + 0.2, MZ + 0.14, 0.14, 0.14, 0.12, 0.6, 0, 0); box(sm, GR, 0.86, MY - 0.2, MZ + 0.2, 0.08, 0.3, 0.06);
    cylX(sp, MOTOR, 1.6, MY, MZ, 0.28, 1.1);
    cylX(sp, MOTOR, 1.03, MY, MZ, 0.3, 0.06); cylX(sp, MOTOR, 2.17, MY, MZ, 0.3, 0.06);
    for (k = 0; k < 26; k++) { a = k / 26 * PI * 2; sp.add(B, MOTOR, 1.6, MY + Math.sin(a) * 0.29, MZ + Math.cos(a) * 0.29, -a, 0, 0, 1.04, 0.045, 0.01); }
    cylX(sp, GR3, 2.33, MY, MZ, 0.29, 0.26); cylX(sm, GR, 2.465, MY, MZ, 0.2, 0.012, CY12);
    cylX(sp, OR2, 1.32, MY, MZ, 0.318, 0.09); cylX(sp, GR3, 1.41, MY, MZ, 0.318, 0.035);
    box(sp, MOTOR, 1.6, MY + 0.02, MZ + 0.34, 0.3, 0.22, 0.12);
    for (k = 0; k < 4; k++) boltZ(sp, 1.6 + ((k & 1) ? 0.12 : -0.12), MY + 0.02 + ((k & 2) ? 0.08 : -0.08), MZ + 0.405, 0.012, MACH);
    cylY(sp, CAB, 1.6, MY - 0.2, MZ + 0.36, 0.02, 0.26, CY8);
    for (k = 0; k < 2; k++) {
      x = 1.2 + k * 0.8;
      box(sm, GR, x, 7.5, WZ, 0.1, 0.1, 1.84);
      box(sp, MOTOR, x, 7.585, MZ - 0.24, 0.12, 0.07, 0.16); box(sp, MOTOR, x, 7.585, MZ + 0.24, 0.12, 0.07, 0.16);
      boltY(sm, x, 7.63, MZ - 0.28, 0.016, MACH); boltY(sm, x, 7.63, MZ + 0.28, 0.016, MACH);
    }
    cylY(sm, GR, 1.9, MY + 0.3, MZ, 0.03, 0.04, CY12);          // рым
    // аварийный привод и гидростанция (-X)
    cylX(sm, MACH, -0.58, 7.78, WZ, 0.035, 0.3, CY12);
    cylX(sp, OR2, -1.05, 7.78, WZ, 0.19, 0.7); cylX(sp, GR3, -1.48, 7.78, WZ, 0.2, 0.16);
    for (k = 0; k < 16; k++) { a = k / 16 * PI * 2; sp.add(B, OR2, -1.03, 7.78 + Math.sin(a) * 0.2, WZ + Math.cos(a) * 0.2, -a, 0, 0, 0.6, 0.035, 0.008); }
    box(sm, GR, -0.85, 7.5, WZ, 0.08, 0.1, 1.84); box(sm, GR, -1.35, 7.5, WZ, 0.08, 0.1, 1.84);
    box(sp, MOTOR, -0.85, 7.57, WZ, 0.1, 0.04, 0.34); box(sp, MOTOR, -1.35, 7.57, WZ, 0.1, 0.04, 0.34);
    box(sm, GR2, -2.0, 7.66, WZ - 0.3, 0.5, 0.36, 0.5); box(sm, GR, -2.0, 7.5, WZ, 0.1, 0.1, 1.84);
    for (k = 0; k < 3; k++) {
      cylY(sm, GR3, -2.15 + k * 0.16, 7.86, WZ + 0.3, 0.06, 0.5, CY12); b0(-2.15 + k * 0.16);
    }
    function b0(xx) { sp.add(SPH, RED, xx, 8.11, WZ + 0.3, 0, 0, 0, 0.06, 0.035, 0.06); box(sm, GR, xx, 7.585, WZ + 0.3, 0.14, 0.05, 0.14); }
    box(sm, GR, -2.0, 7.5, WZ + 0.3, 0.6, 0.06, 0.08);
    // шкаф управления
    box(sp, LGREY, -3.3, 7.83, WZ - 0.55, 0.7, 0.56, 0.3); box(sm, GR, -3.3, 7.5, WZ, 0.1, 0.1, 1.84);
    box(sp, 0xa2a9ad, -3.3, 7.83, WZ - 0.397, 0.62, 0.48, 0.008);
    cylZ(sp, RED, -3.1, 7.95, WZ - 0.385, 0.028, 0.03, CY12); cylZ(lamp, 0x6dff8c, -3.3, 7.95, WZ - 0.39, 0.016, 0.012, CY8); cylZ(lamp, 0xffa53a, -3.38, 7.95, WZ - 0.39, 0.016, 0.012, CY8);
    box(sp, CAB, -3.3, 7.72, WZ - 0.39, 0.3, 0.1, 0.006);
    box(sm, GR, -3.3, 7.52, WZ - 0.55, 0.6, 0.06, 0.26);
    cylY(lamp, 0xff9a2e, 2.33, MY + 0.325, MZ, 0.035, 0.05, CY12); // маячок

    /* ---------- тормозные суппорты на тормозном кольце шкива ---------- */
    function pol(r, ang) { return [WX + Math.cos(ang) * r, WZ + Math.sin(ang) * r]; }
    function caliper(cx, cz) {
      var ang = Math.atan2(cz - WZ, cx - WX), p;
      box(sm, GR, cx, 7.25, cz, 0.14, 0.4, 0.14);
      p = pol(3.22, ang); sp.add(B, OR, p[0], 6.995, p[1], 0, -ang, 0, 0.46, 0.11, 0.26);
      p = pol(3.24, ang); sp.add(B, OR, p[0], 6.83, p[1], 0, -ang, 0, 0.44, 0.1, 0.26);
      p = pol(3.425, ang); sp.add(B, OR, p[0], 6.91, p[1], 0, -ang, 0, 0.07, 0.27, 0.26);
      p = pol(3.18, ang); sm.add(B, GR3, p[0], 6.936, p[1], 0, -ang, 0, 0.26, 0.012, 0.2);
      p = pol(3.18, ang); sm.add(B, GR3, p[0], 6.889, p[1], 0, -ang, 0, 0.26, 0.012, 0.2);
      p = pol(3.18, ang); cylY(sm, GR2, p[0], 7.08, p[1], 0.07, 0.07, CY12);
      for (var q = -1; q <= 1; q += 2) {
        p = pol(3.463, ang); var tx = -Math.sin(ang) * 0.09 * q, tz = Math.cos(ang) * 0.09 * q;
        sm.add(HX, MACH, p[0] + tx, 6.91, p[1] + tz, 0, -ang, PI / 2, 0.02, 0.02, 0.02);
        sm.add(HX, MACH, p[0] + tx, 6.99, p[1] + tz, 0, -ang, PI / 2, 0.02, 0.02, 0.02);
      }
      p = pol(3.0, ang); cylY(sp, CAB, p[0], 7.25, p[1], 0.012, 0.4, CY8);
    }
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 2; i++) caliper(s * 3.04, TRZ[i]);

    /* ---------- вспомогательный привод с шестернёй ---------- */
    var PINX = -Math.sqrt(4.0 * 4.0 - 1.0), PINZ = TRZ[1];
    cylY(sm, MACH, PINX, 6.98, PINZ, 0.05, 0.26, CY12);
    box(sm, GR2, PINX, 7.27, PINZ, 0.3, 0.34, 0.3);
    cylZ(sp, OR2, PINX, 7.27, PINZ + 0.42, 0.13, 0.54); cylZ(sp, GR3, PINX, 7.27, PINZ + 0.73, 0.135, 0.1);
    for (k = 0; k < 12; k++) { a = k / 12 * PI * 2; sp.add(B, OR2, PINX + Math.cos(a) * 0.135, 7.27 + Math.sin(a) * 0.135, PINZ + 0.42, 0, 0, a, 0.03, 0.008, 0.46); }
    for (k = 0; k < 4; k++) boltY(sm, PINX + ((k & 1) ? 0.11 : -0.11), 7.095, PINZ + ((k & 2) ? 0.11 : -0.11), 0.014, MACH);

    /* ---------- дуга каната на шкиве (прямые ветви — чужой модуль) ---------- */
    var arc = new THREE.TorusGeometry(WR, 0.026, 8, 72, PI); arc.rotateX(-PI / 2);
    sp.add(arc, ROPE, WX, YR, WZ);

    /* ================= КОНВЕЙЕРЫ НАД КОЛЕЯМИ ================= */
    var CZ0 = TIRE_Z0 - 0.3, CZ1 = TIRE_Z0 + (TIRE_N - 1) * TIRE_DZ + 0.3, CZM = (CZ0 + CZ1) / 2, CZL = CZ1 - CZ0;
    var SPZ0 = TRZ[1] + 0.08, SPZ1 = 14.95;
    for (s = -1; s <= 1; s += 2) {
      var tx0 = s * TX;
      // хребтовая коробчатая балка
      box(sm, GR, tx0, 7.68, (SPZ0 + SPZ1) / 2, 0.36, 0.28, SPZ1 - SPZ0);
      for (k = 0; k < 5; k++) box(sp, (k & 1) ? GR3 : OR2, tx0, 7.68, 14.87 - k * 0.17, 0.366, 0.286, 0.17);
      box(sp, RED, tx0, 7.68, 14.953, 0.12, 0.12, 0.006);
      for (k = 0; k < 4; k++) {
        z = -9.0 + k * 6.2;
        for (var f2 = -1; f2 <= 1; f2 += 2) {
          box(sm, GR2, tx0 + f2 * 0.186, 7.68, z, 0.012, 0.24, 0.5);
          for (var q2 = 0; q2 < 8; q2++) boltX(sm, tx0 + f2 * 0.196, 7.62 + (q2 & 1) * 0.12, z - 0.18 + (q2 >> 1) * 0.12, 0.013);
        }
      }
      // швеллеры конвейера, направляющие, ремни
      for (var f3 = -1; f3 <= 1; f3 += 2) {
        var xc = tx0 + f3 * 0.3;
        box(sm, GR2, xc, TIRE_Y, CZM, 0.014, 0.24, CZL);
        box(sm, GR2, xc + f3 * 0.02, TIRE_Y + 0.114, CZM, 0.05, 0.012, CZL); box(sm, GR2, xc + f3 * 0.02, TIRE_Y - 0.114, CZM, 0.05, 0.012, CZL);
        var xr = tx0 + f3 * 0.19;
        box(sm, STEEL, xr, 6.77, CZM, 0.045, 0.012, CZL + 0.1); box(sm, STEEL, xr + f3 * 0.0165, 6.795, CZM, 0.012, 0.05, CZL + 0.1);
        box(sm, STEEL, xr + f3 * 0.05, 6.8, CZ1 + 0.32, 0.012, 0.05, 0.6, 0, f3 * 0.2, 0); box(sm, STEEL, xr + f3 * 0.05, 6.8, CZ0 - 0.32, 0.012, 0.05, 0.6, 0, -f3 * 0.2, 0);
      }
      var xb = s * (TX + 0.385);
      box(sp, RUB, xb, TIRE_Y + 0.088, CZM, 0.024, 0.008, CZL - 0.6); box(sp, RUB, xb, TIRE_Y - 0.088, CZM, 0.024, 0.008, CZL - 0.6);
      for (i = 0; i < TIRE_N; i++) {
        z = TIRE_Z0 + i * TIRE_DZ;
        for (f3 = -1; f3 <= 1; f3 += 2) {
          box(sm, STEEL, tx0 + f3 * 0.3, TIRE_Y, z, 0.07, 0.1, 0.13);
          boltX(sm, tx0 + f3 * 0.338, TIRE_Y + 0.035, z + 0.045, 0.011, MACH); boltX(sm, tx0 + f3 * 0.338, TIRE_Y - 0.035, z - 0.045, 0.011, MACH);
        }
        if (i % 2 === 1 && i < TIRE_N - 1) {         // подвески направляющих
          var zz = z + TIRE_DZ / 2;
          for (f3 = -1; f3 <= 1; f3 += 2) box(sm, GR2, tx0 + f3 * 0.212, 6.9, zz, 0.01, 0.22, 0.06);
        }
        if (i % 4 === 0 && i < TIRE_N - 1 || i === TIRE_N - 2) {  // подвески швеллеров к хребту
          zz = z + TIRE_DZ / 2;
          box(sm, GR, tx0, 7.53, zz, 0.72, 0.02, 0.16);
          for (f3 = -1; f3 <= 1; f3 += 2) {
            box(sm, GR, tx0 + f3 * 0.342, 7.36, zz, 0.012, 0.36, 0.14);
            for (k = 0; k < 4; k++) boltX(sm, tx0 + f3 * 0.352, 7.2 + (k & 1) * 0.07, zz - 0.04 + (k >> 1) * 0.08, 0.012, MACH);
            boltY(sm, tx0 + f3 * 0.26, 7.516, zz, 0.014, MACH);
          }
          // датчик положения
          box(sp, OR, tx0 - s * 0.36, 7.02, zz + 0.2, 0.05, 0.05, 0.1); cylY(sp, CAB, tx0 - s * 0.36, 7.14, zz + 0.2, 0.006, 0.2, CY8);
        }
      }
      // мотор-редуктор конвейера
      z = TIRE_Z0 + 19.5 * TIRE_DZ;
      box(sm, GR2, s * (TX + 0.52), TIRE_Y + 0.22, z, 0.2, 0.22, 0.24);
      cylZ(sp, OR2, s * (TX + 0.52), TIRE_Y + 0.22, z + 0.33, 0.1, 0.42); cylZ(sp, GR3, s * (TX + 0.52), TIRE_Y + 0.22, z + 0.57, 0.105, 0.07);
      box(sm, GR, s * (TX + 0.42), TIRE_Y + 0.36, z, 0.3, 0.03, 0.2); box(sm, GR, s * (TX + 0.3), TIRE_Y + 0.39, z, 0.04, 0.3, 0.12);

      // прижимная роликовая батарея на выходе
      for (i = 0; i < 3; i++) {
        var zm = (SH_Z[i * 2] + SH_Z[i * 2 + 1]) / 2;
        for (f3 = -1; f3 <= 1; f3 += 2) {
          box(sm, GR2, tx0 + f3 * 0.075, SH_Y + 0.02, zm, 0.012, 0.11, 0.8);
          for (k = 0; k < 2; k++) { cylX(sm, MACH, tx0 + f3 * 0.088, SH_Y, SH_Z[i * 2 + k], 0.03, 0.014, HX); }
          box(sm, GR, tx0 + f3 * 0.075, SH_Y + 0.17, zm, 0.012, 0.24, 0.14);
        }
        cylX(sm, MACH, tx0, SH_Y + 0.22, zm, 0.028, 0.22, CY12);
        box(sm, GR, tx0, SH_Y + 0.3, zm, 0.1, 0.08, 0.14);
      }
      box(sm, GR, tx0, 7.26, 13.4, 0.14, 0.16, 3.2);
      box(sp, OR2, tx0, 7.26, 14.93, 0.146, 0.166, 0.14); box(sp, GR3, tx0, 7.26, 14.79, 0.146, 0.166, 0.14);
      box(sm, GR, tx0, 7.44, 12.3, 0.1, 0.2, 0.12); box(sm, GR, tx0, 7.44, 14.4, 0.1, 0.2, 0.12);
      box(sm, GR2, tx0, 7.535, 12.3, 0.3, 0.012, 0.2); box(sm, GR2, tx0, 7.535, 14.4, 0.3, 0.012, 0.2);

      // кабельный лоток
      var xt = s * 5.15;
      box(sm, GALV, xt, 7.6, 1.5, 0.3, 0.006, 26.2);
      box(sm, GALV, xt - 0.15, 7.63, 1.5, 0.006, 0.06, 26.2); box(sm, GALV, xt + 0.15, 7.63, 1.5, 0.006, 0.06, 26.2);
      cylZ(sp, CAB, xt - 0.08, 7.621, 1.5, 0.018, 26.1, CY8); cylZ(sp, CAB, xt - 0.03, 7.617, 1.5, 0.014, 26.1, CY8);
      cylZ(sp, OR, xt + 0.03, 7.615, 1.5, 0.012, 26.1, CY8); cylZ(sp, 0x4a4f55, xt + 0.085, 7.619, 1.5, 0.016, 26.1, CY8);
      for (z = -10.8; z < 14.5; z += 2.6) { box(sm, GR, s * 4.99, 7.582, z, 0.64, 0.03, 0.04); box(sm, GR, s * 4.7, 7.6, z, 0.04, 0.1, 0.04); }
      // пневмомагистраль и ресиверы
      var xp = s * 5.62;
      cylZ(sm, GALV, xp, 7.72, 0.9, 0.02, 25.4, CY12);
      for (z = -10.3; z < 13.7; z += 2.6) { box(sm, GR, xp, 7.77, z, 0.07, 0.1, 0.03); }
      for (i = 0; i < FR.length; i++) box(sm, GR, xp, 7.78, FR[i], 0.07, 0.08, 0.05);
      var RZ = [-4.6, 5.8];
      for (i = 0; i < 2; i++) {
        var rz = RZ[i], rx = s * 6.47, ry = 7.45;
        cylZ(sp, 0x98a1a6, rx, ry, rz, 0.23, 1.4);
        sp.add(SPH, 0x98a1a6, rx, ry, rz + 0.7, 0, 0, 0, 0.23, 0.23, 0.11); sp.add(SPH, 0x98a1a6, rx, ry, rz - 0.7, 0, 0, 0, 0.23, 0.23, 0.11);
        cylZ(sp, OR2, rx, ry, rz + 0.2, 0.2325, 0.2); cylZ(sp, GR3, rx, ry, rz + 0.33, 0.2325, 0.05);
        for (k = -1; k <= 1; k += 2) {
          cylZ(sm, GR, rx, ry, rz + k * 0.48, 0.238, 0.05);
          cylY(sm, STEEL, rx, 7.76, rz + k * 0.48, 0.009, 0.17, CY8);
          box(sm, GR, s * 6.72, 7.87, rz + k * 0.48, 0.76, 0.06, 0.06);
        }
        cylX(sm, GALV, s * 6.045, 7.72, rz - 0.2, 0.014, 0.85, CY8); cylY(sm, GALV, rx, 7.7, rz - 0.2, 0.014, 0.06, CY8);
        box(sm, MACH, s * 6.0, 7.72, rz - 0.2, 0.07, 0.05, 0.05); box(sp, RED, s * 6.0, 7.755, rz - 0.2, 0.1, 0.012, 0.02);
        cylY(sm, MACH, rx, 7.2, rz + 0.55, 0.014, 0.05, CY8); box(sp, RED, rx, 7.17, rz + 0.55, 0.02, 0.012, 0.07);
        cylZ(sm, GR3, rx, ry + 0.05, rz + 0.815, 0.045, 0.02, CY12); cylZ(sp, WHITE, rx, ry + 0.05, rz + 0.827, 0.037, 0.004, CY12);
        box(sp, WHITE, rx + s * 0.231, ry + 0.02, rz - 0.25, 0.004, 0.09, 0.14);
      }
    }

    /* ================= ВОЗВРАТНЫЙ ШКИВ Ø9.0 ================= */
    var wm = new Batch(), wp = new Batch();
    var rim = flat(lathe([4.10, -0.16, 4.36, -0.16, 4.42, -0.11, 4.58, -0.075, 4.58, -0.05, 4.48, -0.03, 4.474, 0, 4.48, 0.03,
      4.58, 0.05, 4.58, 0.075, 4.42, 0.11, 4.36, 0.16, 4.10, 0.16, 4.10, -0.16], 144));
    wm.add(rim, GR, 0, 0, 0);
    wp.add(new THREE.CylinderGeometry(4.481, 4.481, 0.056, 144, 1, true), RUB, 0, 0, 0);
    var NST = 36, stripe = new THREE.RingGeometry(4.115, 4.35, 6, 1, 0, PI * 2 / NST);
    var stB = stripe.clone().rotateX(PI / 2), stT = stripe.clone().rotateX(-PI / 2);
    for (k = 0; k < NST; k++) {
      var sc = (k % 3 === 0) ? OR2 : (k % 3 === 1 ? OR : GR3);
      if (k % 9 === 4) sc = RED;
      wp.add(stB, sc, 0, -0.1635, 0, 0, k * PI * 2 / NST, 0); wp.add(stT, sc, 0, 0.1635, 0, 0, k * PI * 2 / NST, 0);
    }
    var NSP = 12;
    for (k = 0; k < NSP; k++) {
      a = k / NSP * PI * 2; var ca = Math.cos(a), sa = Math.sin(a), rc = 2.355, L = 3.5;
      wm.add(B, GR, ca * rc, 0, sa * rc, 0, -a, 0, L, 0.2, 0.016);
      wm.add(B, GR, ca * rc, 0.108, sa * rc, 0, -a, 0, L, 0.016, 0.15); wm.add(B, GR, ca * rc, -0.108, sa * rc, 0, -a, 0, L, 0.016, 0.15);
      wm.add(B, GR2, ca * 4.085, 0, sa * 4.085, 0, -a, 0, 0.03, 0.3, 0.26); wm.add(B, GR2, ca * 0.62, 0, sa * 0.62, 0, -a, 0, 0.03, 0.3, 0.24);
      for (var q3 = 0; q3 < 4; q3++) {
        var tq = ((q3 & 1) ? 0.1 : -0.1), yq = ((q3 & 2) ? 0.115 : -0.115);
        wm.add(HX, MACH, ca * 4.062 - sa * tq, yq, sa * 4.062 + ca * tq, 0, -a, PI / 2, 0.02, 0.022, 0.02);
        wm.add(HX, MACH, ca * 0.645 - sa * tq, yq, sa * 0.645 + ca * tq, 0, -a, PI / 2, 0.02, 0.022, 0.02);
      }
      // рёбра и цветовые полосы спиц
      wm.add(B, GR, ca * 3.9, 0, sa * 3.9, 0, -a, 0, 0.012, 0.2, 0.15); wm.add(B, GR, ca * 1.5, 0, sa * 1.5, 0, -a, 0, 0.012, 0.2, 0.15);
      wm.add(B, GR, ca * 2.7, 0, sa * 2.7, 0, -a, 0, 0.012, 0.2, 0.15);
      if (k % 2 === 0) { wp.add(B, OR2, ca * 3.3, -0.1175, sa * 3.3, 0, -a, 0, 0.7, 0.004, 0.152); wp.add(B, GR3, ca * 2.86, -0.1175, sa * 2.86, 0, -a, 0, 0.18, 0.004, 0.152); }
      else wp.add(B, OR, ca * 1.25, -0.1175, sa * 1.25, 0, -a, 0, 0.4, 0.004, 0.152);
      if (k === 0) wp.add(B, RED, ca * 3.82, -0.1175, sa * 3.82, 0, -a, 0, 0.18, 0.005, 0.152);
      // стойки тормозного кольца
      cylY(wm, STEEL, ca * 2.92, 0.208, sa * 2.92, 0.035, 0.184, CY12);
      wm.add(HX, MACH, ca * 2.92, 0.337, sa * 2.92, 0, 0, 0, 0.022, 0.016, 0.022);
      // межспицевые связи
      var a2 = (k + 1) / NSP * PI * 2;
      strut(wm, GR, ca * 2.25, 0, sa * 2.25, Math.cos(a2) * 2.25, 0, Math.sin(a2) * 2.25, 0.05, 0.05);
    }
    // ступица
    cylY(wm, GR2, 0, 0, 0, 0.6, 0.44, new THREE.CylinderGeometry(1, 1, 1, 48));
    cylY(wm, GR, 0, 0.2, 0, 0.8, 0.035, new THREE.CylinderGeometry(1, 1, 1, 48)); cylY(wm, GR, 0, -0.2, 0, 0.8, 0.035, new THREE.CylinderGeometry(1, 1, 1, 48));
    cylY(wp, OR2, 0, 0.06, 0, 0.604, 0.08, new THREE.CylinderGeometry(1, 1, 1, 48)); cylY(wp, GR3, 0, -0.01, 0, 0.604, 0.03, new THREE.CylinderGeometry(1, 1, 1, 48));
    cylY(wp, OR, 0, -0.08, 0, 0.604, 0.06, new THREE.CylinderGeometry(1, 1, 1, 48));
    for (k = 0; k < 18; k++) { a = (k + 0.5) / 18 * PI * 2; boltY(wm, Math.cos(a) * 0.71, 0.23, Math.sin(a) * 0.71, 0.026, MACH); boltY(wm, Math.cos(a) * 0.71, -0.23, Math.sin(a) * 0.71, 0.026, MACH); }
    cylY(wm, MACH, 0, -0.265, 0, 0.36, 0.1); cylY(wm, GR, 0, -0.33, 0, 0.14, 0.05, CY12);
    for (k = 0; k < 10; k++) { a = k / 10 * PI * 2; boltY(wm, Math.cos(a) * 0.28, -0.325, Math.sin(a) * 0.28, 0.02, GR3); }
    wp.add(B, RED, 0.2, -0.3165, 0, 0, 0, 0, 0.1, 0.004, 0.03);
    cylY(wm, MACH, 0, 0.235, 0, 0.3, 0.04);
    // импульсный зубчатый венец под ступицей
    for (k = 0; k < 44; k++) { a = k / 44 * PI * 2; wm.add(B, STEEL, Math.cos(a) * 0.83, -0.24, Math.sin(a) * 0.83, 0, -a, 0, 0.06, 0.05, 0.05); }
    // зубчатый венец вспомогательного привода
    var NT = 158;
    wm.add(ringLathe(3.6, 3.745, 0.116, 0.236, 144), 0x4d5258, 0, 0, 0);
    for (k = 0; k < NT; k++) { a = k / NT * PI * 2; wm.add(B, 0x5b6066, Math.cos(a) * 3.772, 0.176, Math.sin(a) * 3.772, 0, -a, 0, 0.066, 0.12, 0.072); }
    for (k = 0; k < 24; k++) { a = (k + 0.5) / 24 * PI * 2; boltY(wm, Math.cos(a) * 3.67, 0.245, Math.sin(a) * 3.67, 0.018, MACH); }
    // тормозное кольцо
    wm.add(ringLathe(2.85, 3.35, 0.30, 0.33, 144), MACH, 0, 0, 0);
    // балансировочные грузы
    for (k = 0; k < 3; k++) { a = 0.9 + k * 0.07; wm.add(B, STEEL, Math.cos(a) * 4.06, 0, Math.sin(a) * 4.06, 0, -a, 0, 0.07, 0.18, 0.2); }

    var wheel = new THREE.Group(); wheel.name = 'bullwheel'; wheel.position.set(WX, YR, WZ);
    wheel.add(wm.mesh(matMetal, 'bullwheel-metal'), wp.mesh(matPaint, 'bullwheel-paint'));
    root.add(wheel);

    // шестерня
    var pb = new Batch(), NPT = 9;
    cylY(pb, 0x5b6066, 0, 0, 0, 0.185, 0.13);
    for (k = 0; k < NPT; k++) { a = k / NPT * PI * 2; pb.add(B, 0x6a7076, Math.cos(a) * 0.212, 0, Math.sin(a) * 0.212, 0, -a, 0, 0.07, 0.13, 0.062); }
    cylY(pb, MACH, 0, -0.075, 0, 0.07, 0.02, CY12); pb.add(B, OR, 0.11, 0.067, 0, 0, 0, 0, 0.1, 0.004, 0.03);
    var pinion = pb.mesh(matMetal, 'pinion'); pinion.position.set(PINX, YR + 0.176, PINZ); root.add(pinion);

    /* ================= ВРАЩАЮЩИЕСЯ РОЛИКИ (инстансы) ================= */
    var tireG = lathe([0.14, -0.085, 0.19, -0.1, 0.235, -0.096, 0.255, -0.072, 0.26, -0.03, 0.26, 0.03, 0.255, 0.072, 0.235, 0.096, 0.19, 0.1, 0.14, 0.085], 22);
    tireG.rotateZ(PI / 2);
    var hb = new Batch();
    cylX(hb, LGREY, 0, 0, 0, 0.143, 0.168); cylX(hb, GALV, 0, 0, 0, 0.05, 0.2, CY12); cylX(hb, MACH, 0, 0, 0, 0.022, 0.84, CY8);
    cylX(hb, GR3, 0.385, 0, 0, 0.085, 0.03, CY12); cylX(hb, GR3, 0.385, 0, 0, 0.1, 0.006, CY12);
    for (k = 0; k < 5; k++) { a = k / 5 * PI * 2; boltX(hb, 0.087, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.013, GR2); boltX(hb, -0.087, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.013, GR2); }
    box(hb, OR, 0.0855, 0.115, 0, 0.004, 0.045, 0.05); box(hb, OR, -0.0855, 0.115, 0, 0.004, 0.045, 0.05);
    box(hb, OR, 0.401, 0.05, 0, 0.004, 0.05, 0.03);
    var NTI = TIRE_N * 2;
    var tires = new THREE.InstancedMesh(tireG, matRubber, NTI), hubs = new THREE.InstancedMesh(hb.geometry(), matPaint, NTI);
    hubs.instanceMatrix = tires.instanceMatrix;

    var shR = ringLathe(0.185, SH_R, -0.026, 0.026, 28); shR.rotateZ(PI / 2);
    var hs = new Batch();
    cylX(hs, GR2, 0.031, 0, 0, 0.268, 0.01); cylX(hs, GR2, -0.031, 0, 0, 0.268, 0.01); cylX(hs, GR2, 0, 0, 0, 0.188, 0.05);
    cylX(hs, MACH, 0, 0, 0, 0.05, 0.12, CY12); cylX(hs, MACH, 0, 0, 0, 0.02, 0.2, CY8);
    for (k = 0; k < 6; k++) {
      a = k / 6 * PI * 2;
      hs.add(B, k === 0 ? OR : GR, 0.039, Math.cos(a) * 0.15, Math.sin(a) * 0.15, a, 0, 0, 0.008, 0.19, 0.03);
      hs.add(B, k === 0 ? OR : GR, -0.039, Math.cos(a) * 0.15, Math.sin(a) * 0.15, a, 0, 0, 0.008, 0.19, 0.03);
    }
    var NSH = SH_Z.length * 2;
    var shRub = new THREE.InstancedMesh(shR, matRubber, NSH), shHub = new THREE.InstancedMesh(hs.geometry(), matPaint, NSH);
    shHub.instanceMatrix = shRub.instanceMatrix;

    var tBase = [], tPh = [], sBase = [], sPh = [], n = 0, n2 = 0, mb;
    for (s = 1; s >= -1; s -= 2) {
      for (i = 0; i < TIRE_N; i++) {
        mb = new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI); mb.setPosition(s * TX, TIRE_Y, TIRE_Z0 + i * TIRE_DZ);
        tBase.push(mb); tPh.push((i * 2.399) % (PI * 2)); n++;
      }
      for (i = 0; i < SH_Z.length; i++) {
        mb = new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI); mb.setPosition(s * TX, SH_Y, SH_Z[i]);
        sBase.push(mb); sPh.push((i * 1.731) % (PI * 2)); n2++;
      }
    }
    [tires, hubs, shRub, shHub].forEach(function (im, j) {
      im.name = ['conveyor-tires', 'conveyor-hubs', 'sheave-liners', 'sheave-hubs'][j];
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; root.add(im);
    });

    root.add(sm.mesh(matMetal, 'drive-structure'), sp.mesh(matPaint, 'drive-paint'));
    var lampMesh = new THREE.Mesh(lamp.geometry(), matLamp); lampMesh.name = 'service-lamps'; root.add(lampMesh);

    /* ================= UPDATE ================= */
    var _rx = new THREE.Matrix4(), _o = new THREE.Matrix4(), lastD = null, lastN = null;
    function setRollers(d) {
      var at = -d * 0.35 / TIRE_R, as = -d / SH_R, j;   // шины идут на станционной скорости, ролики — на скорости каната
      for (j = 0; j < NTI; j++) { _rx.makeRotationX(at + tPh[j]); _o.multiplyMatrices(tBase[j], _rx); tires.setMatrixAt(j, _o); }
      for (j = 0; j < NSH; j++) { _rx.makeRotationX(as + sPh[j]); _o.multiplyMatrices(sBase[j], _rx); shRub.setMatrixAt(j, _o); }
      tires.instanceMatrix.needsUpdate = true; shRub.instanceMatrix.needsUpdate = true;
    }
    function update(distance, night) {
      var d = +distance || 0, nt = Math.min(1, Math.max(0, +night || 0));
      if (d !== lastD) {
        lastD = d;
        wheel.rotation.y = -d / WR;                        // ветвь x=+4.5 уходит в +Z
        pinion.rotation.y = d / WR * (NT / NPT) + 0.17;
        setRollers(d);
      }
      if (nt !== lastN) {
        lastN = nt;
        matLamp.color.setScalar(0.62 + 1.25 * nt);
        var e = 0.24 * nt;
        matMetal.emissiveIntensity = e; matPaint.emissiveIntensity = e * 0.9; matRubber.emissiveIntensity = e * 0.5;
      }
    }
    update(0, 0);
    return { root: root, update: update };
  };
})();
