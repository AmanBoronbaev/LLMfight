(function () {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function configureTex(THREE, canvas, isColor, clamp) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  function makeConcreteTextures(THREE) {
    const W = 1024, H = 1024;
    const cCol = makeCanvas(W, H);
    const cBmp = makeCanvas(W, H);
    const ctx = cCol.getContext('2d');
    const btx = cBmp.getContext('2d');
    const rnd = mulberry32(104729);

    ctx.fillStyle = '#e0ddd5';
    ctx.fillRect(0, 0, W, H);
    btx.fillStyle = '#808080';
    btx.fillRect(0, 0, W, H);

    const cols = 2, rows = 4;
    const pw = W / cols, ph = H / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dv = (rnd() - 0.5) * 10;
        const v = Math.round(224 + dv);
        ctx.fillStyle = `rgb(${v + 2},${v},${v - 5})`;
        ctx.fillRect(c * pw, r * ph, pw, ph);

        const grad = ctx.createLinearGradient(0, r * ph, 0, (r + 1) * ph);
        grad.addColorStop(0, 'rgba(255,255,250,0.06)');
        grad.addColorStop(0.55, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(85,82,76,0.08)');
        ctx.fillStyle = grad;
        ctx.fillRect(c * pw, r * ph, pw, ph);

        const planks = 4;
        const bh = ph / planks;
        for (let p = 0; p < planks; p++) {
          const py = r * ph + p * bh;
          const pv = (rnd() - 0.5) * 5;
          ctx.fillStyle = pv > 0 ? `rgba(255,253,248,${pv * 0.012})` : `rgba(60,58,54,${-pv * 0.012})`;
          ctx.fillRect(c * pw, py, pw, bh);
          ctx.fillStyle = 'rgba(95,92,86,0.14)';
          ctx.fillRect(c * pw, py, pw, 1.4);
          btx.fillStyle = '#6c6c6c';
          btx.fillRect(c * pw, py, pw, 2);
        }
      }
    }

    // Fine aggregate mineral speckle ("очень светлая бетонная крошка")
    for (let i = 0; i < 48000; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const s = 0.7 + rnd() * 2.0;
      const dark = rnd() > 0.46;
      const a = 0.03 + rnd() * 0.068;
      ctx.fillStyle = dark ? `rgba(92,88,82,${a})` : `rgba(254,252,248,${a * 1.2})`;
      ctx.fillRect(x, y, s, s);
      if (i % 2 === 0) {
        btx.fillStyle = dark ? `rgba(92,92,92,${a * 1.7})` : `rgba(176,176,176,${a * 1.7})`;
        btx.fillRect(x, y, s, s);
      }
    }

    for (let r = 0; r < rows; r++) {
      const y = r * ph;
      ctx.fillStyle = 'rgba(72,70,66,0.38)';
      ctx.fillRect(0, y, W, 2.5);
      ctx.fillStyle = 'rgba(252,250,245,0.26)';
      ctx.fillRect(0, y + 2.5, W, 1.8);
      btx.fillStyle = '#3c3c3c';
      btx.fillRect(0, y, W, 3.5);
    }
    for (let c = 0; c < cols; c++) {
      const x = c * pw;
      ctx.fillStyle = 'rgba(72,70,66,0.34)';
      ctx.fillRect(x, 0, 2.5, H);
      ctx.fillStyle = 'rgba(252,250,245,0.22)';
      ctx.fillRect(x + 2.5, 0, 1.8, H);
      btx.fillStyle = '#404040';
      btx.fillRect(x, 0, 3.5, H);
    }

    // Formwork tie-rod cone holes + subtle weathering drip
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (let k = 0; k < 2; k++) {
          const hx = c * pw + pw * (k === 0 ? 0.24 : 0.76);
          const hy = r * ph + ph * 0.5;
          const sg = ctx.createLinearGradient(0, hy, 0, hy + 44);
          sg.addColorStop(0, 'rgba(78,75,70,0.14)');
          sg.addColorStop(1, 'rgba(78,75,70,0)');
          ctx.fillStyle = sg;
          ctx.fillRect(hx - 3.5, hy + 4, 7, 40);

          ctx.beginPath();
          ctx.arc(hx, hy, 5.0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(72,70,66,0.52)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(hx - 1, hy - 1, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(136,133,126,0.52)';
          ctx.fill();

          btx.beginPath();
          btx.arc(hx, hy, 5.5, 0, Math.PI * 2);
          btx.fillStyle = '#242424';
          btx.fill();
        }
      }
    }

    return {
      map: configureTex(THREE, cCol, true),
      bumpMap: configureTex(THREE, cBmp, false)
    };
  }

  function makePavingTextures(THREE) {
    const W = 1024, H = 1024;
    const cCol = makeCanvas(W, H);
    const cBmp = makeCanvas(W, H);
    const ctx = cCol.getContext('2d');
    const btx = cBmp.getContext('2d');
    const rnd = mulberry32(229117);

    const N = 4;
    const tile = W / N;
    btx.fillStyle = '#888888';
    btx.fillRect(0, 0, W, H);

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const dv = (rnd() - 0.5) * 14;
        const warm = (rnd() - 0.5) * 5;
        const cr = Math.round(196 + dv + warm);
        const cg = Math.round(192 + dv + warm * 0.45);
        const cb = Math.round(184 + dv - warm * 0.4);
        const x0 = c * tile, y0 = r * tile;
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.fillRect(x0, y0, tile, tile);

        const g = ctx.createLinearGradient(x0, y0, x0 + tile, y0 + tile);
        g.addColorStop(0, 'rgba(255,254,248,0.055)');
        g.addColorStop(1, 'rgba(72,68,62,0.055)');
        ctx.fillStyle = g;
        ctx.fillRect(x0, y0, tile, tile);

        const bv = Math.round(136 + (rnd() - 0.5) * 10);
        btx.fillStyle = `rgb(${bv},${bv},${bv})`;
        btx.fillRect(x0, y0, tile, tile);
      }
    }

    // Fine warm-gray granite/terrazzo mineral aggregate flecking
    for (let i = 0; i < 62000; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const sz = 0.7 + rnd() * 2.1;
      const light = rnd() > 0.48;
      const a = 0.035 + rnd() * 0.07;
      ctx.fillStyle = light ? `rgba(248,245,238,${a})` : `rgba(82,78,72,${a})`;
      ctx.fillRect(x, y, sz, sz);
      if (i % 3 === 0) {
        btx.fillStyle = light ? `rgba(168,168,168,${a * 1.4})` : `rgba(102,102,102,${a * 1.4})`;
        btx.fillRect(x, y, sz, sz);
      }
    }

    // Refined beveled slab seams (crisp up close, tasteful and never harsh from afar)
    for (let i = 0; i < N; i++) {
      const p = i * tile;
      ctx.fillStyle = 'rgba(78,75,70,0.44)';
      ctx.fillRect(0, p, W, 2.6);
      ctx.fillRect(p, 0, 2.6, H);
      ctx.fillStyle = 'rgba(248,246,240,0.28)';
      ctx.fillRect(0, p + 2.6, W, 1.6);
      ctx.fillRect(p + 2.6, 0, 1.6, H);

      btx.fillStyle = '#2c2c2c';
      btx.fillRect(0, p, W, 3.2);
      btx.fillRect(p, 0, 3.2, H);
      btx.fillStyle = '#a4a4a4';
      btx.fillRect(0, p + 3.2, W, 1.5);
      btx.fillRect(p + 3.2, 0, 1.5, H);
    }

    return {
      map: configureTex(THREE, cCol, true),
      bumpMap: configureTex(THREE, cBmp, false)
    };
  }

  function makeWoodTextures(THREE) {
    const W = 512, H = 512;
    const cCol = makeCanvas(W, H);
    const cBmp = makeCanvas(W, H);
    const ctx = cCol.getContext('2d');
    const btx = cBmp.getContext('2d');
    const rnd = mulberry32(441993);

    ctx.fillStyle = '#d5a86e';
    ctx.fillRect(0, 0, W, H);
    btx.fillStyle = '#808080';
    btx.fillRect(0, 0, W, H);

    const strips = 6;
    const sh = H / strips;
    for (let s = 0; s < strips; s++) {
      const y0 = s * sh;
      const d = (rnd() - 0.5) * 16;
      ctx.fillStyle = `rgb(${Math.round(214 + d)},${Math.round(169 + d * 0.85)},${Math.round(112 + d * 0.65)})`;
      ctx.fillRect(0, y0, W, sh);
      ctx.fillStyle = 'rgba(132,90,46,0.2)';
      ctx.fillRect(0, y0, W, 1.5);
    }

    for (let i = 0; i < 420; i++) {
      const y = rnd() * H;
      const a = 0.04 + rnd() * 0.085;
      ctx.fillStyle = rnd() > 0.35 ? `rgba(148,100,48,${a})` : `rgba(245,218,172,${a})`;
      ctx.fillRect(0, y, W, 0.8 + rnd() * 2.2);
      btx.fillStyle = rnd() > 0.5 ? `rgba(105,105,105,${a * 2})` : `rgba(155,155,155,${a * 2})`;
      btx.fillRect(0, y, W, 1.4);
    }

    return {
      map: configureTex(THREE, cCol, true),
      bumpMap: configureTex(THREE, cBmp, false)
    };
  }

  function makeTactileTextures(THREE) {
    const W = 256, H = 256;
    const cCol = makeCanvas(W, H);
    const cBmp = makeCanvas(W, H);
    const ctx = cCol.getContext('2d');
    const btx = cBmp.getContext('2d');

    ctx.fillStyle = '#d9ae20';
    ctx.fillRect(0, 0, W, H);
    btx.fillStyle = '#505050';
    btx.fillRect(0, 0, W, H);

    const n = 8;
    const step = W / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cx = (c + 0.5) * step;
        const cy = (r + 0.5) * step;
        ctx.beginPath();
        ctx.arc(cx + 1.3, cy + 1.5, step * 0.27, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(120,88,8,0.4)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, step * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#efc636';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx - 1.1, cy - 1.1, step * 0.14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,244,188,0.46)';
        ctx.fill();

        btx.beginPath();
        btx.arc(cx, cy, step * 0.26, 0, Math.PI * 2);
        btx.fillStyle = '#eaeaea';
        btx.fill();
      }
    }

    ctx.strokeStyle = 'rgba(92,70,10,0.4)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    btx.strokeStyle = '#242424';
    btx.lineWidth = 3.5;
    btx.strokeRect(2, 2, W - 4, H - 4);

    return {
      map: configureTex(THREE, cCol, true),
      bumpMap: configureTex(THREE, cBmp, false)
    };
  }

  function makeSteelTexture(THREE) {
    const W = 512, H = 512;
    const cCol = makeCanvas(W, H);
    const ctx = cCol.getContext('2d');
    const rnd = mulberry32(887123);

    ctx.fillStyle = '#404850';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 1800; i++) {
      const y = rnd() * H;
      const x = rnd() * W;
      const len = 30 + rnd() * 140;
      const a = 0.025 + rnd() * 0.05;
      ctx.fillStyle = rnd() > 0.5 ? `rgba(205,216,228,${a})` : `rgba(18,22,26,${a})`;
      ctx.fillRect(x, y, len, 1.2);
    }
    return configureTex(THREE, cCol, true);
  }

  function makeGrateTextures(THREE) {
    const W = 256, H = 256;
    const cCol = makeCanvas(W, H);
    const cBmp = makeCanvas(W, H);
    const ctx = cCol.getContext('2d');
    const btx = cBmp.getContext('2d');

    ctx.fillStyle = '#31363c';
    ctx.fillRect(0, 0, W, H);
    btx.fillStyle = '#181818';
    btx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#9ea6af';
    btx.fillStyle = '#d8d8d8';
    for (let y = 0; y < H; y += 16) {
      ctx.fillRect(0, y, W, 7);
      btx.fillRect(0, y, W, 7);
    }
    ctx.fillStyle = '#b4bcc4';
    btx.fillStyle = '#f0f0f0';
    for (let x = 0; x < W; x += 64) {
      ctx.fillRect(x, 0, 9, H);
      btx.fillRect(x, 0, 9, H);
    }

    return {
      map: configureTex(THREE, cCol, true),
      bumpMap: configureTex(THREE, cBmp, false)
    };
  }

  function makeGlassTextures(THREE) {
    const W = 128, H = 512;
    const cCol = makeCanvas(W, H);
    const cAlp = makeCanvas(W, H);
    const ctx = cCol.getContext('2d');
    const atx = cAlp.getContext('2d');

    // Vertical crystal smoky-turquoise tint gradient (slightly denser near bottom shoe & top polished edge)
    const gCol = ctx.createLinearGradient(0, 0, 0, H);
    gCol.addColorStop(0.0, '#6bb5be');
    gCol.addColorStop(0.03, '#88c8cf');
    gCol.addColorStop(0.5, '#7cbac2');
    gCol.addColorStop(0.97, '#6eaeb7');
    gCol.addColorStop(1.0, '#5a9aa4');
    ctx.fillStyle = gCol;
    ctx.fillRect(0, 0, W, H);

    atx.fillStyle = '#5c5c5c'; // base ~36% opacity
    atx.fillRect(0, 0, W, H);

    // Subtle crisp polished top & bottom laminated glass edge highlights
    atx.fillStyle = '#a8a8a8';
    atx.fillRect(0, 0, W, 7);
    atx.fillRect(0, H - 7, W, 7);

    // Twin architectural frosted safety manifestation bands near y = 0.85 & 0.90 of glass panel
    const bands = [
      [Math.round(H * 0.13), 10],
      [Math.round(H * 0.18), 10]
    ];
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = '#d6eef0';
      ctx.fillRect(0, bands[i][0], W, bands[i][1]);
      atx.fillStyle = '#b4b4b4';
      atx.fillRect(0, bands[i][0], W, bands[i][1]);
    }

    return {
      map: configureTex(THREE, cCol, true, true),
      alphaMap: configureTex(THREE, cAlp, false, true)
    };
  }

  function applyWorldBoxUV(geo, scaleU, scaleV) {
    const pos = geo.attributes.position;
    let nor = geo.attributes.normal;
    if (!nor) {
      geo.computeVertexNormals();
      nor = geo.attributes.normal;
    }
    const count = pos.count;
    const uvs = new Float32Array(count * 2);
    const su = scaleU || 1;
    const sv = scaleV || su;
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ax = Math.abs(nor.getX(i));
      const ay = Math.abs(nor.getY(i));
      const az = Math.abs(nor.getZ(i));
      let u, v;
      if (ay >= ax && ay >= az) {
        u = x * su;
        v = z * sv;
      } else if (ax >= ay && ax >= az) {
        u = z * su;
        v = y * sv;
      } else {
        u = x * su;
        v = y * sv;
      }
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
    geo.setAttribute('uv', new window.THREE.BufferAttribute(uvs, 2));
    return geo;
  }

  function mergeGeos(THREE, geos) {
    if (!geos.length) return null;
    const norm = [];
    let totalVerts = 0;
    for (let i = 0; i < geos.length; i++) {
      let g = geos[i];
      if (!g) continue;
      if (g.index) {
        const ng = g.toNonIndexed();
        g.dispose();
        g = ng;
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) {
        const uvs = new Float32Array(g.attributes.position.count * 2);
        g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      }
      totalVerts += g.attributes.position.count;
      norm.push(g);
    }
    if (!totalVerts) return null;

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    let offset = 0;
    for (let i = 0; i < norm.length; i++) {
      const g = norm[i];
      positions.set(g.attributes.position.array, offset * 3);
      normals.set(g.attributes.normal.array, offset * 3);
      uvs.set(g.attributes.uv.array, offset * 2);
      offset += g.attributes.position.count;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return merged;
  }

  function makeCollector(THREE) {
    const map = Object.create(null);
    return {
      push(key, geo) {
        if (!map[key]) map[key] = [];
        map[key].push(geo);
      },
      box(key, x0, x1, y0, y1, z0, z1, uvScaleU, uvScaleV) {
        const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
        if (sx <= 1e-5 || sy <= 1e-5 || sz <= 1e-5) return;
        const g = new THREE.BoxGeometry(sx, sy, sz);
        g.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
        if (uvScaleU) applyWorldBoxUV(g, uvScaleU, uvScaleV || uvScaleU);
        this.push(key, g);
      },
      addTransformed(key, geo, matrix, uvScaleU, uvScaleV, clampMaxY) {
        geo.applyMatrix4(matrix);
        if (clampMaxY !== undefined) {
          const p = geo.attributes.position;
          for (let i = 0; i < p.count; i++) {
            if (p.getY(i) > clampMaxY) p.setY(i, clampMaxY);
          }
          p.needsUpdate = true;
          geo.computeVertexNormals();
        }
        if (uvScaleU) applyWorldBoxUV(geo, uvScaleU, uvScaleV || uvScaleU);
        this.push(key, geo);
      },
      buildInto(group, materials, shadowCfg) {
        const keys = Object.keys(map);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          const geo = mergeGeos(THREE, map[k]);
          if (!geo) continue;
          const mesh = new THREE.Mesh(geo, materials[k]);
          const cfg = (shadowCfg && shadowCfg[k]) || { cast: true, recv: true };
          mesh.castShadow = !!cfg.cast;
          mesh.receiveShadow = !!cfg.recv;
          mesh.name = k;
          group.add(mesh);
        }
      }
    };
  }

  function makeFacetedPrism(THREE, rx0, rz0, c0, rx1, rz1, c1, y0, y1, px, pz, uvScale) {
    function ring(rx, rz, c) {
      const ch = Math.min(c, rx * 0.72, rz * 0.72);
      return [
        [rx - ch, rz],
        [rx, rz - ch],
        [rx, -rz + ch],
        [rx - ch, -rz],
        [-rx + ch, -rz],
        [-rx, -rz + ch],
        [-rx, rz - ch],
        [-rx + ch, rz]
      ];
    }
    const r0 = ring(rx0, rz0, c0);
    const r1 = ring(rx1, rz1, c1);
    const n = 8;
    const verts = [];
    const pushTri = (a, b, c) => {
      verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = [px + r0[i][0], y0, pz + r0[i][1]];
      const b = [px + r0[j][0], y0, pz + r0[j][1]];
      const b1 = [px + r1[j][0], y1, pz + r1[j][1]];
      const a1 = [px + r1[i][0], y1, pz + r1[i][1]];
      pushTri(a, b, b1);
      pushTri(a, b1, a1);
    }

    const cTop = [px, y1, pz];
    const cBot = [px, y0, pz];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      pushTri(cTop, [px + r1[i][0], y1, pz + r1[i][1]], [px + r1[j][0], y1, pz + r1[j][1]]);
      pushTri(cBot, [px + r0[j][0], y0, pz + r0[j][1]], [px + r0[i][0], y0, pz + r0[i][1]]);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    applyWorldBoxUV(geo, uvScale || 0.24, uvScale || 0.24);
    return geo;
  }

  function makeInstanced(THREE, geo, mat, matrices, castShadow, receiveShadow, name) {
    if (!matrices.length) return null;
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) {
      inst.setMatrixAt(i, matrices[i]);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = !!castShadow;
    inst.receiveShadow = !!receiveShadow;
    inst.name = name || 'inst';
    return inst;
  }

  window.buildDeck = function (height) {
    const THREE = window.THREE;
    const sampleH = typeof height === 'function'
      ? height
      : function (x, z) {
          const t = Math.max(0, Math.min(1, (z + 19) / 34));
          return -2.4 - t * t * 12.8 - Math.abs(x) * 0.05;
        };

    const concTex = makeConcreteTextures(THREE);
    const paveTex = makePavingTextures(THREE);
    const woodTex = makeWoodTextures(THREE);
    const tactTex = makeTactileTextures(THREE);
    const steelTex = makeSteelTexture(THREE);
    const grateTex = makeGrateTextures(THREE);
    const glassTex = makeGlassTextures(THREE);

    const mats = {
      concreteLight: new THREE.MeshStandardMaterial({
        color: 0xeae7e0,
        map: concTex.map,
        bumpMap: concTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.85,
        metalness: 0.02
      }),
      concreteDark: new THREE.MeshStandardMaterial({
        color: 0xbdbab2,
        map: concTex.map,
        bumpMap: concTex.bumpMap,
        bumpScale: 0.028,
        roughness: 0.89,
        metalness: 0.03
      }),
      concreteTrench: new THREE.MeshStandardMaterial({
        color: 0x9aa0a5,
        map: concTex.map,
        bumpMap: concTex.bumpMap,
        bumpScale: 0.024,
        roughness: 0.86,
        metalness: 0.04
      }),
      paving: new THREE.MeshStandardMaterial({
        color: 0xd9d5cc,
        map: paveTex.map,
        bumpMap: paveTex.bumpMap,
        bumpScale: 0.014,
        roughness: 0.78,
        metalness: 0.03
      }),
      pavingInlay: new THREE.MeshStandardMaterial({
        color: 0x8a8c90,
        roughness: 0.68,
        metalness: 0.06
      }),
      steel: new THREE.MeshStandardMaterial({
        color: 0xc2cbd4,
        map: steelTex,
        roughness: 0.4,
        metalness: 0.46
      }),
      steelDark: new THREE.MeshStandardMaterial({
        color: 0x8f98a2,
        map: steelTex,
        roughness: 0.46,
        metalness: 0.42
      }),
      stainless: new THREE.MeshStandardMaterial({
        color: 0xbac2ca,
        roughness: 0.32,
        metalness: 0.68
      }),
      grate: new THREE.MeshStandardMaterial({
        color: 0xb4bcc4,
        map: grateTex.map,
        bumpMap: grateTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.4,
        metalness: 0.56
      }),
      wood: new THREE.MeshStandardMaterial({
        color: 0xe2b87e,
        map: woodTex.map,
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.01,
        roughness: 0.68,
        metalness: 0.02
      }),
      tactile: new THREE.MeshStandardMaterial({
        color: 0xe8be2e,
        map: tactTex.map,
        bumpMap: tactTex.bumpMap,
        bumpScale: 0.026,
        roughness: 0.65,
        metalness: 0.04
      }),
      vermilion: new THREE.MeshStandardMaterial({
        color: 0xdc3526,
        roughness: 0.36,
        metalness: 0.14
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: glassTex.map,
        alphaMap: glassTex.alphaMap,
        transparent: true,
        opacity: 1.0,
        roughness: 0.07,
        metalness: 0.08,
        reflectivity: 0.92,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        depthWrite: false,
        side: THREE.DoubleSide
      }),
      ledWarm: new THREE.MeshStandardMaterial({
        color: 0xfff2da,
        emissive: 0xffb856,
        emissiveIntensity: 0.04,
        roughness: 0.25,
        metalness: 0.0
      }),
      ledTrench: new THREE.MeshStandardMaterial({
        color: 0xffe8c6,
        emissive: 0xffa844,
        emissiveIntensity: 0.03,
        roughness: 0.3,
        metalness: 0.0
      }),
      ledGate: new THREE.MeshStandardMaterial({
        color: 0xdc3526,
        emissive: 0xdc3526,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.1
      })
    };

    const base = new THREE.Group();
    base.name = 'deck_base';
    const slab = new THREE.Group();
    slab.name = 'deck_slab';
    const rails = new THREE.Group();
    rails.name = 'deck_rails';

    const upVec = new THREE.Vector3(0, 1, 0);

    function matTRS(x, y, z, rx, ry, rz, sx, sy, sz) {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
      m.compose(
        new THREE.Vector3(x, y, z),
        q,
        new THREE.Vector3(sx || 1, sy || 1, sz || 1)
      );
      return m;
    }

    function pushStrutMatrix(p0, p1) {
      const dir = new THREE.Vector3().subVectors(p1, p0);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
      const zAxis = dir.clone().normalize();
      let xAxis = new THREE.Vector3().crossVectors(upVec, zAxis);
      if (xAxis.lengthSq() < 1e-5) xAxis.set(1, 0, 0);
      else xAxis.normalize();
      const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
      const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
      basis.setPosition(mid);
      return { matrix: basis, len: len };
    }

    function addBuiltUpStrut(col, boltsList, p0, p1, w, h, stiffCount, clampMaxY) {
      const { matrix, len } = pushStrutMatrix(p0, p1);
      if (len < 0.2) return;
      const flT = Math.max(0.044, h * 0.145);
      const webT = Math.max(0.046, w * 0.16);
      const webH = Math.max(0.04, h - flT * 2);

      const topF = new THREE.BoxGeometry(w, flT, len);
      topF.translate(0, (h - flT) * 0.5, 0);
      col.addTransformed('steel', topF, matrix, 0.4, 0.4, clampMaxY);

      const botF = new THREE.BoxGeometry(w, flT, len);
      botF.translate(0, -(h - flT) * 0.5, 0);
      col.addTransformed('steel', botF, matrix, 0.4, 0.4, clampMaxY);

      const web = new THREE.BoxGeometry(webT, webH, len);
      col.addTransformed('steelDark', web, matrix, 0.4, 0.4, clampMaxY);

      const nStiff = stiffCount || 3;
      for (let i = 1; i <= nStiff; i++) {
        const zLoc = -len * 0.5 + (len * i) / (nStiff + 1);
        const st = new THREE.BoxGeometry(w * 0.94, webH, 0.034);
        st.translate(0, 0, zLoc);
        col.addTransformed('steel', st, matrix, 0.5, 0.5, clampMaxY);
      }

      const splice = new THREE.BoxGeometry(w * 1.08, h * 0.44, 0.36);
      col.addTransformed('steel', splice, matrix, 0.5, 0.5, clampMaxY);

      if (boltsList && len > 1.3) {
        const localPts = [
          [w * 0.55, h * 0.1, -0.095],
          [w * 0.55, -h * 0.1, -0.095],
          [w * 0.55, h * 0.1, 0.095],
          [w * 0.55, -h * 0.1, 0.095],
          [-w * 0.55, h * 0.1, -0.095],
          [-w * 0.55, -h * 0.1, -0.095],
          [-w * 0.55, h * 0.1, 0.095],
          [-w * 0.55, -h * 0.1, 0.095]
        ];
        const sideQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI * 0.5));
        for (let k = 0; k < localPts.length; k++) {
          const lp = localPts[k];
          const bm = new THREE.Matrix4().compose(
            new THREE.Vector3(lp[0], lp[1], lp[2]),
            sideQ,
            new THREE.Vector3(0.85, 0.85, 0.85)
          );
          bm.premultiply(matrix);
          boltsList.push(bm);
        }
      }
    }

    function addUpperAnchorShoe(col, boltsList, x, z, w, l) {
      // Strictly flush with y = -1.300 top plane
      col.box('steel', x - w * 0.5, x + w * 0.5, -1.39, -1.3, z - l * 0.5, z + l * 0.5, 0.5, 0.5);
      col.box('steelDark', x - w * 0.36, x + w * 0.36, -1.62, -1.39, z - l * 0.34, z + l * 0.34, 0.5, 0.5);
      // Twin gusset stiffener ribs
      col.box('steel', x - w * 0.45, x - w * 0.38, -1.58, -1.39, z - l * 0.44, z + l * 0.44, 0.5, 0.5);
      col.box('steel', x + w * 0.38, x + w * 0.45, -1.58, -1.39, z - l * 0.44, z + l * 0.44, 0.5, 0.5);

      const dx = w * 0.38, dz = l * 0.38;
      const pts = [
        [x - dx, z - dz], [x + dx, z - dz], [x - dx, z + dz], [x + dx, z + dz],
        [x - dx, z], [x + dx, z]
      ];
      for (let i = 0; i < pts.length; i++) {
        boltsList.push(matTRS(pts[i][0], -1.415, pts[i][1], 0, 0, 0, 1.05, 1.0, 1.05));
      }
    }

    // ==================== 1. BUILD BASE (FOUNDATION, PYLONS, V-CONSOLES, MAX Y = -1.30) ====================
    const baseCol = makeCollector(THREE);
    const baseBoltMats = [];
    const basePinMats = [];

    const colXs = [-11.0, 0.0, 11.0];
    const colZs = [10.0, 2.0, -8.0, -16.0];
    const pierInfo = [];

    for (let zi = 0; zi < colZs.length; zi++) {
      pierInfo[zi] = [];
      for (let xi = 0; xi < colXs.length; xi++) {
        const px = colXs[xi];
        const pz = colZs[zi];
        let gMin = Infinity, gMax = -Infinity;
        for (let dx = -1.65; dx <= 1.66; dx += 1.65) {
          for (let dz = -1.65; dz <= 1.66; dz += 1.65) {
            const gh = sampleH(px + dx, pz + dz);
            if (gh < gMin) gMin = gh;
            if (gh > gMax) gMax = gh;
          }
        }
        const gMid = sampleH(px, pz);
        // Embedded at least 2.65m into cliff rock even at lowest downhill footing corner (>2.2m spec)
        const yBot = gMin - 2.65;
        const clearH = -1.3 - gMid;

        const isFront = zi === 0;
        const isRear = zi === 3;
        const rx = isFront ? 0.96 : isRear ? 0.9 : 0.88;
        const rz = isFront ? 1.12 : isRear ? 0.96 : 1.02;

        // Monumental V-console headroom on tall cliff piers (down to -5.25 on hero front row!)
        let yCapTop;
        if (clearH >= 6.8) {
          yCapTop = -5.25;
        } else if (clearH >= 4.4) {
          yCapTop = Math.min(-4.15, Math.max(-5.25, gMid + 2.1));
        } else if (clearH >= 2.2) {
          yCapTop = Math.min(-2.85, Math.max(-4.15, gMid + 1.25));
        } else {
          yCapTop = Math.min(-1.95, Math.max(-2.65, gMid + 0.5));
        }
        yCapTop = Math.min(yCapTop, -1.85);

        // Stepped rock-socket footing anchored to terrain mid-height so downhill face stays sleek & grounded
        const yFootingTop = Math.min(yCapTop - 0.5, Math.max(yBot + 2.4, gMid + 0.55));
        const footRx = rx + 0.78;
        const footRz = rz + 0.78;
        baseCol.push(
          'concreteDark',
          makeFacetedPrism(THREE, footRx + 0.16, footRz + 0.16, 0.5, footRx, footRz, 0.44, yBot, yFootingTop, px, pz, 0.24)
        );

        let yShaftBot = yFootingTop;
        if (yCapTop - yFootingTop > 1.0) {
          const pedH = Math.min(0.86, (yCapTop - yFootingTop) * 0.26);
          const yPedTop = yFootingTop + pedH;
          baseCol.push(
            'concreteLight',
            makeFacetedPrism(THREE, footRx - 0.12, footRz - 0.12, 0.42, rx + 0.2, rz + 0.2, 0.34, yFootingTop, yPedTop, px, pz, 0.24)
          );
          baseCol.push(
            'concreteDark',
            makeFacetedPrism(THREE, rx + 0.16, rz + 0.16, 0.32, rx + 0.16, rz + 0.16, 0.32, yPedTop, yPedTop + 0.08, px, pz, 0.24)
          );
          yShaftBot = yPedTop + 0.08;
        }

        const capH = Math.min(0.8, Math.max(0.32, (yCapTop - yShaftBot) * 0.32));
        const yCapBot = yCapTop - capH;
        const shaftH = yCapBot - yShaftBot;

        if (shaftH > 0.25) {
          const liftStep = 2.1;
          const segs = Math.max(1, Math.round(shaftH / liftStep));
          const segH = shaftH / segs;
          for (let s = 0; s < segs; s++) {
            const t0 = s / segs;
            const t1 = (s + 1) / segs;
            const sy0 = yShaftBot + s * segH;
            const sy1 = yShaftBot + (s + 1) * segH;
            const sc0 = 1.12 - t0 * 0.18;
            const sc1 = 1.12 - t1 * 0.18;
            const groove = s < segs - 1 ? 0.055 : 0;
            baseCol.push(
              'concreteLight',
              makeFacetedPrism(THREE, rx * sc0, rz * sc0, 0.36 * sc0, rx * sc1, rz * sc1, 0.36 * sc1, sy0, sy1 - groove, px, pz, 0.25)
            );
            if (groove > 0) {
              baseCol.push(
                'concreteDark',
                makeFacetedPrism(THREE, rx * sc1 - 0.04, rz * sc1 - 0.04, 0.34 * sc1, rx * sc1 - 0.04, rz * sc1 - 0.04, 0.34 * sc1, sy1 - groove, sy1, px, pz, 0.25)
              );
            }
          }

          if (shaftH > 3.2) {
            const ribW = 0.22;
            const ribTop = yCapBot - 0.14;
            const ribBot = yShaftBot + 0.14;
            baseCol.box('concreteLight', px - ribW, px + ribW, ribBot, ribTop, pz + rz * 0.9, pz + rz * 1.07, 0.25, 0.25);
            baseCol.box('concreteLight', px - ribW, px + ribW, ribBot, ribTop, pz - rz * 1.07, pz - rz * 0.9, 0.25, 0.25);
          }
        }

        // Flared sculpted concrete pier capital
        baseCol.push(
          'concreteLight',
          makeFacetedPrism(THREE, rx * 0.92, rz * 0.92, 0.34, rx * 1.14, rz * 1.2, 0.4, yCapBot, yCapTop, px, pz, 0.25)
        );
        baseCol.push(
          'concreteDark',
          makeFacetedPrism(THREE, rx * 1.06, rz * 1.12, 0.37, rx * 1.06, rz * 1.12, 0.37, yCapTop - 0.06, yCapTop, px, pz, 0.25)
        );

        // Heavy Steel Anchor Plate & Saddle Clevis at Pier Capital
        const apX = rx * 1.0;
        const apZ = rz * 1.08;
        const yPlateTop = yCapTop + 0.12;
        baseCol.box('steel', px - apX, px + apX, yCapTop, yPlateTop, pz - apZ, pz + apZ, 0.4, 0.4);
        baseCol.box('steelDark', px - apX * 0.88, px + apX * 0.88, yPlateTop, yPlateTop + 0.075, pz - apZ * 0.88, pz + apZ * 0.88, 0.4, 0.4);

        const bRowsX = [-apX * 0.82, -apX * 0.28, apX * 0.28, apX * 0.82];
        const bRowsZ = [-apZ * 0.82, apZ * 0.82];
        for (let bi = 0; bi < bRowsX.length; bi++) {
          for (let bj = 0; bj < bRowsZ.length; bj++) {
            baseBoltMats.push(matTRS(px + bRowsX[bi], yPlateTop + 0.038, pz + bRowsZ[bj], 0, 0, 0, 1.32, 1.25, 1.32));
          }
        }
        baseBoltMats.push(matTRS(px - apX * 0.82, yPlateTop + 0.038, pz, 0, 0, 0, 1.32, 1.25, 1.32));
        baseBoltMats.push(matTRS(px + apX * 0.82, yPlateTop + 0.038, pz, 0, 0, 0, 1.32, 1.25, 1.32));

        const hAvail = -1.3 - yPlateTop;
        const clevisH = Math.min(0.52, hAvail * 0.46);
        const yPin = yPlateTop + clevisH * 0.65;

        baseCol.box('steel', px - 0.46, px - 0.35, yPlateTop, yPlateTop + clevisH, pz - 0.56, pz + 0.56, 0.4, 0.4);
        baseCol.box('steel', px + 0.35, px + 0.46, yPlateTop, yPlateTop + clevisH, pz - 0.56, pz + 0.56, 0.4, 0.4);
        baseCol.box('steelDark', px - 0.35, px + 0.35, yPlateTop, yPlateTop + clevisH * 0.72, pz - 0.28, pz + 0.28, 0.4, 0.4);
        baseCol.box('steel', px - 0.58, px + 0.58, yPlateTop, yPlateTop + clevisH * 0.55, pz - 0.065, pz + 0.065, 0.4, 0.4);

        // Machined horizontal steel hinge pin through the saddle clevis
        basePinMats.push(matTRS(px, yPin, pz, 0, 0, Math.PI * 0.5, 1.05, 1.05, 1.05));

        // Longitudinal V-Shaped Steel Consoles (±Z) — upper joint strictly clamped <= -1.300
        const yStrutTop = -1.56;
        const hRise = yStrutTop - yPin;
        if (hRise > 0.24) {
          let dzF, dzB;
          if (zi === 0) {
            dzF = Math.min(4.0, Math.max(1.25, hRise * 1.24));
            dzB = Math.min(3.6, Math.max(1.15, hRise * 1.12));
          } else if (zi === 1) {
            dzF = Math.min(3.5, Math.max(1.15, hRise * 1.16));
            dzB = Math.min(3.7, Math.max(1.15, hRise * 1.2));
          } else if (zi === 2) {
            dzF = Math.min(3.4, Math.max(1.05, hRise * 1.14));
            dzB = Math.min(3.15, Math.max(1.0, hRise * 1.06));
          } else {
            dzF = Math.min(2.35, Math.max(0.85, hRise * 1.45));
            dzB = Math.min(2.05, Math.max(0.8, hRise * 1.3));
          }

          const armW = isFront ? 0.56 : 0.48;
          const armH = isFront ? 0.48 : 0.42;
          const pBase = new THREE.Vector3(px, yPin, pz);
          const pFront = new THREE.Vector3(px, yStrutTop, pz + dzF);
          const pBack = new THREE.Vector3(px, yStrutTop, pz - dzB);

          addBuiltUpStrut(baseCol, baseBoltMats, pBase, pFront, armW, armH, isFront ? 4 : 3, -1.30);
          addBuiltUpStrut(baseCol, baseBoltMats, pBase, pBack, armW, armH, isFront ? 4 : 3, -1.30);

          addUpperAnchorShoe(baseCol, baseBoltMats, px, pz + dzF, 1.0, 1.08);
          addUpperAnchorShoe(baseCol, baseBoltMats, px, pz - dzB, 1.0, 1.08);

          if (hRise > 1.2) {
            const yCollar = yPin + hRise * 0.56;
            const zColF = pz + dzF * 0.56;
            const zColB = pz - dzB * 0.56;
            baseCol.box('steel', px - armW * 0.36, px + armW * 0.36, yCollar - 0.12, yCollar + 0.12, zColB, zColF, 0.4, 0.4);
            baseCol.box('steelDark', px - 0.045, px + 0.045, yPin + 0.25, yCollar, pz - 0.24, pz + 0.24, 0.4, 0.4);
          }

          // Transverse Outrigger Steel V-Brackets (±X)
          if (hRise > 0.7) {
            const outW = 0.36, outH = 0.32;
            const yOutTop = -1.52;
            if (Math.abs(px) > 1) {
              const sgn = Math.sign(px);
              const dxOut = Math.min(2.95, hRise * 0.94);
              const dxIn = Math.min(2.85, hRise * 0.9);
              const pOut = new THREE.Vector3(px + sgn * dxOut, yOutTop, pz);
              const pIn = new THREE.Vector3(px - sgn * dxIn, yOutTop, pz);
              addBuiltUpStrut(baseCol, baseBoltMats, pBase, pOut, outW, outH, 2, -1.30);
              addBuiltUpStrut(baseCol, baseBoltMats, pBase, pIn, outW, outH, 2, -1.30);
              addUpperAnchorShoe(baseCol, baseBoltMats, pOut.x, pz, 0.78, 0.86);
              addUpperAnchorShoe(baseCol, baseBoltMats, pIn.x, pz, 0.78, 0.86);
            } else {
              const dxC = Math.min(2.45, hRise * 0.8);
              const pL = new THREE.Vector3(-dxC, yOutTop, pz);
              const pR = new THREE.Vector3(dxC, yOutTop, pz);
              addBuiltUpStrut(baseCol, baseBoltMats, pBase, pL, outW, outH, 2, -1.30);
              addBuiltUpStrut(baseCol, baseBoltMats, pBase, pR, outW, outH, 2, -1.30);
              addUpperAnchorShoe(baseCol, baseBoltMats, -dxC, pz, 0.74, 0.86);
              addUpperAnchorShoe(baseCol, baseBoltMats, dxC, pz, 0.74, 0.86);
            }
          }
        } else {
          baseCol.box('steel', px - 0.68, px + 0.68, yPlateTop, -1.3, pz - 0.78, pz + 0.78, 0.4, 0.4);
        }

        pierInfo[zi][xi] = { px, pz, yCapTop, yShaftBot, gMid, gMax, rx, rz };
      }
    }

    // Seismic Transverse Steel Portal Tie-Beams + Diagonal Knee Haunches between Tall Cliff Piers
    for (let zi = 0; zi < 3; zi++) {
      const pz = colZs[zi];
      for (let span = 0; span < 2; span++) {
        const a = pierInfo[zi][span];
        const b = pierInfo[zi][span + 1];
        const yTie = Math.min(a.yCapTop, b.yCapTop) - 0.48;
        let maxSpanG = -Infinity;
        for (let t = 0.12; t <= 0.88; t += 0.12) {
          const sx = a.px + (b.px - a.px) * t;
          const gh = sampleH(sx, pz);
          if (gh > maxSpanG) maxSpanG = gh;
        }
        if (yTie > maxSpanG + 1.15) {
          const xStart = a.px + a.rx * 0.94;
          const xEnd = b.px - b.rx * 0.94;
          const pA = new THREE.Vector3(xStart, yTie, pz);
          const pB = new THREE.Vector3(xEnd, yTie, pz);
          addBuiltUpStrut(baseCol, null, pA, pB, 0.32, 0.36, 4, -1.30);

          // Heavy bolted end-collar anchor plates on concrete pier capitals
          baseCol.box('steel', xStart - 0.16, xStart + 0.14, yTie - 0.36, yTie + 0.36, pz - 0.38, pz + 0.38, 0.5, 0.5);
          baseCol.box('steel', xEnd - 0.14, xEnd + 0.16, yTie - 0.36, yTie + 0.36, pz - 0.38, pz + 0.38, 0.5, 0.5);

          // Diagonal steel seismic knee-braces anchored squarely into concrete pier shafts
          if (yTie - 1.55 > Math.max(a.yShaftBot, b.yShaftBot) + 0.2 && yTie - 1.55 > maxSpanG + 0.8) {
            const xKneeL = a.px + a.rx * 0.72;
            const xKneeR = b.px - b.rx * 0.72;
            addBuiltUpStrut(baseCol, null, new THREE.Vector3(xKneeL, yTie - 1.48, pz), new THREE.Vector3(xStart + 1.55, yTie, pz), 0.22, 0.24, 1, -1.30);
            addBuiltUpStrut(baseCol, null, new THREE.Vector3(xKneeR, yTie - 1.48, pz), new THREE.Vector3(xEnd - 1.55, yTie, pz), 0.22, 0.24, 1, -1.30);
            baseCol.box('steel', xKneeL - 0.08, xKneeL + 0.28, yTie - 1.72, yTie - 1.24, pz - 0.26, pz + 0.26, 0.5, 0.5);
            baseCol.box('steel', xKneeR - 0.28, xKneeR + 0.08, yTie - 1.72, yTie - 1.24, pz - 0.26, pz + 0.26, 0.5, 0.5);
          }
        }
      }
    }

    // Longitudinal seismic tie-beams linking z=10 and z=2 tall piers when well above rock
    for (let xi = 0; xi < colXs.length; xi++) {
      const a = pierInfo[0][xi];
      const b = pierInfo[1][xi];
      const yTie = Math.min(a.yCapTop, b.yCapTop) - 0.48;
      let maxG = -Infinity;
      for (let t = 0.15; t <= 0.85; t += 0.14) {
        const sz = a.pz + (b.pz - a.pz) * t;
        const gh = sampleH(a.px, sz);
        if (gh > maxG) maxG = gh;
      }
      if (yTie > maxG + 1.25) {
        const zA = a.pz - a.rz * 0.72;
        const zB = b.pz + b.rz * 0.72;
        const p0 = new THREE.Vector3(a.px, yTie, zA);
        const p1 = new THREE.Vector3(b.px, yTie, zB);
        addBuiltUpStrut(baseCol, null, p0, p1, 0.3, 0.34, 3, -1.30);
        baseCol.box('steel', a.px - 0.36, a.px + 0.36, yTie - 0.34, yTie + 0.34, zA - 0.22, zA + 0.08, 0.5, 0.5);
        baseCol.box('steel', b.px - 0.36, b.px + 0.36, yTie - 0.34, yTie + 0.34, zB - 0.08, zB + 0.22, 0.5, 0.5);
      }
    }

    baseCol.buildInto(base, mats);

    const boltGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.075, 6);
    const baseBolts = makeInstanced(THREE, boltGeo, mats.stainless, baseBoltMats, false, true, 'base_bolts');
    if (baseBolts) base.add(baseBolts);

    const pinGeo = new THREE.CylinderGeometry(0.13, 0.13, 1.12, 16);
    const basePins = makeInstanced(THREE, pinGeo, mats.stainless, basePinMats, true, true, 'base_pins');
    if (basePins) base.add(basePins);

    // ==================== 2. BUILD SLAB (PODIUM, LAYERED FASCIA, TRENCHES, PAVING) ====================
    const slabCol = makeCollector(THREE);
    const stiffMats = [];

    // Continuous structural belly concrete slab beneath trenches & platforms (y = -0.78 to -0.55)
    slabCol.box('concreteLight', -14.84, 14.84, -0.78, -0.55, -18.84, 14.84, 0.22, 0.22);

    // Solid platform cores between y = -0.55 and -0.045
    const platZones = [
      [-14.94, -6.05, -16.0, 14.94],
      [-2.95, 2.95, -16.0, 14.94],
      [6.05, 14.94, -16.0, 14.94],
      [-14.94, 14.94, -18.94, -16.0]
    ];
    for (let i = 0; i < platZones.length; i++) {
      const z = platZones[i];
      slabCol.box('concreteLight', z[0], z[1], -0.55, -0.045, z[2], z[3], 0.22, 0.22);
    }

    // TOP FLOOR PAVING — EXACTLY y = 0.000! (World-scale 1.25 m warm-gray large architectural slabs)
    const paveUV = 1 / 5.0;
    slabCol.box('paving', -14.94, -6.05, -0.045, 0.0, -16.0, 14.94, paveUV, paveUV);
    slabCol.box('paving', -2.95, 2.95, -0.045, 0.0, -16.0, 14.94, paveUV, paveUV);
    slabCol.box('paving', 6.05, 14.94, -0.045, 0.0, -16.0, 14.94, paveUV, paveUV);
    slabCol.box('paving', -14.94, 14.94, -0.045, 0.0, -18.94, -16.0, paveUV, paveUV);

    // Sleek honed dark stone promenade border inlays flanking central x=0 pedestrian axis
    slabCol.box('pavingInlay', -1.50, -1.38, -0.003, 0.0012, -18.4, 13.9);
    slabCol.box('pavingInlay', 1.38, 1.50, -0.003, 0.0012, -18.4, 13.9);

    // Crisp structural expansion joint strips across floor at pier grid lines
    const expZs = [10.0, 2.0, -8.0, -16.0];
    for (let i = 0; i < expZs.length; i++) {
      const ez = expZs[i];
      if (ez === -16.0) {
        slabCol.box('steelDark', -14.94, 14.94, -0.003, 0.0015, ez - 0.018, ez + 0.018);
      } else {
        slabCol.box('steelDark', -14.94, -6.05, -0.003, 0.0015, ez - 0.018, ez + 0.018);
        slabCol.box('steelDark', -2.95, 2.95, -0.003, 0.0015, ez - 0.018, ez + 0.018);
        slabCol.box('steelDark', 6.05, 14.94, -0.003, 0.0015, ez - 0.018, ez + 0.018);
      }
    }

    // Brushed stainless linear slot drainage grates near front edge and rear entry
    const drainFrontSpans = [[-13.4, -6.22], [-2.78, 2.78], [6.22, 13.4]];
    for (let i = 0; i < drainFrontSpans.length; i++) {
      slabCol.box('grate', drainFrontSpans[i][0], drainFrontSpans[i][1], -0.004, 0.0018, 14.52, 14.64, 1.5, 1.5);
    }
    slabCol.box('grate', -13.4, 13.4, -0.004, 0.0018, -18.66, -18.54, 1.5, 1.5);

    // SAFETY YELLOW TACTILE WARNING STRIPS (y = 0.000 to 0.004)
    const tacUV = 1.6;
    slabCol.box('tactile', -2.56, -2.20, 0.0, 0.004, -15.9, 14.32, tacUV, tacUV);
    slabCol.box('tactile', 2.20, 2.56, 0.0, 0.004, -15.9, 14.32, tacUV, tacUV);
    slabCol.box('tactile', -6.82, -6.46, 0.0, 0.004, -15.9, 14.32, tacUV, tacUV);
    slabCol.box('tactile', 6.46, 6.82, 0.0, 0.004, -15.9, 14.32, tacUV, tacUV);
    slabCol.box('tactile', -2.20, 2.20, 0.0, 0.004, 13.96, 14.32, tacUV, tacUV);
    slabCol.box('tactile', -13.38, -6.82, 0.0, 0.004, 13.96, 14.32, tacUV, tacUV);
    slabCol.box('tactile', 6.82, 13.38, 0.0, 0.004, 13.96, 14.32, tacUV, tacUV);
    // Boarding zone tactile guidance pads right at both sliding gates (z = 8.05..9.95)
    slabCol.box('tactile', -2.78, -2.56, 0.0, 0.004, 8.05, 9.95, tacUV, tacUV);
    slabCol.box('tactile', 2.56, 2.78, 0.0, 0.004, 8.05, 9.95, tacUV, tacUV);

    // Subtle Vermilion #dc3526 boarding threshold accent strips & queue alignment ticks
    slabCol.box('vermilion', -2.84, -2.76, 0.0, 0.0032, 8.05, 9.95);
    slabCol.box('vermilion', 2.76, 2.84, 0.0, 0.0032, 8.05, 9.95);
    slabCol.box('vermilion', -2.12, -1.78, 0.0, 0.0025, 8.95, 9.05);
    slabCol.box('vermilion', 1.78, 2.12, 0.0, 0.0025, 8.95, 9.05);

    // LAYERED ARCHITECTURAL PERIMETER FASCIA (Thin Alternating Light Concrete & Dark Graphite Beams)
    function addPerimeterBand(key, y0, y1, inset, thick, splitFrontByTrenches, uvScale) {
      const xOut = 15.0 - inset;
      const zF = 15.0 - inset;
      const zB = -19.0 + inset;
      slabCol.box(key, -xOut, -xOut + thick, y0, y1, zB, zF, uvScale, uvScale);
      slabCol.box(key, xOut - thick, xOut, y0, y1, zB, zF, uvScale, uvScale);
      slabCol.box(key, -xOut + thick, xOut - thick, y0, y1, zB, zB + thick, uvScale, uvScale);
      if (splitFrontByTrenches) {
        slabCol.box(key, -xOut + thick, -6.05, y0, y1, zF - thick, zF, uvScale, uvScale);
        slabCol.box(key, -2.95, 2.95, y0, y1, zF - thick, zF, uvScale, uvScale);
        slabCol.box(key, 6.05, xOut - thick, y0, y1, zF - thick, zF, uvScale, uvScale);
      } else {
        slabCol.box(key, -xOut + thick, xOut - thick, y0, y1, zF - thick, zF, uvScale, uvScale);
      }
    }

    // Layer 1: Crisp light-concrete top perimeter coping slab (y = -0.14 to 0.00) + hairline brushed metal drip trim
    addPerimeterBand('concreteLight', -0.14, 0.0, 0.0, 0.08, true, 0.25);
    addPerimeterBand('stainless', -0.024, 0.0, 0.0, 0.02, true);

    // Layer 2: Upper thin dark-graphite steel I-fascia beam (y = -0.38 to -0.14)
    addPerimeterBand('steel', -0.18, -0.14, 0.02, 0.14, true, 0.4);
    addPerimeterBand('steelDark', -0.34, -0.18, 0.07, 0.10, true, 0.4);
    addPerimeterBand('steel', -0.38, -0.34, 0.02, 0.14, true, 0.4);

    // Layer 3: Middle light fair-faced concrete architectural spandrel beam (y = -0.78 to -0.38)
    addPerimeterBand('concreteLight', -0.55, -0.38, 0.0, 0.20, true, 0.24);
    addPerimeterBand('concreteLight', -0.78, -0.55, 0.0, 0.20, false, 0.24);

    // Layer 4: Architectural dark shadow reveal + visible recessed warm LED cove (y = -0.86 to -0.78)
    addPerimeterBand('steelDark', -0.86, -0.78, 0.13, 0.12, false, 0.4);
    slabCol.box('ledWarm', -14.95, 14.95, -0.845, -0.795, 14.91, 14.955);
    slabCol.box('ledWarm', -14.955, -14.91, -0.845, -0.795, -18.88, 14.91);
    slabCol.box('ledWarm', 14.91, 14.955, -0.845, -0.795, -18.88, 14.91);

    // Layer 5: Lower bold dark-graphite structural perimeter I-girder (y = -1.16 to -0.86)
    addPerimeterBand('steel', -0.91, -0.86, 0.012, 0.24, false, 0.4);
    addPerimeterBand('steelDark', -1.11, -0.91, 0.08, 0.14, false, 0.4);
    addPerimeterBand('steel', -1.16, -1.11, 0.012, 0.24, false, 0.4);

    // Layer 6: Bottom light-concrete stepped soffit trim lip (y = -1.26 to -1.16)
    addPerimeterBand('concreteDark', -1.26, -1.16, 0.16, 0.28, false, 0.25);

    // Instanced vertical steel web stiffeners along all perimeter I-beams
    for (let z = -18.0; z <= 14.1; z += 1.6) {
      stiffMats.push(matTRS(-14.94, -1.01, z, 0, 0, 0, 0.12, 0.20, 0.028));
      stiffMats.push(matTRS(14.94, -1.01, z, 0, 0, 0, 0.12, 0.20, 0.028));
      stiffMats.push(matTRS(-14.95, -0.26, z, 0, 0, 0, 0.08, 0.16, 0.024));
      stiffMats.push(matTRS(14.95, -0.26, z, 0, 0, 0, 0.08, 0.16, 0.024));
    }
    for (let x = -14.2; x <= 14.21; x += 1.6) {
      stiffMats.push(matTRS(x, -1.01, 14.94, 0, 0, 0, 0.028, 0.20, 0.12));
      stiffMats.push(matTRS(x, -1.01, -18.94, 0, 0, 0, 0.028, 0.20, 0.12));
      stiffMats.push(matTRS(x, -0.26, -18.95, 0, 0, 0, 0.024, 0.16, 0.08));
      const inTrench = Math.abs(x) > 2.85 && Math.abs(x) < 6.15;
      if (!inTrench) {
        stiffMats.push(matTRS(x, -0.26, 14.95, 0, 0, 0, 0.024, 0.16, 0.08));
      }
    }

    // UNDERSIDE STRUCTURAL STEEL GIRDER GRID (y = -1.30 to -0.78)
    for (let i = 0; i < colXs.length; i++) {
      const gx = colXs[i];
      slabCol.box('steel', gx - 0.44, gx + 0.44, -1.30, -1.23, -18.78, 14.78, 0.4, 0.4);
      slabCol.box('steelDark', gx - 0.28, gx - 0.20, -1.23, -0.84, -18.78, 14.78, 0.4, 0.4);
      slabCol.box('steelDark', gx + 0.20, gx + 0.28, -1.23, -0.84, -18.78, 14.78, 0.4, 0.4);
      slabCol.box('steel', gx - 0.44, gx + 0.44, -0.84, -0.78, -18.78, 14.78, 0.4, 0.4);
    }

    const secXs = [-13.85, -8.35, -6.35, -2.55, 2.55, 6.35, 8.35, 13.85];
    for (let i = 0; i < secXs.length; i++) {
      const gx = secXs[i];
      slabCol.box('steel', gx - 0.20, gx + 0.20, -1.22, -1.16, -18.72, 14.72, 0.4, 0.4);
      slabCol.box('steelDark', gx - 0.04, gx + 0.04, -1.16, -0.83, -18.72, 14.72, 0.4, 0.4);
      slabCol.box('steel', gx - 0.20, gx + 0.20, -0.83, -0.78, -18.72, 14.72, 0.4, 0.4);
    }

    const crossZs = [14.1, 10.0, 6.0, 2.0, -3.0, -8.0, -12.0, -16.0, -18.2];
    for (let i = 0; i < crossZs.length; i++) {
      const gz = crossZs[i];
      const heavy = gz === 10.0 || gz === 2.0 || gz === -8.0 || gz === -16.0;
      const yBotG = heavy ? -1.27 : -1.18;
      const fw = heavy ? 0.28 : 0.18;
      slabCol.box('steel', -14.78, 14.78, yBotG, yBotG + 0.055, gz - fw, gz + fw, 0.4, 0.4);
      slabCol.box('steelDark', -14.78, 14.78, yBotG + 0.055, -0.83, gz - 0.04, gz + 0.04, 0.4, 0.4);
      slabCol.box('steel', -14.78, 14.78, -0.83, -0.78, gz - fw, gz + fw, 0.4, 0.4);
    }

    // INSIDE THE TWO OPEN GONDOLA TRENCHES (|x| = 2.95..6.05, z = -16..+15, depth 0.55m -> y = -0.55)
    const trenchCenters = [-4.5, 4.5];
    for (let t = 0; t < trenchCenters.length; t++) {
      const tc = trenchCenters[t];
      const xL = tc - 1.55;
      const xR = tc + 1.55;

      slabCol.box('concreteTrench', xL, xR, -0.56, -0.55, -16.0, 14.84, 0.35, 0.35);

      // Central grated steel drainage channel along track axis x = ±4.5
      slabCol.box('grate', tc - 0.18, tc + 0.18, -0.55, -0.543, -15.8, 14.7, 2.0, 2.0);
      slabCol.box('steelDark', tc - 0.22, tc - 0.18, -0.55, -0.542, -15.8, 14.7);
      slabCol.box('steelDark', tc + 0.18, tc + 0.22, -0.55, -0.542, -15.8, 14.7);

      // Beveled concrete haunches along trench base corners
      slabCol.box('concreteDark', xL, xL + 0.09, -0.55, -0.47, -16.0, 14.84, 0.4, 0.4);
      slabCol.box('concreteDark', xR - 0.09, xR, -0.55, -0.47, -16.0, 14.84, 0.4, 0.4);

      // Dark-graphite steel L-angle coping nosing along top rim of trench walls
      slabCol.box('steel', xL - 0.05, xL + 0.012, -0.055, 0.001, -16.04, 15.0);
      slabCol.box('steel', xR - 0.012, xR + 0.05, -0.055, 0.001, -16.04, 15.0);
      slabCol.box('steel', xL, xR, -0.055, 0.001, -16.05, -15.99);
      slabCol.box('steelDark', xL + 0.18, xR - 0.18, -0.34, -0.18, -16.0, -15.94);

      // Maintenance conduit + blue-hour guide LED strip along lower trench walls
      slabCol.box('steelDark', xL, xL + 0.03, -0.45, -0.39, -15.8, 14.6);
      slabCol.box('steelDark', xR - 0.03, xR, -0.45, -0.39, -15.8, 14.6);
      slabCol.box('ledTrench', xL + 0.025, xL + 0.044, -0.435, -0.405, -15.6, 14.5);
      slabCol.box('ledTrench', xR - 0.044, xR - 0.025, -0.435, -0.405, -15.6, 14.5);

      // Subtle Vermilion #dc3526 technical cabin-stop alignment ticks at z = 9.0 on trench walls
      const stopMarks = [7.35, 9.0, 10.65];
      for (let m = 0; m < stopMarks.length; m++) {
        const mz = stopMarks[m];
        const mw = m === 1 ? 0.12 : 0.045;
        slabCol.box('vermilion', xL, xL + 0.018, -0.26, -0.08, mz - mw * 0.5, mz + mw * 0.5);
        slabCol.box('vermilion', xR - 0.018, xR, -0.26, -0.08, mz - mw * 0.5, mz + mw * 0.5);
      }
    }

    slabCol.buildInto(slab, mats, {
      paving: { cast: false, recv: true },
      pavingInlay: { cast: false, recv: true },
      tactile: { cast: false, recv: true },
      vermilion: { cast: false, recv: true },
      grate: { cast: false, recv: true },
      ledWarm: { cast: false, recv: false },
      ledTrench: { cast: false, recv: false }
    });

    const stiffGeo = new THREE.BoxGeometry(1, 1, 1);
    const stiffInst = makeInstanced(THREE, stiffGeo, mats.steel, stiffMats, true, true, 'slab_stiffeners');
    if (stiffInst) slab.add(stiffInst);

    // ==================== 3. BUILD RAILS (GLASS RAILINGS 1.12m + SLIDING BOARDING GATES) ====================
    const railsCol = makeCollector(THREE);
    const railBoltMats = [];
    const railClampMats = [];
    const RAIL_H = 1.12;

    function addRailingRun(axis, fixedCoord, s0, s1, bayTarget, startPost, endPost) {
      const len = s1 - s0;
      if (len <= 0.1) return;
      const bays = Math.max(1, Math.round(len / bayTarget));
      const bayL = len / bays;
      const alongX = axis === 'x';

      function boxRun(key, a0, a1, y0, y1, halfW, uvU, uvV) {
        if (alongX) {
          railsCol.box(key, a0, a1, y0, y1, fixedCoord - halfW, fixedCoord + halfW, uvU, uvV);
        } else {
          railsCol.box(key, fixedCoord - halfW, fixedCoord + halfW, y0, y1, a0, a1, uvU, uvV);
        }
      }

      // Continuous dark-graphite beveled aluminum base shoe (y = 0.00..0.11, outer width 0.084m)
      boxRun('steel', s0, s1, 0.0, 0.092, 0.042);
      boxRun('steelDark', s0, s1, 0.092, 0.112, 0.032);

      // Dark-graphite structural sub-rail + warm honey-pine matte timber handrail cap (top EXACTLY y = 1.12)
      boxRun('steel', s0 - 0.01, s1 + 0.01, 1.064, 1.088, 0.028);
      boxRun('wood', s0 - 0.015, s1 + 0.015, 1.088, RAIL_H, 0.033, 0.55, 0.55);

      // Recessed warm LED bar under handrail cap (driven by night)
      boxRun('ledWarm', s0 + 0.04, s1 - 0.04, 1.048, 1.064, 0.013);

      // Posts & baseplates + instanced anchor bolts
      for (let i = 0; i <= bays; i++) {
        if (i === 0 && !startPost) continue;
        if (i === bays && !endPost) continue;
        const p = s0 + i * bayL;
        boxRun('steel', p - 0.024, p + 0.024, 0.015, 1.066, 0.031);
        boxRun('steelDark', p - 0.055, p + 0.055, 0.0, 0.016, 0.062);

        const bx = [p - 0.038, p + 0.038];
        const bz = [-0.046, 0.046];
        for (let bi = 0; bi < 2; bi++) {
          for (let bj = 0; bj < 2; bj++) {
            const wx = alongX ? bx[bi] : fixedCoord + bz[bj];
            const wz = alongX ? fixedCoord + bz[bj] : bx[bi];
            railBoltMats.push(matTRS(wx, 0.022, wz, 0, 0, 0, 0.28, 0.24, 0.28));
          }
        }
      }

      // Smoky-turquoise tempered glass panels (frosted manifestation bands baked into glassTex!) + 4 clamps/bay
      for (let i = 0; i < bays; i++) {
        const g0 = s0 + i * bayL + 0.034;
        const g1 = s0 + (i + 1) * bayL - 0.034;
        if (g1 <= g0 + 0.05) continue;

        boxRun('glass', g0, g1, 0.10, 1.042, 0.010);

        const clampYs = [0.24, 0.90];
        const clampPs = [g0 + 0.012, g1 - 0.012];
        const rotY = alongX ? 0 : Math.PI * 0.5;
        for (let cy = 0; cy < 2; cy++) {
          for (let cp = 0; cp < 2; cp++) {
            const wx = alongX ? clampPs[cp] : fixedCoord;
            const wz = alongX ? fixedCoord : clampPs[cp];
            railClampMats.push(matTRS(wx, clampYs[cy], wz, 0, rotY, 0, 1, 1, 1));
          }
        }
      }
    }

    // Front cliff edge railings at z = 14.80 on all three platforms
    addRailingRun('x', 14.80, -13.48, -6.12, 1.84, true, true);
    addRailingRun('x', 14.80, -2.89, 2.89, 1.93, true, true);
    addRailingRun('x', 14.80, 6.12, 13.48, 1.84, true, true);

    // Outer channel railings at x = ±6.12 from rear end z = -16.00 to front corner z = 14.80
    addRailingRun('z', -6.12, -16.0, 14.80, 1.925, true, false);
    addRailingRun('z', 6.12, -16.0, 14.80, 1.925, true, false);

    // Inner channel railings at x = ±2.89 WITH BOARDING OPENINGS z = 8.05..9.95
    addRailingRun('z', -2.89, -16.0, 8.05, 2.004, true, false);
    addRailingRun('z', -2.89, 9.95, 14.80, 1.617, false, false);
    addRailingRun('z', 2.89, -16.0, 8.05, 2.004, true, false);
    addRailingRun('z', 2.89, 9.95, 14.80, 1.617, false, false);

    // Heavy Boarding Gate Portal Posts, Guide Tracks & Bi-Parting Sliding Gates at x = ±2.89, z = 8.05..9.95
    const gateLeaves = [];
    const gateSides = [-1, 1];

    for (let s = 0; s < gateSides.length; s++) {
      const sgn = gateSides[s];
      const gx = sgn * 2.89;
      const trackX = sgn * 2.815;

      const postZs = [8.00, 10.00];
      for (let p = 0; p < 2; p++) {
        const pz = postZs[p];
        railsCol.box('steel', gx - 0.045, gx + 0.045, 0.0, 1.10, pz - 0.055, pz + 0.055);
        railsCol.box('stainless', gx - 0.048, gx + 0.048, 1.10, RAIL_H, pz - 0.058, pz + 0.058);
        railsCol.box('steelDark', gx - 0.07, gx + 0.07, 0.0, 0.018, pz - 0.08, pz + 0.08);
        railsCol.box('vermilion', gx - 0.047, gx + 0.047, 1.03, 1.065, pz - 0.057, pz + 0.057);
        const ledX0 = sgn > 0 ? gx - 0.052 : gx + 0.042;
        const ledX1 = sgn > 0 ? gx - 0.042 : gx + 0.052;
        railsCol.box(sgn>0?'ledGate':'vermilion', ledX0, ledX1, 0.72, 0.98, pz - 0.016, pz + 0.016);
      }

      railsCol.box('stainless', trackX - 0.022, trackX + 0.022, 0.0, 0.004, 7.02, 10.98);
      railsCol.box('steelDark', trackX - 0.007, trackX + 0.007, 0.001, 0.0045, 7.02, 10.98);

      railsCol.box('steel', trackX - 0.016, trackX + 0.016, 1.07, 1.105, 7.02, 8.00);
      railsCol.box('steel', trackX - 0.016, trackX + 0.016, 1.07, 1.105, 10.00, 10.98);
      const brkZs = [7.06, 7.95, 10.05, 10.94];
      for (let b = 0; b < brkZs.length; b++) {
        const bx0 = Math.min(gx, trackX);
        const bx1 = Math.max(gx, trackX);
        railsCol.box('steelDark', bx0, bx1, 1.072, 1.102, brkZs[b] - 0.02, brkZs[b] + 0.02);
      }

      // Two compact low-draw-call bi-parting gate leaves per opening (4 meshes/leaf)
      const leafSpecs = [
        { z0: 8.05, z1: 8.995, dir: -1 },
        { z0: 9.005, z1: 9.95, dir: 1 }
      ];
      for (let li = 0; li < 2; li++) {
        const ls = leafSpecs[li];
        const wZ = ls.z1 - ls.z0;
        const baseZ = (ls.z0 + ls.z1) * 0.5;
        const hw = wZ * 0.5;

        const leafGroup = new THREE.Group();
        leafGroup.position.set(trackX, 0, baseZ);

        const lc = makeCollector(THREE);
        lc.box('steel', -0.016, 0.016, 0.022, 0.095, -hw, hw);
        lc.box('steel', -0.016, 0.016, 1.055, 1.092, -hw, hw);
        lc.box('steel', -0.016, 0.016, 0.095, 1.055, -hw, -hw + 0.042);
        lc.box('steel', -0.016, 0.016, 0.095, 1.055, hw - 0.042, hw);
        const sealZ = ls.dir < 0 ? hw : -hw;
        lc.box('steel', -0.012, 0.012, 0.03, 1.08, sealZ - 0.008, sealZ + 0.008);
        lc.box('steel', -0.012, 0.012, 0.004, 0.024, -hw + 0.08, -hw + 0.16);
        lc.box('steel', -0.012, 0.012, 0.004, 0.024, hw - 0.16, hw - 0.08);
        lc.box('wood', -0.022, 0.022, 1.092, RAIL_H, -hw, hw, 0.55, 0.55);
        lc.box('glass', -0.009, 0.009, 0.095, 1.055, -hw + 0.042, hw - 0.042);
        const tickZ = ls.dir < 0 ? hw - 0.14 : -hw + 0.14;
        lc.box('vermilion', -0.013, 0.013, 0.862, 0.898, tickZ - 0.055, tickZ + 0.055);

        lc.buildInto(leafGroup, mats, {
          glass: { cast: false, recv: true },
          vermilion: { cast: false, recv: true }
        });
        rails.add(leafGroup);
        gateLeaves.push({ group: leafGroup, baseZ: baseZ, dir: ls.dir });
      }
    }

    railsCol.buildInto(rails, mats, {
      glass: { cast: false, recv: true },
      ledWarm: { cast: false, recv: false },
      ledGate: { cast: false, recv: false }
    });

    const rBoltInst = makeInstanced(THREE, boltGeo, mats.stainless, railBoltMats, false, true, 'rail_bolts');
    if (rBoltInst) rails.add(rBoltInst);

    const clampGeo = new THREE.BoxGeometry(0.052, 0.064, 0.048);
    const rClampInst = makeInstanced(THREE, clampGeo, mats.stainless, railClampMats, false, true, 'rail_clamps');
    if (rClampInst) rails.add(rClampInst);

    // ==================== 4. UPDATE(OPEN, NIGHT) ====================
    const colClosed = new THREE.Color(0xdc3526);
    const colOpen = new THREE.Color(0x3ad889);
    const colCurr = new THREE.Color();

    function update(open, night) {
      const o = Math.max(0, Math.min(1, Number(open) || 0));
      const n = Math.max(0, Math.min(1, Number(night) || 0));

      const slideDist = o * 0.96;
      for (let i = 0; i < gateLeaves.length; i++) {
        const leaf = gateLeaves[i];
        leaf.group.position.z = leaf.baseZ + (leaf.group.position.x > 0 ? leaf.dir * slideDist : 0);
      }

      mats.ledWarm.emissiveIntensity = 0.04 + n * 4.4;
      mats.ledTrench.emissiveIntensity = 0.03 + n * 2.8;

      colCurr.copy(colClosed).lerp(colOpen, o);
      mats.ledGate.color.copy(colCurr);
      mats.ledGate.emissive.copy(colCurr);
      mats.ledGate.emissiveIntensity = 0.45 + o * 0.35 + n * 2.8;
    }

    update(0, 0);

    return { base, slab, rails, update };
  };
})();
