(function () {
  'use strict';

  window.makeRoute = function () {
    const stations = [
      { z: 9, y: 6.6 },
      { z: 20, y: 6.6 },
      { z: 82, y: -10 },
      { z: 162, y: -39 },
      { z: 236, y: -66 },
      { z: 294, y: -101.4 },
      { z: 300, y: -101.4 }
    ];
    const span = 291;
    const segments = [];
    let total = 0;

    function primitive(q) {
      return 0.5 * (q * Math.sqrt(1 + q * q) + Math.asinh(q));
    }

    for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i];
      const b = stations[i + 1];
      const dz = b.z - a.z;
      const slope = (b.y - a.y) / dz;
      const sag = i >= 1 && i <= 4 ? 0.033 * dz : 0;
      const q0 = slope - 4 * sag / dz;
      const qRate = 8 * sag / (dz * dz);
      const lengthScale = Math.sqrt(1 + slope * slope);
      const length = qRate === 0
        ? dz * lengthScale
        : (primitive(q0 + qRate * dz) - primitive(q0)) / qRate;
      segments.push({ z0: a.z, y0: a.y, dz, slope, sag, q0, qRate, lengthScale, s0: total, s1: total + length });
      total += length;
    }

    function clamp(value, low, high) {
      return Math.max(low, Math.min(high, value));
    }

    function localLength(segment, x) {
      return segment.qRate === 0
        ? x * segment.lengthScale
        : (primitive(segment.q0 + segment.qRate * x) - primitive(segment.q0)) / segment.qRate;
    }

    function segmentAtZ(z) {
      for (let i = 0; i < segments.length; i++) {
        if (z <= segments[i].z0 + segments[i].dz) return segments[i];
      }
      return segments[segments.length - 1];
    }

    function segmentAtDistance(s) {
      for (let i = 0; i < segments.length; i++) {
        if (s <= segments[i].s1) return segments[i];
      }
      return segments[segments.length - 1];
    }

    function sample(segment, z, s) {
      const x = z - segment.z0;
      const u = x / segment.dz;
      const y = segment.y0 + segment.slope * x - 4 * segment.sag * u * (1 - u);
      const angle = Math.atan(segment.q0 + segment.qRate * x);
      return { z, y, s, angle };
    }

    function distAtZ(z) {
      z = clamp(z, stations[0].z, stations[stations.length - 1].z);
      const segment = segmentAtZ(z);
      return clamp(segment.s0 + localLength(segment, z - segment.z0), 0, total);
    }

    function atZ(z) {
      z = clamp(z, stations[0].z, stations[stations.length - 1].z);
      const segment = segmentAtZ(z);
      return sample(segment, z, distAtZ(z));
    }

    function atDistance(s) {
      s = clamp(s, 0, total);
      const segment = segmentAtDistance(s);
      const target = s - segment.s0;
      let z;
      if (segment.qRate === 0) {
        z = segment.z0 + target / segment.lengthScale;
      } else {
        let low = 0;
        let high = segment.dz;
        for (let i = 0; i < 52; i++) {
          const middle = 0.5 * (low + high);
          if (localLength(segment, middle) < target) low = middle;
          else high = middle;
        }
        z = segment.z0 + 0.5 * (low + high);
      }
      z = clamp(z, segment.z0, segment.z0 + segment.dz);
      return sample(segment, z, s);
    }

    const profile = Array.from({ length: 161 }, function (_, i) {
      return atDistance(total * i / 160);
    });

    return { stations, span, total, atZ, atDistance, distAtZ, profile };
  };
})();
