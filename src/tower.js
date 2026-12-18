(function () {
  'use strict';

  var THREE = window.THREE;
  if (!THREE) return;

  var _mat4 = new THREE.Matrix4();
  var _vec3 = new THREE.Vector3();
  var _vec3b = new THREE.Vector3();
  var _quat = new THREE.Quaternion();
  var _scale = new THREE.Vector3();
  var _up = new THREE.Vector3(0, 1, 0);
  var _xAxis = new THREE.Vector3();
  var _yAxis = new THREE.Vector3();
  var _zAxis = new THREE.Vector3();
  var _rotMat = new THREE.Matrix4();

  function hash2(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function makeGalvTexture() {
    var size = 512;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#c2c9d0';
    ctx.fillRect(0, 0, size, size);

    var cell = 24;
    var cols = Math.ceil(size / cell);
    for (var gy = 0; gy < cols; gy++) {
      for (var gx = 0; gx < cols; gx++) {
        var jx = (hash2(gx, gy) - 0.5) * cell * 0.7;
        var jy = (hash2(gx + 19, gy + 7) - 0.5) * cell * 0.7;
        var cx = gx * cell + cell * 0.5 + jx;
        var cy = gy * cell + cell * 0.5 + jy;
        var r = cell * (0.55 + hash2(gx + 3, gy + 11) * 0.55);
        var v = Math.floor(172 + hash2(gx + 31, gy + 5) * 42);
        var sides = 5 + Math.floor(hash2(gx + 13, gy + 29) * 3);
        var ang0 = hash2(gx + 7, gy + 41) * Math.PI * 2;
        ctx.beginPath();
        for (var k = 0; k < sides; k++) {
          var a = ang0 + (k / sides) * Math.PI * 2;
          var rr = r * (0.75 + hash2(gx * 7 + k, gy * 11 + k) * 0.45);
          var px = cx + Math.cos(a) * rr;
          var py = cy + Math.sin(a) * rr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 7) + ',0.30)';
        ctx.fill();
      }
    }

    for (var i = 0; i < 2400; i++) {
      var x = hash2(i, 1.3) * size;
      var y = hash2(i, 7.9) * size;
      var s = 1 + hash2(i, 3.7) * 2;
      var cval = hash2(i, 5.1) > 0.5 ? 228 : 155;
      ctx.fillStyle = 'rgba(' + cval + ',' + cval + ',' + (cval + 4) + ',0.11)';
      ctx.fillRect(x, y, s, s);
    }

    ctx.strokeStyle = 'rgba(70,76,84,0.08)';
    ctx.lineWidth = 1;
    for (var sy = 0; sy < size; sy += 64) {
      ctx.beginPath();
      ctx.moveTo(0, sy + 0.5);
      ctx.lineTo(size, sy + 0.5);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeConcreteTexture() {
    var size = 512;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#d3d5d0';
    ctx.fillRect(0, 0, size, size);

    for (var i = 0; i < 9000; i++) {
      var x = hash2(i, 2.1) * size;
      var y = hash2(i, 9.4) * size;
      var r = 0.7 + hash2(i, 4.8) * 1.9;
      var shade = Math.floor(175 + hash2(i, 6.2) * 58);
      ctx.fillStyle = 'rgba(' + shade + ',' + shade + ',' + (shade - 3) + ',0.38)';
      ctx.fillRect(x, y, r, r);
    }

    ctx.strokeStyle = 'rgba(130,132,126,0.18)';
    ctx.lineWidth = 2;
    for (var yLine = 64; yLine < size; yLine += 128) {
      ctx.beginPath();
      ctx.moveTo(0, yLine);
      ctx.lineTo(size, yLine);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(115,118,112,0.20)';
    for (var py = 32; py < size; py += 128) {
      for (var px = 40; px < size; px += 128) {
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeGratingTexture() {
    var size = 256;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    var stepX = 12;
    var stepY = 24;
    for (var x = 0; x < size; x += stepX) {
      ctx.fillStyle = '#7b838c';
      ctx.fillRect(x, 0, 4, size);
      ctx.fillStyle = '#c8cfd6';
      ctx.fillRect(x + 1, 0, 2, size);
    }
    for (var y = 0; y < size; y += stepY) {
      ctx.fillStyle = '#687079';
      ctx.fillRect(0, y, size, 3.5);
      ctx.fillStyle = '#bac2c9';
      ctx.fillRect(0, y + 1, size, 1.5);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeSignTexture(number) {
    var w = 512;
    var h = 512;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');

    // Top half (y: 0..256): Main Tower Plate "B / 02"
    ctx.fillStyle = '#e7b11a';
    ctx.fillRect(0, 0, w, 256);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(10, 10, w - 20, 236);
    ctx.fillStyle = '#eef1f3';
    ctx.fillRect(20, 20, w - 40, 216);
    ctx.fillStyle = '#dc3526';
    ctx.fillRect(20, 20, 30, 216);
    ctx.fillStyle = '#e7b11a';
    ctx.fillRect(w - 50, 20, 30, 216);

    ctx.fillStyle = '#1b1f23';
    ctx.font = '900 124px "DejaVu Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('B / '+String(number).padStart(2,'0'), w * 0.5, 134);

    ctx.fillStyle = '#2a3036';
    var corners = [[34, 34], [w - 34, 34], [34, 222], [w - 34, 222]];
    for (var i = 0; i < corners.length; i++) {
      ctx.beginPath();
      ctx.arc(corners[i][0], corners[i][1], 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom-left (0..256, 256..512): Safety Warning Placard
    ctx.fillStyle = '#24292e';
    ctx.fillRect(0, 256, 256, 256);
    ctx.fillStyle = '#e7b11a';
    ctx.fillRect(12, 268, 232, 232);
    ctx.fillStyle = '#1d2126';
    ctx.beginPath();
    ctx.moveTo(128, 290);
    ctx.lineTo(192, 404);
    ctx.lineTo(64, 404);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e7b11a';
    ctx.beginPath();
    ctx.moveTo(128, 308);
    ctx.lineTo(176, 394);
    ctx.lineTo(80, 394);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d2126';
    ctx.fillRect(123, 332, 10, 36);
    ctx.fillRect(123, 374, 10, 10);
    ctx.font = 'bold 28px "DejaVu Sans", Arial, sans-serif';
    ctx.fillText('KANAT', 128, 440);
    ctx.fillStyle = '#dc3526';
    ctx.fillRect(28, 464, 200, 18);

    // Bottom-right (256..512, 256..512): Technical Inspection Tag
    ctx.fillStyle = '#24292e';
    ctx.fillRect(256, 256, 256, 256);
    ctx.fillStyle = '#dfe4e8';
    ctx.fillRect(272, 272, 224, 224);
    ctx.fillStyle = '#dc3526';
    ctx.fillRect(272, 272, 224, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "DejaVu Sans", Arial, sans-serif';
    ctx.fillText('400V / DANGER', 384, 297);
    ctx.fillStyle = '#1b1f23';
    ctx.font = 'bold 46px "DejaVu Sans", Arial, sans-serif';
    ctx.fillText('B / '+String(number).padStart(2,'0'), 384, 382);
    ctx.font = 'bold 24px "DejaVu Sans", Arial, sans-serif';
    ctx.fillText('KANAT  01', 384, 448);

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeGlowTexture() {
    var size = 128;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size * 0.48);
    g.addColorStop(0.0, 'rgba(255, 220, 195, 1.0)');
    g.addColorStop(0.14, 'rgba(255, 65, 42, 0.90)');
    g.addColorStop(0.38, 'rgba(220, 35, 22, 0.34)');
    g.addColorStop(0.70, 'rgba(200, 22, 12, 0.08)');
    g.addColorStop(1.0, 'rgba(200, 20, 10, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function setPlaneAtlasUV(planeGeo, u0, v0, u1, v1) {
    var uv = planeGeo.attributes.uv;
    for (var i = 0; i < uv.count; i++) {
      var u = uv.getX(i);
      var v = uv.getY(i);
      uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
    }
  }

  function mergeGeometries(list) {
    if (!list || list.length === 0) return null;
    var totalVerts = 0;
    var totalIndices = 0;
    var prepared = [];

    for (var i = 0; i < list.length; i++) {
      var g = list[i];
      if (!g || !g.attributes || !g.attributes.position) continue;
      var pos = g.attributes.position;
      var nrm = g.attributes.normal;
      var uv = g.attributes.uv;
      var idx = g.index;
      var vCount = pos.count;
      var iCount = idx ? idx.count : vCount;
      prepared.push({ g: g, pos: pos, nrm: nrm, uv: uv, idx: idx, vCount: vCount, iCount: iCount });
      totalVerts += vCount;
      totalIndices += iCount;
    }
    if (prepared.length === 0) return null;

    var positions = new Float32Array(totalVerts * 3);
    var normals = new Float32Array(totalVerts * 3);
    var uvs = new Float32Array(totalVerts * 2);
    var IndexArray = totalVerts > 65535 ? Uint32Array : Uint16Array;
    var indices = new IndexArray(totalIndices);

    var vOff = 0;
    var iOff = 0;
    for (var p = 0; p < prepared.length; p++) {
      var item = prepared[p];
      positions.set(item.pos.array, vOff * 3);
      if (item.nrm) {
        normals.set(item.nrm.array, vOff * 3);
      }
      if (item.uv) {
        uvs.set(item.uv.array, vOff * 2);
      }
      if (item.idx) {
        var arr = item.idx.array;
        for (var k = 0; k < item.iCount; k++) {
          indices[iOff + k] = arr[k] + vOff;
        }
      } else {
        for (var k2 = 0; k2 < item.iCount; k2++) {
          indices[iOff + k2] = k2 + vOff;
        }
      }
      vOff += item.vCount;
      iOff += item.iCount;
      item.g.dispose();
    }

    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    out.setIndex(new THREE.BufferAttribute(indices, 1));
    out.computeBoundingBox();
    out.computeBoundingSphere();
    return out;
  }

  function scaleBoxUVs(geo, sx, sy, sz, tileSize) {
    var uv = geo.attributes.uv;
    var nrm = geo.attributes.normal;
    if (!uv || !nrm) return;
    var arr = uv.array;
    var narr = nrm.array;
    var inv = 1 / (tileSize || 0.5);
    for (var i = 0; i < uv.count; i++) {
      var nx = Math.abs(narr[i * 3]);
      var ny = Math.abs(narr[i * 3 + 1]);
      var nz = Math.abs(narr[i * 3 + 2]);
      if (ny >= nx && ny >= nz) {
        arr[i * 2] *= sx * inv;
        arr[i * 2 + 1] *= sz * inv;
      } else if (nx >= nz) {
        arr[i * 2] *= sz * inv;
        arr[i * 2 + 1] *= sy * inv;
      } else {
        arr[i * 2] *= sx * inv;
        arr[i * 2 + 1] *= sy * inv;
      }
    }
  }

  function makeRoundedProfileLathe(pts, segs) {
    var v2 = [];
    for (var i = 0; i < pts.length; i++) {
      v2.push(new THREE.Vector2(pts[i][0], pts[i][1]));
    }
    return new THREE.LatheGeometry(v2, segs);
  }

  let surfaces;
  window.buildTower = function (h, number = 1) {
    var H = (typeof h === 'number' && !isNaN(h)) ? Math.max(14, h) : 28;
    var tH = Math.max(0, Math.min(1, (H - 18) / 30));

    var root = new THREE.Group();
    root.name = 'KanatTower';

    var texGalv = surfaces ? surfaces.texGalv : makeGalvTexture();
    var texConcrete = surfaces ? surfaces.texConcrete : makeConcreteTexture();
    var texGrating = surfaces ? surfaces.texGrating : makeGratingTexture();
    var texSign = makeSignTexture(number);
    var texGlow = surfaces ? surfaces.texGlow : makeGlowTexture();

    if (!surfaces) surfaces = {texGalv,texConcrete,texGrating,texGlow};

    var matGalv = new THREE.MeshStandardMaterial({
      color: 0xd0d6dc,
      map: texGalv,
      bumpMap: texGalv,
      bumpScale: 0.008,
      metalness: 0.44,
      roughness: 0.50
    });

    var matDark = new THREE.MeshStandardMaterial({
      color: 0x2a3036,
      map: texGalv,
      bumpMap: texGalv,
      bumpScale: 0.006,
      metalness: 0.55,
      roughness: 0.44
    });

    var matYellow = new THREE.MeshStandardMaterial({
      color: 0xe8b21a,
      metalness: 0.14,
      roughness: 0.38
    });

    var matConcrete = new THREE.MeshStandardMaterial({
      color: 0xd9dbd6,
      map: texConcrete,
      bumpMap: texConcrete,
      bumpScale: 0.015,
      metalness: 0.0,
      roughness: 0.88
    });

    var matGrating = new THREE.MeshStandardMaterial({
      color: 0xb2bac2,
      map: texGrating,
      alphaTest: 0.45,
      metalness: 0.46,
      roughness: 0.46,
      side: THREE.DoubleSide
    });

    var matRubber = new THREE.MeshStandardMaterial({
      color: 0x1c1f23,
      metalness: 0.05,
      roughness: 0.86
    });

    var matSign = new THREE.MeshStandardMaterial({
      map: texSign,
      metalness: 0.15,
      roughness: 0.42
    });

    var matBeaconRed = new THREE.MeshStandardMaterial({
      color: 0x8f150e,
      emissive: 0xff2216,
      emissiveIntensity: 0.15,
      metalness: 0.12,
      roughness: 0.22
    });

    var matBeaconGlow = new THREE.SpriteMaterial({
      color: 0xff3220,
      map: texGlow,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    var buckets = {
      galv: [],
      dark: [],
      yellow: [],
      concrete: [],
      grating: [],
      sign: [],
      beacon: []
    };

    function pushGeo(bucketName, geo, matrix) {
      if (matrix) geo.applyMatrix4(matrix);
      buckets[bucketName].push(geo);
    }

    function addBox(bucketName, sx, sy, sz, px, py, pz, rx, ry, rz, uvTile) {
      var g = new THREE.BoxGeometry(sx, sy, sz);
      if (uvTile) scaleBoxUVs(g, sx, sy, sz, uvTile);
      _quat.setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
      _vec3.set(px, py, pz);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      pushGeo(bucketName, g, _mat4);
    }

    function addCyl(bucketName, rt, rb, height, segs, px, py, pz, rx, ry, rz) {
      var g = new THREE.CylinderGeometry(rt, rb, height, segs || 16);
      _quat.setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
      _vec3.set(px, py, pz);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      pushGeo(bucketName, g, _mat4);
    }

    function addBeam(bucketName, x1, y1, z1, x2, y2, z2, w, d, refVec) {
      _vec3.set(x1, y1, z1);
      _vec3b.set(x2, y2, z2);
      _yAxis.subVectors(_vec3b, _vec3);
      var len = _yAxis.length();
      if (len < 1e-4) return;
      _yAxis.divideScalar(len);
      var ref = refVec || (Math.abs(_yAxis.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0));
      _xAxis.crossVectors(ref, _yAxis).normalize();
      _zAxis.crossVectors(_xAxis, _yAxis).normalize();
      _rotMat.makeBasis(_xAxis, _yAxis, _zAxis);
      _quat.setFromRotationMatrix(_rotMat);
      var midX = (x1 + x2) * 0.5;
      var midY = (y1 + y2) * 0.5;
      var midZ = (z1 + z2) * 0.5;
      _vec3.set(midX, midY, midZ);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      var g = new THREE.BoxGeometry(w, len, d);
      scaleBoxUVs(g, w, len, d, 0.8);
      pushGeo(bucketName, g, _mat4);
    }

    function addCylBeam(bucketName, x1, y1, z1, x2, y2, z2, r, segs) {
      _vec3.set(x1, y1, z1);
      _vec3b.set(x2, y2, z2);
      _yAxis.subVectors(_vec3b, _vec3);
      var len = _yAxis.length();
      if (len < 1e-4) return;
      _yAxis.divideScalar(len);
      _quat.setFromUnitVectors(_up, _yAxis);
      _vec3.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      var g = new THREE.CylinderGeometry(r, r, len, segs || 10);
      pushGeo(bucketName, g, _mat4);
    }

    var boltMatrices = [];
    var capYellowMatrices = [];
    var rungMatrices = [];
    var hoopMatrices = [];

    function pushBolt(px, py, pz, nx, ny, nz, s) {
      _yAxis.set(nx, ny, nz).normalize();
      _quat.setFromUnitVectors(_up, _yAxis);
      _vec3.set(px, py, pz);
      _scale.set(s || 1, s || 1, s || 1);
      var m = new THREE.Matrix4().compose(_vec3, _quat, _scale);
      boltMatrices.push(m);
    }

    function pushYellowCap(px, py, pz, sx, sy, sz) {
      _quat.setFromEuler(new THREE.Euler(0, 0, Math.PI * 0.5));
      _vec3.set(px, py, pz);
      _scale.set(sx || 1, sy || 1, sz || 1);
      capYellowMatrices.push(new THREE.Matrix4().compose(_vec3, _quat, _scale));
    }

    var plinthH = 1.65 + 0.80 * tH;
    var rMastBase = 0.82 + 0.42 * tH;
    var rMastTop = 0.54 + 0.16 * tH;
    var yHeadBase = H - 3.95;
    var yPlatform = H - 2.75;
    var yCrossBot = H - 1.28;
    var yCrossTop = H - 0.84;

    function mastRadiusAt(y) {
      if (y <= plinthH) return rMastBase;
      if (y >= yHeadBase) return rMastTop;
      var f = (y - plinthH) / (yHeadBase - plinthH);
      return rMastBase + (rMastTop - rMastBase) * f;
    }

    // 1. Concrete Plinth (bottom strictly at y = 0)
    var footW = (rMastBase + 0.72) * 2.15;
    var pierBotW = (rMastBase + 0.52) * 2.02;
    var pierTopW = (rMastBase + 0.36) * 2.02;

    addBox('concrete', footW, 0.46, footW, 0, 0.23, 0, 0, 0, 0, 1.0);
    addBox('concrete', footW - 0.16, 0.10, footW - 0.16, 0, 0.51, 0, 0, 0, 0, 1.0);

    var pierBodyH = plinthH - 0.56 - 0.16;
    var rPierBot = pierBotW * 0.707;
    var rPierTop = pierTopW * 0.707;
    addCyl('concrete', rPierTop, rPierBot, pierBodyH, 8, 0, 0.56 + pierBodyH * 0.5, 0, 0, Math.PI / 8, 0);

    var rCapTop = (rMastBase + 0.30) * 1.414;
    addCyl('concrete', rCapTop * 0.96, rPierTop, 0.12, 8, 0, plinthH - 0.10, 0, 0, Math.PI / 8, 0);

    // Grout pad & steel base flange
    addCyl('dark', rMastBase + 0.24, rMastBase + 0.26, 0.05, 24, 0, plinthH - 0.015, 0);
    addCyl('galv', rMastBase + 0.23, rMastBase + 0.23, 0.07, 28, 0, plinthH + 0.045, 0);
    addCyl('dark', rMastBase + 0.18, rMastBase + 0.18, 0.04, 28, 0, plinthH + 0.095, 0);

    var nAnchor = 20;
    for (var ai = 0; ai < nAnchor; ai++) {
      var ang = (ai / nAnchor) * Math.PI * 2;
      var bx = Math.cos(ang) * (rMastBase + 0.155);
      var bz = Math.sin(ang) * (rMastBase + 0.155);
      pushBolt(bx, plinthH + 0.125, bz, 0, 1, 0, 1.70);
    }

    var nGusset = 12;
    for (var gi = 0; gi < nGusset; gi++) {
      var ga = (gi / nGusset) * Math.PI * 2 + Math.PI / nGusset;
      var gx0 = Math.cos(ga) * (rMastBase + 0.02);
      var gz0 = Math.sin(ga) * (rMastBase + 0.02);
      var gx1 = Math.cos(ga) * (rMastBase + 0.20);
      var gz1 = Math.sin(ga) * (rMastBase + 0.20);
      var gLen = 0.22;
      var gH = 0.42;
      _vec3.set((gx0 + gx1) * 0.5, plinthH + 0.08 + gH * 0.5, (gz0 + gz1) * 0.5);
      _quat.setFromEuler(new THREE.Euler(0, -ga, 0));
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      var shapeG = new THREE.Shape();
      shapeG.moveTo(-gLen * 0.5, -gH * 0.5);
      shapeG.lineTo(gLen * 0.5, -gH * 0.5);
      shapeG.lineTo(-gLen * 0.5, gH * 0.5);
      shapeG.closePath();
      var eg = new THREE.ExtrudeGeometry(shapeG, { depth: 0.022, bevelEnabled: false });
      eg.translate(0, 0, -0.011);
      pushGeo('dark', eg, _mat4);
    }

    // Plinth access starter steps & earthing strap on +Z/+X
    addBox('concrete', 0.96, 0.24, 0.56, 0, 0.12, footW * 0.5 + 0.22, 0, 0, 0, 0.8);
    addBox('concrete', 0.90, 0.24, 0.44, 0, 0.36, footW * 0.5 + 0.02, 0, 0, 0, 0.8);
    addBox('galv', 0.04, plinthH * 0.72, 0.015, rMastBase + 0.24, plinthH * 0.45, -0.35, 0, 0, 0);
    // Galvanized handrail beside plinth starter steps up to plinth top
    var stepTopZ = rMastBase + 0.28;
    addBox('galv', 0.032, 0.88, 0.032, 0.44, 0.68, footW * 0.5 + 0.34, 0, 0, 0);
    addBox('galv', 0.032, 0.92, 0.032, 0.44, plinthH + 0.44, stepTopZ, 0, 0, 0);
    addBeam('yellow', 0.44, 1.12, footW * 0.5 + 0.34, 0.44, plinthH + 0.90, stepTopZ, 0.034, 0.034);

    // 2. Conical Segmented Flanged Steel Leg
    var mastShaftH = yHeadBase - (plinthH + 0.08);
    var nSeg = Math.max(3, Math.round(mastShaftH / 5.1));
    var segH = mastShaftH / nSeg;

    for (var si = 0; si < nSeg; si++) {
      var sy0 = plinthH + 0.08 + si * segH;
      var sy1 = sy0 + segH;
      var r0 = mastRadiusAt(sy0);
      var r1 = mastRadiusAt(sy1);
      addCyl('galv', r1, r0, segH - 0.02, 28, 0, (sy0 + sy1) * 0.5, 0);

      if (si < nSeg) {
        var rF = r1 + 0.11;
        addCyl('dark', rF, rF, 0.036, 28, 0, sy1 - 0.022, 0);
        addCyl('dark', rF, rF, 0.036, 28, 0, sy1 + 0.022, 0);
        addCyl('galv', r1 + 0.04, r1 + 0.04, 0.014, 28, 0, sy1, 0);
        var nBolts = Math.max(18, Math.round(r1 * 28));
        for (var bi = 0; bi < nBolts; bi++) {
          var ba = (bi / nBolts) * Math.PI * 2;
          var br = r1 + 0.068;
          pushBolt(Math.cos(ba) * br, sy1 + 0.045, Math.sin(ba) * br, 0, 1, 0, 1.15);
        }
      }
    }

    // Upper mast head column passing up to crossarm underside
    var headMastH = yCrossBot - yHeadBase;
    addCyl('galv', rMastTop * 0.96, rMastTop, headMastH, 24, 0, yHeadBase + headMastH * 0.5, 0);
    addCyl('dark', rMastTop + 0.10, rMastTop + 0.10, 0.045, 24, 0, yCrossBot - 0.025, 0);

    // Inspection door hatch near bottom (+X side) with atlas tag
    var doorY = plinthH + 1.05;
    var doorR = mastRadiusAt(doorY);
    addBox('dark', 0.18, 1.34, 0.66, doorR - 0.03, doorY, 0, 0, 0, 0);
    addBox('galv', 0.06, 1.22, 0.54, doorR + 0.04, doorY, 0, 0, 0, 0);
    addBox('yellow', 0.04, 0.18, 0.04, doorR + 0.08, doorY, 0.18, 0, 0, 0);
    var doorTag = new THREE.PlaneGeometry(0.26, 0.26);
    setPlaneAtlasUV(doorTag, 0.5, 0.0, 1.0, 0.5);
    _quat.setFromEuler(new THREE.Euler(0, Math.PI * 0.5, 0));
    _vec3.set(doorR + 0.075, doorY + 0.26, 0);
    _scale.set(1, 1, 1);
    pushGeo('sign', doorTag, new THREE.Matrix4().compose(_vec3, _quat, _scale));
    addBox('dark', 0.04, 0.10, 0.04, doorR + 0.08, doorY + 0.42, -0.24, 0, 0, 0);
    addBox('dark', 0.04, 0.10, 0.04, doorR + 0.08, doorY - 0.42, -0.24, 0, 0, 0);

    // Vertical electrical conduit along -Z
    var condY0 = plinthH + 0.3;
    var condY1 = yPlatform;
    addCylBeam('dark', 0, condY0, -(mastRadiusAt(condY0) + 0.08), 0, condY1, -(mastRadiusAt(condY1) + 0.08), 0.032, 8);
    var nClamps = Math.max(4, Math.floor((condY1 - condY0) / 2.2));
    for (var ci = 0; ci <= nClamps; ci++) {
      var cy = condY0 + (ci / nClamps) * (condY1 - condY0);
      addBox('dark', 0.11, 0.04, 0.12, 0, cy, -(mastRadiusAt(cy) + 0.04), 0, 0, 0);
    }

    // 3. Climbing Ladder (+Z face, x = 0) with Safety Hoops & Rest Landings
    var ladY0 = plinthH - 0.25;
    var ladY1 = yPlatform + 1.05;
    var ladOff = 0.27;
    var ladHalfW = 0.23;

    // Access step brackets up the concrete plinth face
    for (var ps = 0; ps < 3; ps++) {
      var psy = 0.48 + ps * 0.36;
      if (psy < plinthH - 0.2) {
        var pzPlinth = pierBotW * 0.5 - (pierBotW - pierTopW) * 0.5 * (psy / plinthH) + 0.10;
        addBox('galv', 0.46, 0.03, 0.16, 0, psy, pzPlinth, 0, 0, 0);
      }
    }

    addBeam('galv', -ladHalfW, ladY0, mastRadiusAt(ladY0) + ladOff, -ladHalfW, ladY1, mastRadiusAt(ladY1) + ladOff, 0.025, 0.065);
    addBeam('galv', ladHalfW, ladY0, mastRadiusAt(ladY0) + ladOff, ladHalfW, ladY1, mastRadiusAt(ladY1) + ladOff, 0.025, 0.065);

    var rungGeo = new THREE.CylinderGeometry(0.015, 0.015, ladHalfW * 2, 8);
    rungGeo.rotateZ(Math.PI * 0.5);
    var rungStep = 0.28;
    for (var ry = ladY0 + 0.18; ry < yPlatform - 0.06; ry += rungStep) {
      var rz = mastRadiusAt(ry) + ladOff;
      _quat.identity();
      _vec3.set(0, ry, rz);
      _scale.set(1, 1, 1);
      rungMatrices.push(new THREE.Matrix4().compose(_vec3, _quat, _scale));
    }

    // Stand-off mounting brackets
    var brkStep = 1.9;
    for (var by = ladY0 + 0.5; by < yPlatform - 0.4; by += brkStep) {
      var rSurf = mastRadiusAt(by);
      addBeam('dark', -ladHalfW, by, rSurf - 0.03, -ladHalfW, by, rSurf + ladOff, 0.03, 0.05);
      addBeam('dark', ladHalfW, by, rSurf - 0.03, ladHalfW, by, rSurf + ladOff, 0.03, 0.05);
    }

    // Safety Cage Hoops (dugovye ograzhdeniya)
    var cageY0 = plinthH + 2.15;
    var cageY1 = yPlatform - 0.15;
    var hoopR = 0.39;
    var hoopOff = 0.42;
    var hoopArc = new THREE.TorusGeometry(hoopR, 0.016, 6, 18, Math.PI * 1.48);
    hoopArc.rotateX(Math.PI * 0.5);
    hoopArc.rotateY(-Math.PI * 0.24);

    var hoopYs = [];
    for (var hy = cageY0; hy <= cageY1; hy += 1.15) {
      hoopYs.push(hy);
      var hz = mastRadiusAt(hy) + ladOff + hoopOff;
      _quat.identity();
      _vec3.set(0, hy, hz);
      _scale.set(1, 1, 1);
      hoopMatrices.push(new THREE.Matrix4().compose(_vec3, _quat, _scale));
    }

    // Vertical cage straps connecting hoops
    if (hoopYs.length >= 2) {
      var strapAngles = [-0.62 * Math.PI, -0.31 * Math.PI, 0, 0.31 * Math.PI, 0.62 * Math.PI];
      for (var saIdx = 0; saIdx < strapAngles.length; saIdx++) {
        var sa = strapAngles[saIdx];
        var sx = Math.sin(sa) * hoopR;
        var szOff = Math.cos(sa) * hoopR;
        var yA = hoopYs[0];
        var yB = hoopYs[hoopYs.length - 1];
        var zA = mastRadiusAt(yA) + ladOff + hoopOff + szOff;
        var zB = mastRadiusAt(yB) + ladOff + hoopOff + szOff;
        addBeam('galv', sx, yA, zA, sx, yB, zB, 0.024, 0.012);
      }
    }

    // Yellow anti-climb gate plate at bottom of cage
    var antiY = cageY0 - 0.15;
    var antiZ = mastRadiusAt(antiY) + ladOff + 0.04;
    addBox('yellow', 0.46, 0.68, 0.025, 0, antiY - 0.28, antiZ, 0, 0, 0);

    // Intermediate rest landings on tall towers (offset clear of safety hoops)
    var climbSpan = yPlatform - plinthH;
    var nRest = climbSpan > 26 ? 2 : (climbSpan > 14.5 ? 1 : 0);
    for (var ri = 1; ri <= nRest; ri++) {
      var ryRest = plinthH + (climbSpan * ri) / (nRest + 1);
      var rzMast = mastRadiusAt(ryRest);
      var restSide = (ri % 2 === 1) ? 1 : -1;
      var rxC = restSide * 0.84;
      var rzC = rzMast + 0.45;
      addBox('grating', 0.84, 0.035, 0.72, rxC, ryRest, rzC, 0, 0, 0, 0.45);
      addBox('dark', 0.86, 0.06, 0.04, rxC, ryRest - 0.02, rzC + 0.36, 0, 0, 0);
      addBox('dark', 0.86, 0.06, 0.04, rxC, ryRest - 0.02, rzC - 0.36, 0, 0, 0);
      addBeam('dark', restSide * (rzMast * 0.55), ryRest - 0.65, rzMast * 0.72, rxC + restSide * 0.35, ryRest - 0.02, rzC + 0.32, 0.05, 0.05);
      addBeam('dark', restSide * (rzMast * 0.55), ryRest - 0.65, rzMast * 0.72, rxC - restSide * 0.35, ryRest - 0.02, rzC - 0.25, 0.05, 0.05);
      // Rest landing guardrail
      var rgPosts = [
        [rxC + restSide * 0.40, rzC + 0.34],
        [rxC + restSide * 0.40, rzC - 0.34],
        [rxC - restSide * 0.40, rzC + 0.34]
      ];
      for (var rp = 0; rp < rgPosts.length; rp++) {
        addBox('galv', 0.035, 1.05, 0.035, rgPosts[rp][0], ryRest + 0.525, rgPosts[rp][1], 0, 0, 0);
      }
      addBeam('yellow', rxC - restSide * 0.40, ryRest + 1.05, rzC + 0.34, rxC + restSide * 0.40, ryRest + 1.05, rzC + 0.34, 0.035, 0.035);
      addBeam('yellow', rxC + restSide * 0.40, ryRest + 1.05, rzC + 0.34, rxC + restSide * 0.40, ryRest + 1.05, rzC - 0.34, 0.035, 0.035);
      addBeam('galv', rxC - restSide * 0.40, ryRest + 0.55, rzC + 0.34, rxC + restSide * 0.40, ryRest + 0.55, rzC + 0.34, 0.026, 0.026);
      addBeam('galv', rxC + restSide * 0.40, ryRest + 0.55, rzC + 0.34, rxC + restSide * 0.40, ryRest + 0.55, rzC - 0.34, 0.026, 0.026);
    }

    // 4. Tower Head Triangular Trusses (strictly inside |x| <= 2.78)
    var platW = 5.48; // |x| <= 2.74
    var platHalfX = platW * 0.5;
    var platD = 2.70; // z in [-1.35, +1.35]
    var platHalfZ = platD * 0.5;
    var trussZ = 0.78;

    for (var sideSign = -1; sideSign <= 1; sideSign += 2) {
      var xIn = sideSign * (rMastTop * 0.86);
      var xMid = sideSign * 1.62;
      var xOut = sideSign * platHalfX;

      for (var tzSign = -1; tzSign <= 1; tzSign += 2) {
        var tz = tzSign * trussZ;
        // Lower knee-brace triangle
        addBeam('galv', xIn, yHeadBase, tz * 0.55, xOut, yPlatform - 0.06, tz, 0.095, 0.095);
        addBeam('galv', xIn, yHeadBase, tz * 0.55, xMid, yPlatform - 0.06, tz, 0.075, 0.075);
        addBeam('galv', xMid, yHeadBase + 0.65, tz * 0.78, xMid, yPlatform - 0.06, tz, 0.070, 0.070);

        // Upper triangular Warren truss supporting the crossarm
        addBeam('galv', xMid, yPlatform, tz, xOut, yCrossBot + 0.04, tz * 0.36, 0.095, 0.095);
        addBeam('galv', xOut, yPlatform, tz, xOut, yCrossBot + 0.04, tz * 0.36, 0.095, 0.095);
        addBeam('galv', xMid, yPlatform, tz, xMid, yCrossBot + 0.04, tz * 0.36, 0.085, 0.085);
        addBeam('galv', xIn, yPlatform, tz * 0.65, xMid, yCrossBot + 0.04, tz * 0.36, 0.080, 0.080);

        // Gusset plates at truss corners
        addBox('dark', 0.22, 0.22, 0.024, xOut - sideSign * 0.08, yPlatform - 0.04, tz, 0, 0, 0);
        addBox('dark', 0.24, 0.20, 0.024, xMid, yPlatform - 0.04, tz, 0, 0, 0);
      }

      // Cross-ties between front and back truss planes
      addBeam('dark', xOut, yPlatform - 0.06, -trussZ, xOut, yPlatform - 0.06, trussZ, 0.08, 0.08);
      addBeam('dark', xMid, yPlatform - 0.06, -trussZ, xMid, yPlatform - 0.06, trussZ, 0.07, 0.07);
      addBeam('galv', xOut, yCrossBot + 0.04, -trussZ * 0.36, xOut, yCrossBot + 0.04, trussZ * 0.36, 0.08, 0.08);
    }

    // 5. Maintenance Platform with Bar Grating & Guardrails (y = yPlatform)
    // Perimeter steel C-channel frame
    addBox('dark', platW, 0.16, 0.06, 0, yPlatform - 0.06, platHalfZ, 0, 0, 0, 0.8);
    addBox('dark', platW, 0.16, 0.06, 0, yPlatform - 0.06, -platHalfZ, 0, 0, 0, 0.8);
    addBox('dark', 0.06, 0.16, platD, -platHalfX, yPlatform - 0.06, 0, 0, 0, 0, 0.8);
    addBox('dark', 0.06, 0.16, platD, platHalfX, yPlatform - 0.06, 0, 0, 0, 0, 0.8);

    // Sub-floor joists
    var joistXs = [-2.05, -1.35, -0.75, 0.75, 1.35, 2.05];
    for (var jx = 0; jx < joistXs.length; jx++) {
      addBox('dark', 0.055, 0.12, platD - 0.08, joistXs[jx], yPlatform - 0.07, 0, 0, 0, 0);
    }
    addBox('dark', platW - 0.10, 0.12, 0.055, 0, yPlatform - 0.07, -0.78, 0, 0, 0);
    addBox('dark', platW - 0.10, 0.12, 0.055, 0, yPlatform - 0.07, 0.78, 0, 0, 0);

    // Grating deck panels (leaving center mast cutout & +Z ladder hatch cutout)
    var mastClear = rMastTop + 0.06;
    // Left & right full wings
    var wingW = platHalfX - mastClear;
    addBox('grating', wingW, 0.032, platD - 0.08, -(mastClear + wingW * 0.5), yPlatform, 0, 0, 0, 0, 0.48);
    addBox('grating', wingW, 0.032, platD - 0.08, (mastClear + wingW * 0.5), yPlatform, 0, 0, 0, 0, 0.48);
    // Center-back deck behind mast
    var backD = platHalfZ - mastClear;
    addBox('grating', mastClear * 2, 0.032, backD, 0, yPlatform, -(mastClear + backD * 0.5), 0, 0, 0, 0.48);
    // Center-front strip between mast and ladder hatch
    var hatchZ0 = 0.82;
    if (hatchZ0 > mastClear + 0.08) {
      var frontStripD = hatchZ0 - mastClear;
      addBox('grating', mastClear * 2, 0.032, frontStripD, 0, yPlatform, mastClear + frontStripD * 0.5, 0, 0, 0, 0.48);
    }
    // Flanking front strips around ladder hatch (|x| in [0.36, mastClear])
    if (mastClear > 0.38) {
      var sideStripW = mastClear - 0.36;
      var hatchD = platHalfZ - hatchZ0;
      addBox('grating', sideStripW, 0.032, hatchD, -(0.36 + sideStripW * 0.5), yPlatform, hatchZ0 + hatchD * 0.5, 0, 0, 0, 0.48);
      addBox('grating', sideStripW, 0.032, hatchD, (0.36 + sideStripW * 0.5), yPlatform, hatchZ0 + hatchD * 0.5, 0, 0, 0, 0.48);
    }

    // Yellow toe-boards around platform perimeter (leaving ladder gap at x in [-0.36, +0.36], z = +platHalfZ)
    addBox('yellow', platW, 0.14, 0.02, 0, yPlatform + 0.08, -platHalfZ + 0.01, 0, 0, 0);
    addBox('yellow', 0.02, 0.14, platD, -platHalfX + 0.01, yPlatform + 0.08, 0, 0, 0, 0);
    addBox('yellow', 0.02, 0.14, platD, platHalfX - 0.01, yPlatform + 0.08, 0, 0, 0, 0);
    var frontRailSpan = platHalfX - 0.36;
    addBox('yellow', frontRailSpan, 0.14, 0.02, -(0.36 + frontRailSpan * 0.5), yPlatform + 0.08, platHalfZ - 0.01, 0, 0, 0);
    addBox('yellow', frontRailSpan, 0.14, 0.02, (0.36 + frontRailSpan * 0.5), yPlatform + 0.08, platHalfZ - 0.01, 0, 0, 0);

    // Guardrail stanchion posts (1.10m tall)
    var railH = 1.10;
    var postCoords = [
      [-platHalfX, -platHalfZ], [-1.37, -platHalfZ], [0, -platHalfZ], [1.37, -platHalfZ], [platHalfX, -platHalfZ],
      [-platHalfX, 0], [platHalfX, 0],
      [-platHalfX, platHalfZ], [-1.55, platHalfZ], [-0.36, platHalfZ], [0.36, platHalfZ], [1.55, platHalfZ], [platHalfX, platHalfZ]
    ];
    for (var pc = 0; pc < postCoords.length; pc++) {
      addBox('galv', 0.042, railH, 0.042, postCoords[pc][0], yPlatform + railH * 0.5, postCoords[pc][1], 0, 0, 0);
    }

    // Guardrail top (yellow) and mid (galvanized) bars
    function addRailSpan(xA, zA, xB, zB) {
      addBeam('yellow', xA, yPlatform + railH, zA, xB, yPlatform + railH, zB, 0.040, 0.040);
      addBeam('galv', xA, yPlatform + railH * 0.52, zA, xB, yPlatform + railH * 0.52, zB, 0.028, 0.028);
    }
    addRailSpan(-platHalfX, -platHalfZ, platHalfX, -platHalfZ);
    addRailSpan(-platHalfX, -platHalfZ, -platHalfX, platHalfZ);
    addRailSpan(platHalfX, -platHalfZ, platHalfX, platHalfZ);
    addRailSpan(-platHalfX, platHalfZ, -0.36, platHalfZ);
    addRailSpan(0.36, platHalfZ, platHalfX, platHalfZ);

    // Self-closing safety gate at ladder entry
    addBox('yellow', 0.68, 0.036, 0.036, 0, yPlatform + railH, platHalfZ + 0.02, 0, 0, 0);
    addBox('yellow', 0.68, 0.03, 0.03, 0, yPlatform + railH * 0.52, platHalfZ + 0.02, 0, 0, 0);
    addBox('yellow', 0.036, 0.62, 0.036, -0.32, yPlatform + railH * 0.76, platHalfZ + 0.02, 0, 0, 0);
    addBox('yellow', 0.036, 0.62, 0.036, 0.32, yPlatform + railH * 0.76, platHalfZ + 0.02, 0, 0, 0);

    // Compact step-up service balcony on -Z inside |x| <= 2.6
    var stepTopY = yPlatform + 0.85;
    addBox('grating', 1.15, 0.03, 0.52, -1.55, stepTopY, -0.78, 0, 0, 0, 0.45);
    addBox('dark', 1.18, 0.05, 0.55, -1.55, stepTopY - 0.03, -0.78, 0, 0, 0);
    for (var st = 1; st <= 3; st++) {
      var stY = yPlatform + st * (0.85 / 4);
      var stX = -2.42 + st * 0.14;
      addBox('grating', 0.24, 0.028, 0.48, stX, stY, -0.78, 0, 0, 0, 0.4);
    }

    // Electrical telemetry / safety switch cabinet on platform (+X, -Z)
    addBox('dark', 0.52, 0.78, 0.32, 1.85, yPlatform + 0.48, -1.05, 0, 0, 0);
    addBox('galv', 0.48, 0.72, 0.03, 1.85, yPlatform + 0.48, -0.88, 0, 0, 0);
    addBox('yellow', 0.12, 0.12, 0.02, 1.85, yPlatform + 0.64, -0.86, 0, 0, 0);

    // 6. Massive Low-Profile Crossarm (traversa) |x| <= 4.26, y >= yCrossBot (H - 1.28 > H - 1.35)
    var crossHalfX = 4.26;
    var crossZ0 = 0.66;
    var crossZ1 = 0.52;
    var crossH0 = yCrossTop - yCrossBot; // 0.44m
    var crossH1 = 0.36;

    // Central head box (|x| <= 1.65)
    addBox('galv', 3.30, crossH0 - 0.04, crossZ0 - 0.06, 0, (yCrossTop + yCrossBot) * 0.5, 0, 0, 0, 0, 1.0);
    addBox('dark', 3.34, 0.035, crossZ0 + 0.04, 0, yCrossTop - 0.015, 0, 0, 0, 0, 1.0);
    addBox('dark', 3.34, 0.035, crossZ0 + 0.04, 0, yCrossBot + 0.015, 0, 0, 0, 0, 1.0);
    // Lower central saddle collar inside |x| <= 1.55 (safely inside |x| < 2.9!)
    addBox('dark', 2.40, 0.24, 0.56, 0, yCrossBot - 0.10, 0, 0, 0, 0, 1.0);

    // Bolted splice flange plates at |x| = 1.65
    for (var sSign = -1; sSign <= 1; sSign += 2) {
      addBox('dark', 0.06, crossH0 + 0.06, crossZ0 + 0.10, sSign * 1.67, (yCrossTop + yCrossBot) * 0.5, 0, 0, 0, 0);
      for (var bzOff = -0.22; bzOff <= 0.22; bzOff += 0.22) {
        pushBolt(sSign * 1.71, yCrossTop - 0.08, bzOff, sSign, 0, 0, 0.9);
        pushBolt(sSign * 1.71, yCrossBot + 0.08, bzOff, sSign, 0, 0, 0.9);
      }
    }

    // Tapered outer crossarm box wings (|x| from 1.70 to 4.26, min y = H - 1.26)
    var wingLen = crossHalfX - 1.70;
    for (var wSign = -1; wSign <= 1; wSign += 2) {
      var wingMidX = wSign * (1.70 + wingLen * 0.5);
      // Tapered wing core via extruded trapezoid in X-Y
      var shapeW = new THREE.Shape();
      shapeW.moveTo(1.70, yCrossBot + 0.02);
      shapeW.lineTo(crossHalfX, yCrossTop - crossH1 + 0.02);
      shapeW.lineTo(crossHalfX, yCrossTop - 0.02);
      shapeW.lineTo(1.70, yCrossTop - 0.02);
      shapeW.closePath();
      var wingDepth = (crossZ0 + crossZ1) * 0.5 - 0.04;
      var gw = new THREE.ExtrudeGeometry(shapeW, { depth: wingDepth, bevelEnabled: false });
      gw.translate(0, 0, -wingDepth * 0.5);
      if (wSign < 0) {
        var mirror = new THREE.Matrix4().makeScale(-1, 1, 1);
        // Avoid negative determinant winding flip: reflect vertices cleanly instead
        var posW = gw.attributes.position.array;
        for (var vi = 0; vi < posW.length; vi += 3) posW[vi] = -posW[vi];
        var idxW = gw.index ? gw.index.array : null;
        if (idxW) {
          for (var ii = 0; ii < idxW.length; ii += 3) {
            var tmp = idxW[ii + 1];
            idxW[ii + 1] = idxW[ii + 2];
            idxW[ii + 2] = tmp;
          }
        } else {
          // Flip triangle winding on non-indexed extrude geometry
          var nrmW = gw.attributes.normal.array;
          var uvW = gw.attributes.uv.array;
          for (var ti = 0; ti < posW.length; ti += 9) {
            for (var c = 0; c < 3; c++) {
              var t1 = posW[ti + 3 + c]; posW[ti + 3 + c] = posW[ti + 6 + c]; posW[ti + 6 + c] = t1;
              var n1 = nrmW[ti + 3 + c]; nrmW[ti + 3 + c] = nrmW[ti + 6 + c]; nrmW[ti + 6 + c] = n1;
            }
            for (var u = 0; u < 2; u++) {
              var u1 = uvW[(ti / 3) * 2 + 2 + u]; uvW[(ti / 3) * 2 + 2 + u] = uvW[(ti / 3) * 2 + 4 + u]; uvW[(ti / 3) * 2 + 4 + u] = u1;
            }
          }
          gw.computeVertexNormals();
        }
      }
      pushGeo('galv', gw);

      // Top & bottom flange plates along wing
      addBox('dark', wingLen, 0.03, crossZ1 + 0.06, wingMidX, yCrossTop - 0.015, 0, 0, 0, 0);
      var slopeAng = Math.atan2(yCrossTop - crossH1 - yCrossBot, wingLen);
      var botMidY = (yCrossBot + (yCrossTop - crossH1)) * 0.5 + 0.015;
      addBox('dark', wingLen, 0.03, crossZ1 + 0.06, wingMidX, botMidY, 0, 0, 0, wSign * slopeAng);

      // Vertical stiffener ribs along crossarm front & back
      var ribXs = [2.25, 2.85, 3.45, 4.02];
      for (var rbi = 0; rbi < ribXs.length; rbi++) {
        var rxPos = wSign * ribXs[rbi];
        var frac = (ribXs[rbi] - 1.70) / wingLen;
        var rbH = (crossH0 - 0.04) * (1 - frac) + (crossH1 - 0.04) * frac;
        var rbY = yCrossTop - rbH * 0.5 - 0.02;
        addBox('dark', 0.032, rbH, crossZ1 + 0.03, rxPos, rbY, 0, 0, 0, 0);
      }

      // Crossarm top grated maintenance strip (inside |x| <= 4.10)
      addBox('grating', 2.40, 0.022, 0.44, wSign * 2.85, yCrossTop + 0.012, 0, 0, 0, 0, 0.45);
      // Low-profile yellow safety tie-off grab rail on crossarm top edges
      addBeam('yellow', wSign * 0.70, yCrossTop + 0.075, -0.26, wSign * 4.08, yCrossTop + 0.075, -0.26, 0.024, 0.024);
      addBeam('yellow', wSign * 0.70, yCrossTop + 0.075, 0.26, wSign * 4.08, yCrossTop + 0.075, 0.26, 0.024, 0.024);
      for (var stx = 1.0; stx <= 4.0; stx += 1.0) {
        addBox('dark', 0.025, 0.07, 0.025, wSign * stx, yCrossTop + 0.04, -0.26, 0, 0, 0);
        addBox('dark', 0.025, 0.07, 0.025, wSign * stx, yCrossTop + 0.04, 0.26, 0, 0, 0);
      }

      // Heavy outer trunnion flange at |x| = 4.26
      addBox('dark', 0.055, crossH1 + 0.05, crossZ1 + 0.08, wSign * 4.25, yCrossTop - crossH1 * 0.5, 0, 0, 0, 0);
    }

    // Tower Identification Plates "B / 02"
    // Front (+Z) crossarm center plate
    addBox('dark', 1.62, 0.58, 0.04, 0, (yCrossTop + yCrossBot) * 0.5 - 0.03, crossZ0 * 0.5 + 0.06, 0, 0, 0);
    var signFront = new THREE.PlaneGeometry(1.52, 0.52);
    setPlaneAtlasUV(signFront, 0.0, 0.5, 1.0, 1.0);
    _quat.identity();
    _vec3.set(0, (yCrossTop + yCrossBot) * 0.5 - 0.03, crossZ0 * 0.5 + 0.083);
    _scale.set(1, 1, 1);
    pushGeo('sign', signFront, new THREE.Matrix4().compose(_vec3, _quat, _scale));

    // Back (-Z) crossarm center plate
    addBox('dark', 1.62, 0.58, 0.04, 0, (yCrossTop + yCrossBot) * 0.5 - 0.03, -(crossZ0 * 0.5 + 0.06), 0, 0, 0);
    var signBack = new THREE.PlaneGeometry(1.52, 0.52);
    setPlaneAtlasUV(signBack, 0.0, 0.5, 1.0, 1.0);
    _quat.setFromEuler(new THREE.Euler(0, Math.PI, 0));
    _vec3.set(0, (yCrossTop + yCrossBot) * 0.5 - 0.03, -(crossZ0 * 0.5 + 0.083));
    pushGeo('sign', signBack, new THREE.Matrix4().compose(_vec3, _quat, _scale));

    // Safety warning placard on front platform rail (+X)
    addBox('dark', 0.46, 0.46, 0.025, 1.45, yPlatform + railH * 0.72, platHalfZ + 0.03, 0, 0, 0);
    var railWarn = new THREE.PlaneGeometry(0.42, 0.42);
    setPlaneAtlasUV(railWarn, 0.0, 0.0, 0.5, 0.5);
    _quat.identity();
    _vec3.set(1.45, yPlatform + railH * 0.72, platHalfZ + 0.045);
    pushGeo('sign', railWarn, new THREE.Matrix4().compose(_vec3, _quat, _scale));

    // 7. Top Aviation Obstruction Lights & Instrument Turret (strictly |x| <= 2.35)
    var yTurretTop = H + 1.05;
    addCyl('galv', 0.11, 0.15, yTurretTop - yCrossTop + 0.08, 16, 0, (yCrossTop + yTurretTop) * 0.5, 0);
    addCyl('dark', 0.20, 0.20, 0.05, 16, 0, yCrossTop + 0.025, 0);
    addCyl('galv', 0.055, 0.075, 0.90, 12, 0, yTurretTop + 0.45, 0);
    // Lightning rod spire
    addCyl('galv', 0.008, 0.022, 0.65, 8, 0, yTurretTop + 1.22, 0);
    // Top beacon cross-bar
    addBox('galv', 4.50, 0.09, 0.11, 0, yTurretTop, 0, 0, 0, 0);
    addBeam('galv', -1.85, yTurretTop - 0.03, 0, -0.14, yCrossTop + 0.02, 0, 0.048, 0.048);
    addBeam('galv', 1.85, yTurretTop - 0.03, 0, 0.14, yCrossTop + 0.02, 0, 0.048, 0.048);

    // Anemometer arm + 3 cups
    addBox('dark', 0.52, 0.03, 0.03, 0.26, yTurretTop + 0.52, 0, 0, 0, 0);
    addCyl('dark', 0.018, 0.018, 0.14, 8, 0.50, yTurretTop + 0.59, 0);
    for (var cup = 0; cup < 3; cup++) {
      var ca = (cup / 3) * Math.PI * 2;
      addBeam('galv', 0.50, yTurretTop + 0.64, 0, 0.50 + Math.cos(ca) * 0.13, yTurretTop + 0.64, Math.sin(ca) * 0.13, 0.012, 0.012);
      addCyl('galv', 0.028, 0.028, 0.04, 10, 0.50 + Math.cos(ca) * 0.14, yTurretTop + 0.64, Math.sin(ca) * 0.14, Math.PI * 0.5, ca, 0);
    }

    // Three Red Aviation Obstruction Beacons (left, right, center-top)
    var beaconPos = [
      [-2.18, yTurretTop + 0.045, 0],
      [2.18, yTurretTop + 0.045, 0],
      [0.0, yTurretTop + 0.90, 0]
    ];
    for (var bp = 0; bp < beaconPos.length; bp++) {
      var bx0 = beaconPos[bp][0];
      var by0 = beaconPos[bp][1];
      var bz0 = beaconPos[bp][2];
      // Finned cast aluminum housing
      addCyl('dark', 0.085, 0.095, 0.11, 14, bx0, by0 + 0.055, bz0);
      addCyl('dark', 0.098, 0.098, 0.025, 14, bx0, by0 + 0.04, bz0);
      addCyl('dark', 0.098, 0.098, 0.025, 14, bx0, by0 + 0.08, bz0);
      // Protective wire cage ribs
      for (var wr = 0; wr < 4; wr++) {
        var wa = (wr / 4) * Math.PI * 2 + Math.PI * 0.25;
        addCylBeam('galv', bx0 + Math.cos(wa) * 0.082, by0 + 0.11, bz0 + Math.sin(wa) * 0.082, bx0 + Math.cos(wa) * 0.055, by0 + 0.27, bz0 + Math.sin(wa) * 0.055, 0.006, 6);
      }
      var topRing = new THREE.TorusGeometry(0.056, 0.006, 6, 14);
      topRing.rotateX(Math.PI * 0.5);
      _quat.identity();
      _vec3.set(bx0, by0 + 0.27, bz0);
      _scale.set(1, 1, 1);
      pushGeo('galv', topRing, new THREE.Matrix4().compose(_vec3, _quat, _scale));

      // Glowing red Fresnel glass dome
      var domeG = makeRoundedProfileLathe([
        [0.001, 0.165],
        [0.045, 0.160],
        [0.072, 0.124],
        [0.076, 0.060],
        [0.078, 0.0]
      ], 16);
      _quat.identity();
      _vec3.set(bx0, by0 + 0.108, bz0);
      pushGeo('beacon', domeG, new THREE.Matrix4().compose(_vec3, _quat, _scale));

      // Omnidirectional spherical radial glow sprite (zero cross seams!)
      var spr = new THREE.Sprite(matBeaconGlow);
      spr.position.set(bx0, by0 + 0.20, bz0);
      spr.scale.set(1.9, 1.9, 1);
      root.add(spr);
    }

    // 8. Two 8-Wheel Sheave Balance Batteries (at x = -4.5 and x = +4.5)
    // Wheel radius 0.42 tangent at top to y = H => wheel center at y = H - 0.42
    var wheelR = 0.42;
    var wheelY = H - wheelR;
    var wheelZs = [-3.67, -2.65, -1.59, -0.57, 0.57, 1.59, 2.65, 3.67];
    var bogieZs = [-3.16, -1.08, 1.08, 3.16];
    var rockerZs = [-2.12, 2.12];

    var wheelSteelMatrices = [];
    var wheelRubberMatrices = [];
    var wheelHubMatrices = [];

    for (var side = -1; side <= 1; side += 2) {
      var xTrack = side * 4.5;

      // Main cantilevered trunnion pin connecting crossarm end (|x|=4.26) through balance beam
      var yMainPin = H - 1.10;
      addCyl('dark', 0.105, 0.105, 0.56, 18, side * 4.50, yMainPin, 0, 0, 0, Math.PI * 0.5);
      pushYellowCap(side * 4.78, yMainPin, 0, 1.45, 0.9, 1.45);

      // Level 3: Main 8-wheel balance beam (z in [-2.26, +2.26], y in [H-1.26, H-0.86])
      for (var cheek = -1; cheek <= 1; cheek += 2) {
        var xc = xTrack + cheek * 0.215;
        var shapeM = new THREE.Shape();
        shapeM.moveTo(-2.26, H - 1.04);
        shapeM.lineTo(-2.26, H - 0.85);
        shapeM.lineTo(-1.98, H - 0.85);
        shapeM.lineTo(-1.45, H - 1.02);
        shapeM.lineTo(-0.36, H - 0.95);
        shapeM.lineTo(0.36, H - 0.95);
        shapeM.lineTo(1.45, H - 1.02);
        shapeM.lineTo(1.98, H - 0.85);
        shapeM.lineTo(2.26, H - 0.85);
        shapeM.lineTo(2.26, H - 1.04);
        shapeM.lineTo(1.45, H - 1.24);
        shapeM.lineTo(-1.45, H - 1.24);
        shapeM.closePath();
        var gm = new THREE.ExtrudeGeometry(shapeM, { depth: 0.034, bevelEnabled: false });
        gm.rotateY(Math.PI * 0.5);
        gm.translate(xc - 0.017, 0, 0);
        pushGeo('galv', gm);
      }
      // Bottom box plate & stiffeners on main balance beam (y_bot = H - 1.27 > H - 1.35!)
      addBox('dark', 0.45, 0.045, 2.95, xTrack, H - 1.25, 0, 0, 0, 0);
      addBox('dark', 0.42, 0.14, 0.46, xTrack, H - 1.10, 0, 0, 0, 0);
      for (var dIdx = -1; dIdx <= 1; dIdx += 2) {
        addBox('dark', 0.42, 0.18, 0.04, xTrack, H - 1.12, dIdx * 1.10, 0, 0, 0);
      }

      // Level 2: Two 4-wheel intermediate rocker beams (z = +/- 2.12)
      for (var ri = 0; ri < rockerZs.length; ri++) {
        var rzCenter = rockerZs[ri];
        var yRockPin = H - 0.90;
        addCyl('dark', 0.068, 0.068, 0.48, 14, xTrack, yRockPin, rzCenter, 0, 0, Math.PI * 0.5);
        pushYellowCap(xTrack + side * 0.255, yRockPin, rzCenter, 1.0, 0.75, 1.0);

        for (var rCheek = -1; rCheek <= 1; rCheek += 2) {
          var xr = xTrack + rCheek * 0.165;
          var shapeR = new THREE.Shape();
          shapeR.moveTo(-1.14, H - 0.76);
          shapeR.lineTo(-1.14, H - 0.62);
          shapeR.lineTo(-0.94, H - 0.62);
          shapeR.lineTo(-0.28, H - 0.80);
          shapeR.lineTo(0.28, H - 0.80);
          shapeR.lineTo(0.94, H - 0.62);
          shapeR.lineTo(1.14, H - 0.62);
          shapeR.lineTo(1.14, H - 0.76);
          shapeR.lineTo(0.32, H - 0.98);
          shapeR.lineTo(-0.32, H - 0.98);
          shapeR.closePath();
          var gr = new THREE.ExtrudeGeometry(shapeR, { depth: 0.028, bevelEnabled: false });
          gr.rotateY(Math.PI * 0.5);
          gr.translate(xr - 0.014, 0, rzCenter);
          pushGeo('galv', gr);
        }
        addBox('dark', 0.34, 0.036, 0.76, xTrack, H - 0.97, rzCenter, 0, 0, 0);
      }

      // Level 1: Four 2-wheel bogies (z = -3.16, -1.08, 1.08, 3.16)
      for (var bi = 0; bi < bogieZs.length; bi++) {
        var bzCenter = bogieZs[bi];
        var yBogPin = H - 0.68;
        addCyl('dark', 0.052, 0.052, 0.38, 12, xTrack, yBogPin, bzCenter, 0, 0, Math.PI * 0.5);
        pushYellowCap(xTrack + side * 0.20, yBogPin, bzCenter, 0.82, 0.65, 0.82);

        for (var bCheek = -1; bCheek <= 1; bCheek += 2) {
          var xb = xTrack + bCheek * 0.115;
          var shapeB = new THREE.Shape();
          shapeB.moveTo(-0.58, H - 0.49);
          shapeB.lineTo(-0.58, H - 0.36);
          shapeB.lineTo(-0.44, H - 0.36);
          shapeB.lineTo(-0.14, H - 0.57);
          shapeB.lineTo(0.14, H - 0.57);
          shapeB.lineTo(0.44, H - 0.36);
          shapeB.lineTo(0.58, H - 0.36);
          shapeB.lineTo(0.58, H - 0.49);
          shapeB.lineTo(0.16, H - 0.76);
          shapeB.lineTo(-0.16, H - 0.76);
          shapeB.closePath();
          var gb = new THREE.ExtrudeGeometry(shapeB, { depth: 0.024, bevelEnabled: false });
          gb.rotateY(Math.PI * 0.5);
          gb.translate(xb - 0.012, 0, bzCenter);
          pushGeo('galv', gb);
        }
        addBox('dark', 0.24, 0.032, 0.36, xTrack, H - 0.75, bzCenter, 0, 0, 0);
      }

      // Rope Catcher Horns (loviteli) at the outermost ends (z = +/- 4.18)
      for (var endZ = -1; endZ <= 1; endZ += 2) {
        var zBase = endZ * 3.72;
        var zTip = endZ * 4.22;
        addBeam('yellow', xTrack - side * 0.13, H - 0.44, zBase, xTrack - side * 0.13, H - 0.16, zTip, 0.035, 0.06);
        addBeam('yellow', xTrack - side * 0.13, H - 0.16, zTip, xTrack - side * 0.13, H + 0.06, zTip + endZ * 0.05, 0.032, 0.05);
        addBox('yellow', 0.26, 0.045, 0.09, xTrack, H - 0.14, zTip, 0, 0, 0);
        addBox('yellow', 0.04, 0.18, 0.09, xTrack + side * 0.12, H - 0.05, zTip, 0, 0, side * 0.15);
      }

      // 8 Sheave Wheels per track (16 total)
      for (var wi = 0; wi < wheelZs.length; wi++) {
        var wz = wheelZs[wi];
        _quat.identity();
        _vec3.set(xTrack, wheelY, wz);
        _scale.set(1, 1, 1);
        var wm = new THREE.Matrix4().compose(_vec3, _quat, _scale);
        wheelSteelMatrices.push(wm);
        wheelRubberMatrices.push(wm);
        wheelHubMatrices.push(wm);
      }
    }

    // Build static merged meshes
    var bucketMaterials = {
      galv: matGalv,
      dark: matDark,
      yellow: matYellow,
      concrete: matConcrete,
      grating: matGrating,
      sign: matSign,
      beacon: matBeaconRed
    };

    var bucketKeys = Object.keys(buckets);
    for (var bk = 0; bk < bucketKeys.length; bk++) {
      var key = bucketKeys[bk];
      var merged = mergeGeometries(buckets[key]);
      if (!merged) continue;
      var mesh = new THREE.Mesh(merged, bucketMaterials[key]);
      mesh.name = 'Tower_' + key;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    }

    // Build InstancedMeshes for high-detail repeated mechanical elements
    function addInstanced(name, geo, mat, matrices, castSh) {
      if (!matrices.length) {
        geo.dispose();
        return;
      }
      var im = new THREE.InstancedMesh(geo, mat, matrices.length);
      im.name = name;
      im.castShadow = !!castSh;
      im.receiveShadow = !!castSh;
      for (var i = 0; i < matrices.length; i++) {
        im.setMatrixAt(i, matrices[i]);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      root.add(im);
    }

    // Sheave steel body lathe (with sharp duplicated edge corners)
    var sheavePts = [
      [0.090, -0.088],
      [0.140, -0.088], [0.140, -0.088],
      [0.140, -0.022], [0.140, -0.022],
      [0.335, -0.022], [0.335, -0.022],
      [0.352, -0.064], [0.352, -0.064],
      [0.474, -0.064], [0.474, -0.064],
      [0.474, -0.045], [0.474, -0.045],
      [0.440, -0.030], [0.422, -0.015],
      [0.422, 0.015], [0.440, 0.030],
      [0.474, 0.045], [0.474, 0.045],
      [0.474, 0.064], [0.474, 0.064],
      [0.352, 0.064], [0.352, 0.064],
      [0.335, 0.022], [0.335, 0.022],
      [0.140, 0.022], [0.140, 0.022],
      [0.140, 0.088], [0.140, 0.088],
      [0.090, 0.088], [0.090, -0.088]
    ];
    var sheaveBase = makeRoundedProfileLathe(sheavePts, 28);
    sheaveBase.rotateZ(Math.PI * 0.5);
    var sheaveParts = [sheaveBase];
    for (var sIdx = 0; sIdx < 6; sIdx++) {
      var saRad = (sIdx / 6) * Math.PI * 2;
      var ribG = new THREE.BoxGeometry(0.072, 0.18, 0.030);
      ribG.translate(0, 0.24, 0);
      ribG.rotateX(saRad);
      sheaveParts.push(ribG);
    }
    var sheaveGeo = mergeGeometries(sheaveParts);
    addInstanced('SheaveWheels', sheaveGeo, matGalv, wheelSteelMatrices, true);

    // Rubber groove liner (top trough radius strictly 0.420!)
    var rubberPts = [
      [0.408, -0.026],
      [0.436, -0.030], [0.436, -0.030],
      [0.420, -0.012],
      [0.420, 0.012],
      [0.436, 0.030], [0.436, 0.030],
      [0.408, 0.026],
      [0.408, -0.026]
    ];
    var rubberGeo = makeRoundedProfileLathe(rubberPts, 28);
    rubberGeo.rotateZ(Math.PI * 0.5);
    addInstanced('SheaveRubber', rubberGeo, matRubber, wheelRubberMatrices, false);

    // Wheel axle caps + bearing collar
    var hubParts = [];
    var axleGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.30, 12);
    axleGeo.rotateZ(Math.PI * 0.5);
    hubParts.push(axleGeo);
    var collarGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.19, 14);
    collarGeo.rotateZ(Math.PI * 0.5);
    hubParts.push(collarGeo);
    var hubGeo = mergeGeometries(hubParts);
    addInstanced('SheaveHubs', hubGeo, matDark, wheelHubMatrices, true);

    // Flange & anchor bolts
    var boltGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.048, 6);
    addInstanced('FlangeBolts', boltGeo, matDark, boltMatrices, false);

    // Yellow pivot caps
    var capGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.055, 12);
    addInstanced('PivotCaps', capGeo, matYellow, capYellowMatrices, true);

    // Ladder rungs
    addInstanced('LadderRungs', rungGeo, matGalv, rungMatrices, true);

    // Ladder hoops
    addInstanced('LadderHoops', hoopArc, matGalv, hoopMatrices, true);

    function update(night) {
      var n = (typeof night === 'number' && !isNaN(night)) ? Math.max(0, Math.min(1, night)) : 0;
      matBeaconRed.emissiveIntensity = 0.20 + n * 4.5;
      matBeaconGlow.opacity = n * 0.92;
    }

    update(0);

    return {
      root: root,
      update: update
    };
  };
})();
