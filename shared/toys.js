/* Neko's Advent — 3D toys + the Toy Box merry-go-round.
   Every sticker is a little toon-shaded 3D toy built from simple shapes (no image files).
   Toys.thumb(d)   → picture of toy d (data URL) for shelves and the "you got it!" screen, in the look she picked
   Toys.open({focus, entrance}) → opens the Toy Box; focus a toy to have it drop in and say hi. */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) { window.Toys = { ok: false }; return; }

  // ================================================================= materials & shape kit
  const grad = (() => { const t = new T.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
  const mats = {};
  const M = (c, basic) => mats[c + (basic ? 'b' : '')] || (mats[c + (basic ? 'b' : '')] = basic ? new T.MeshBasicMaterial({ color: c }) : new T.MeshToonMaterial({ color: c, gradientMap: grad }));
  const OUT = new T.ShaderMaterial({
    uniforms: { k: { value: 0.016 } }, side: T.BackSide,
    vertexShader: 'uniform float k; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vec3 n = normalize(mat3(modelMatrix) * normal); w.xyz += n * k; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.25,0.15,0.36,1.0); }',
  });
  const C = { skin: 0xffd9bd, pink: 0xff8cc0, hot: 0xff4f9a, lilac: 0xc9a8ff, purple: 0x8b5cf6, teal: 0x22c3b4, aqua: 0x7fdcf5, gold: 0xffc83d, dkgold: 0xf0a800, yellow: 0xffe066,
    white: 0xfbf8ff, red: 0xee3e4e, green: 0x34c178, dkgreen: 0x1f9256, brown: 0xa0643a, choc: 0x6e3b1e, black: 0x2c2238, gray: 0xb8b2c8, orange: 0xff9c3a, blue: 0x4f96ff,
    navy: 0x2f3d70, silver: 0xe4e7f0, cream: 0xfff0d8, peach: 0xffb59e };

  const geo = {};
  const G = (k, f) => geo[k] || (geo[k] = f());
  const sph = (r) => G('s' + r, () => new T.SphereGeometry(r, 28, 20));
  const cap = (r, l) => G('c' + r + l, () => new T.CapsuleGeometry(r, l, 8, 18));
  const cone = (r, h) => G('k' + r + h, () => new T.ConeGeometry(r, h, 28));
  const cyl = (a, b, h) => G('y' + a + b + h, () => new T.CylinderGeometry(a, b, h, 28));
  const tor = (R, t, arc = Math.PI * 2) => G('t' + R + t + arc, () => new T.TorusGeometry(R, t, 12, 48, arc));
  const extrude = (k, shape, depth, bevel) => G(k, () => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 24 }); g.center(); return g; });
  function rbox(w, h, d) {
    return G('b' + w + h + d, () => {
      const b = Math.min(w, h, d) * 0.22, iw = w - 2 * b, ih = h - 2 * b, r = Math.min(iw, ih) * 0.2, s = new T.Shape();
      s.moveTo(-iw / 2 + r, -ih / 2); s.lineTo(iw / 2 - r, -ih / 2); s.quadraticCurveTo(iw / 2, -ih / 2, iw / 2, -ih / 2 + r);
      s.lineTo(iw / 2, ih / 2 - r); s.quadraticCurveTo(iw / 2, ih / 2, iw / 2 - r, ih / 2); s.lineTo(-iw / 2 + r, ih / 2);
      s.quadraticCurveTo(-iw / 2, ih / 2, -iw / 2, ih / 2 - r); s.lineTo(-iw / 2, -ih / 2 + r); s.quadraticCurveTo(-iw / 2, -ih / 2, -iw / 2 + r, -ih / 2);
      const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4 }); g.center(); return g;
    });
  }
  function starShape(R, r, n = 5) {
    const s = new T.Shape();
    for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    return s;
  }
  function heartShape() {
    const s = new T.Shape(); s.moveTo(0, -0.36);
    s.bezierCurveTo(-0.16, -0.2, -0.46, -0.04, -0.43, 0.16); s.bezierCurveTo(-0.4, 0.36, -0.14, 0.42, 0, 0.24);
    s.bezierCurveTo(0.14, 0.42, 0.4, 0.36, 0.43, 0.16); s.bezierCurveTo(0.46, -0.04, 0.16, -0.2, 0, -0.36);
    return s;
  }

  // add a part: position p, options r (rotation), s (scale), line (outline on/off), basic (flat color), order
  function add(par, g, color, p, o = {}) {
    const m = new T.Mesh(g, M(color, o.basic));
    if (o.line !== false && !o.basic) m.add(new T.Mesh(g, OUT));
    if (p) m.position.set(p[0], p[1], p[2]);
    if (o.order) m.rotation.order = o.order;
    if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
    if (o.s != null) Array.isArray(o.s) ? m.scale.set(o.s[0], o.s[1], o.s[2]) : m.scale.setScalar(o.s);
    par.add(m); return m;
  }
  // cute face looking toward +z
  function face(g, x, y, z, k = 1, o = {}) {
    const gap = 0.1 * k;
    for (const s of [-1, 1]) {
      add(g, sph(0.046 * k), 0x2a1d3a, [x + s * gap, y, z], { s: [1, 1.25, 0.6], basic: true });
      add(g, sph(0.017 * k), 0xffffff, [x + s * gap + 0.014 * k, y + 0.024 * k, z + 0.025 * k], { basic: true });
      if (o.cheeks !== false) add(g, sph(0.04 * k), 0xff94b8, [x + s * (gap + 0.075 * k), y - 0.06 * k, z - 0.012 * k], { s: [1, 0.6, 0.4], basic: true });
    }
    if (o.smile !== false) add(g, tor(0.036 * k, 0.011 * k, Math.PI), 0x2a1d3a, [x, y - 0.055 * k, z + 0.004], { r: [0, 0, Math.PI], basic: true });
  }

  // ================================================================= body templates
  function chibi(o) {
    const g = new T.Group(), top = o.top, bottom = o.bottom ?? top, skin = o.skin ?? C.skin;
    const legs = [], arms = [];
    for (const s of [-1, 1]) {
      const leg = new T.Group(); leg.position.set(s * 0.09, 0.3, 0); g.add(leg);
      add(leg, cap(0.07, 0.16), bottom, [0, -0.13, 0]);
      add(leg, sph(0.08), o.shoes ?? C.black, [0, -0.25, 0.03], { s: [1, 0.65, 1.35] });
      legs.push(leg);
    }
    if (o.dress) add(g, cone(0.32, 0.44), top, [0, 0.43, 0]);
    else add(g, cyl(0.15, 0.19, 0.32), top, [0, 0.44, 0]);
    for (const s of [-1, 1]) {
      const arm = new T.Group(); arm.position.set(s * 0.15, 0.57, 0); g.add(arm);
      add(arm, cap(0.05, 0.16), o.sleeve ?? top, [0, -0.12, 0]);
      add(arm, sph(0.056), skin, [0, -0.25, 0]);
      arm.rotation.z = s * (o.armsUp ? 2.6 : 0.35);
      arms.push(arm);
    }
    add(g, sph(0.26), skin, [0, 0.84, 0]);
    if (o.hair != null) add(g, G('hair', () => new T.SphereGeometry(0.285, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55)), o.hair, [0, 0.85, -0.015], { r: [-0.4, 0, 0] });
    face(g, 0, 0.8, 0.232);
    g.userData = { legs, arms };
    return g;
  }

  function quad(o) {
    const wrap = new T.Group(), g = new T.Group(); wrap.add(g);
    g.rotation.y = -0.7; g.position.x = -0.03;
    const body = o.body, leg = o.leg ?? body;
    add(g, cap(0.19, 0.32), body, [0, 0.5, 0], { r: [0, 0, Math.PI / 2] });
    for (const [x, z] of [[0.2, 0.1], [0.2, -0.1], [-0.2, 0.1], [-0.2, -0.1]]) {
      add(g, cyl(0.06, 0.055, 0.36), leg, [x, 0.22, z]);
      add(g, cyl(0.066, 0.07, 0.07), o.hoof ?? C.gray, [x, 0.035, z]);
    }
    add(g, cap(0.1, 0.18), body, [0.27, 0.7, 0], { r: [0, 0, -0.55] });
    const head = new T.Group(); head.position.set(0.36, 0.9, 0.02); head.rotation.y = 0.97; g.add(head);
    add(head, sph(0.18), body, [0, 0, 0]);
    add(head, sph(0.11), o.snout ?? body, [0, -0.06, 0.14], { s: [1.05, 0.85, 1] });
    face(head, 0, 0.05, 0.155, 0.8, { smile: false });
    add(head, tor(0.03, 0.009, Math.PI), 0x2a1d3a, [0, -0.085, 0.245], { r: [0, 0, Math.PI], basic: true });
    if (o.dog) {
      add(head, sph(0.04), C.black, [0, -0.03, 0.25]);
      for (const s of [-1, 1]) add(head, sph(0.09), o.ear, [s * 0.17, 0.02, -0.01], { s: [0.45, 1, 0.8], r: [0, 0, s * 0.35] });
      add(g, cap(0.04, 0.16), body, [-0.34, 0.66, 0], { r: [0, 0, 0.7] });
    } else {
      for (const s of [-1, 1]) add(head, cone(0.05, 0.12), o.earColor ?? body, [s * 0.09, 0.18, -0.03], { r: [0, 0, -s * 0.3] });
      const mane = o.mane ?? [o.body];
      [[0.19, 0.74], [0.23, 0.86], [0.27, 0.98], [0.33, 1.07]].forEach(([x, y], i) => add(g, sph(0.075), mane[i % mane.length], [x - 0.05, y, 0]));
      [[-0.36, 0.58, 0.08], [-0.43, 0.48, 0.075], [-0.46, 0.36, 0.07]].forEach(([x, y, r], i) => add(g, sph(r), mane[(i + 1) % mane.length], [x, y, 0]));
    }
    if (o.horn) {
      add(head, cone(0.04, 0.24), C.gold, [0, 0.22, 0.08], { r: [0.45, 0, 0] });
      add(head, tor(0.032, 0.008), C.dkgold, [0, 0.17, 0.06], { r: [Math.PI / 2 + 0.45, 0, 0] });
    }
    if (o.antlers) for (const s of [-1, 1]) {
      add(head, cyl(0.02, 0.026, 0.22), C.cream, [s * 0.09, 0.26, -0.03], { r: [0, 0, -s * 0.35] });
      add(head, cyl(0.016, 0.02, 0.12), C.cream, [s * 0.15, 0.3, -0.03], { r: [0, 0, -s * 1.1] });
      add(head, cyl(0.016, 0.02, 0.1), C.cream, [s * 0.11, 0.37, -0.03], { r: [0, 0, s * 0.2] });
    }
    if (o.rednose) add(head, sph(0.045), C.red, [0, -0.04, 0.25]);
    g.userData.head = head;
    return { wrap, g, head };
  }

  // ================================================================= the 25 toys
  const BUILD = {
    1() { const g = new T.Group(); add(g, extrude('star', starShape(0.5, 0.23), 0.12, 0.05), C.yellow, [0, 0.6, 0]); face(g, 0, 0.62, 0.16); return g; },
    2() { // mermaid
      const g = new T.Group();
      [[0, 0.42, 0.17], [0.05, 0.27, 0.14], [0.12, 0.15, 0.11]].forEach(([x, y, r]) => add(g, sph(r), C.teal, [x, y, 0]));
      for (const s of [-1, 1]) add(g, cone(0.09, 0.22), C.aqua, [0.2 + s * 0.06, 0.07, 0], { r: [0, 0, -Math.PI / 2 - s * 0.6], s: [1, 1, 0.45] });
      add(g, cyl(0.12, 0.15, 0.22), C.skin, [0, 0.62, 0]);
      for (const s of [-1, 1]) add(g, sph(0.06), C.purple, [s * 0.06, 0.67, 0.1], { s: [1, 0.8, 0.6] });
      add(g, cap(0.17, 0.4), C.hot, [0, 0.72, -0.13], { s: [1.1, 1, 0.6] });
      for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * 0.13, 0.7, 0); a.rotation.z = s * 0.5; g.add(a); add(a, cap(0.045, 0.15), C.skin, [0, -0.11, 0]); }
      add(g, sph(0.25), C.skin, [0, 0.95, 0]);
      add(g, G('hair', () => new T.SphereGeometry(0.285, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55)), C.hot, [0, 0.96, -0.015], { r: [-0.4, 0, 0] });
      add(g, extrude('star-s', starShape(0.07, 0.035), 0.02, 0.01), C.yellow, [0.16, 1.12, 0.12], { r: [0, 0.4, 0.3] });
      face(g, 0, 0.91, 0.222);
      return g;
    },
    3() { const q = quad({ body: C.white, snout: 0xfff4fb, mane: [C.pink, C.lilac, C.aqua, C.yellow], horn: true, hoof: C.lilac }); return q.wrap; },
    4() { // taekwondo kid, side kick
      const g = chibi({ top: C.white, bottom: C.white, hair: C.black, shoes: C.skin });
      add(g, tor(0.165, 0.026), C.black, [0, 0.36, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, rbox(0.05, 0.14, 0.03), C.black, [0.07, 0.29, 0.17], { r: [0, 0, 0.3] });
      g.userData.legs[1].rotation.z = 1.25;
      g.userData.arms[0].rotation.z = -1.9; g.userData.arms[1].rotation.z = 0.9;
      g.position.x = -0.06;
      return g;
    },
    5() { // Sinterklaas's horse
      const q = quad({ body: 0xf4f2f8, snout: 0xe8e4ef, mane: [0xc9c3d6, 0xb4adc4], hoof: 0x7d7590 });
      add(q.g, rbox(0.38, 0.06, 0.44), C.red, [0, 0.69, 0]);
      add(q.g, rbox(0.42, 0.03, 0.48), C.gold, [0, 0.66, 0]);
      return q.wrap;
    },
    6() { // chocolate letter N
      const g = new T.Group();
      add(g, rbox(0.17, 0.78, 0.15), C.choc, [-0.23, 0.45, 0]); add(g, rbox(0.17, 0.78, 0.15), C.choc, [0.23, 0.45, 0]);
      add(g, rbox(0.17, 0.9, 0.15), 0x7a4424, [0, 0.45, 0], { r: [0, 0, 0.53] });
      face(g, 0, 0.47, 0.09, 0.75);
      return g;
    },
    7() { // dancer
      const g = chibi({ top: C.red, dress: true, armsUp: true, hair: 0x5a3020, shoes: C.red });
      add(g, sph(0.1), 0x5a3020, [0, 1.13, -0.05]);
      add(g, sph(0.05), C.pink, [0.13, 1.06, 0.12]);
      return g;
    },
    8() { // rescue pup
      const q = quad({ body: 0xdba46a, snout: C.cream, dog: true, ear: 0x9b5e34, leg: 0xdba46a, hoof: 0xc58d55 });
      add(q.g, tor(0.105, 0.03), C.blue, [0.29, 0.74, 0], { order: 'ZXY', r: [Math.PI / 2, 0, -0.55] });
      add(q.g, cyl(0.055, 0.055, 0.02), C.gold, [0.36, 0.67, 0.08], { r: [Math.PI / 2, 0, 0] });
      return q.wrap;
    },
    9() { const g = new T.Group(); add(g, extrude('heart', heartShape(), 0.14, 0.06), C.hot, [0, 0.52, 0]); face(g, 0, 0.56, 0.17); return g; },
    10() { // balloon
      const g = new T.Group();
      add(g, sph(0.3), C.pink, [0, 0.8, 0], { s: [1, 1.15, 1] });
      add(g, cone(0.06, 0.08), C.pink, [0, 0.43, 0], { r: [Math.PI, 0, 0] });
      add(g, cyl(0.006, 0.006, 0.4), C.white, [0, 0.2, 0], { line: false });
      add(g, sph(0.06), 0xffffff, [-0.13, 0.97, 0.21], { s: [0.7, 1.2, 0.4], basic: true });
      face(g, 0, 0.8, 0.27);
      return g;
    },
    11() { // kitty
      const g = new T.Group(), fur = 0xd9c8ea;
      add(g, sph(0.24), fur, [0, 0.26, 0], { s: [1, 1.05, 0.95] });
      for (const s of [-1, 1]) add(g, sph(0.07), fur, [s * 0.1, 0.06, 0.17], { s: [1, 0.7, 1.2] });
      add(g, tor(0.13, 0.04, Math.PI * 1.1), fur, [0.2, 0.3, -0.16], { r: [0, -0.5, -0.9] });
      for (const s of [-1, 1]) { add(g, cap(0.05, 0.16), fur, [s * 0.075, 0.25, 0.2], { r: [0.15, 0, s * 0.08] }); add(g, sph(0.055), 0xf3ecfa, [s * 0.08, 0.13, 0.23], { s: [1, 0.8, 1.1] }); }
      add(g, sph(0.23), fur, [0, 0.62, 0]);
      for (const s of [-1, 1]) { add(g, cone(0.08, 0.15), fur, [s * 0.13, 0.82, 0], { r: [0, 0, -s * 0.35] }); add(g, cone(0.045, 0.08), C.pink, [s * 0.13, 0.8, 0.04], { r: [0, 0, -s * 0.35], line: false }); }
      face(g, 0, 0.6, 0.205);
      add(g, sph(0.025), C.hot, [0, 0.565, 0.225], { basic: true });
      for (const s of [-1, 1]) for (const t of [-0.08, 0.08]) add(g, cyl(0.004, 0.004, 0.15), 0x6b5a80, [s * 0.15, 0.56, 0.19], { r: [0, 0, Math.PI / 2 + s * t], basic: true });
      for (const s of [-1, 1]) add(g, sph(0.05), C.hot, [0.17 + s * 0.05, 0.8, 0.06], { s: [1, 0.8, 0.6] });
      return g;
    },
    12() { // elf
      const g = chibi({ top: C.green, bottom: C.red, hair: 0xc8743a, shoes: C.green });
      add(g, cone(0.2, 0.42), C.green, [0, 1.2, -0.02], { r: [0, 0, -0.35] });
      add(g, tor(0.19, 0.035), C.red, [0, 1.0, -0.01], { r: [Math.PI / 2, 0, 0] });
      add(g, sph(0.05), C.gold, [0.08, 1.41, -0.02]);
      for (const s of [-1, 1]) add(g, cone(0.05, 0.14), C.skin, [s * 0.27, 0.86, 0], { r: [0, 0, -s * 1.3] });
      add(g, tor(0.165, 0.026), C.gold, [0, 0.33, 0], { r: [Math.PI / 2, 0, 0] });
      return g;
    },
    13() { // gold medal
      const g = new T.Group();
      add(g, rbox(0.14, 0.56, 0.03), C.red, [-0.09, 0.84, -0.03], { r: [0, 0, -0.32] });
      add(g, rbox(0.14, 0.56, 0.03), C.blue, [0.09, 0.84, -0.03], { r: [0, 0, 0.32] });
      add(g, cyl(0.27, 0.27, 0.07), C.gold, [0, 0.4, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, tor(0.22, 0.015), C.dkgold, [0, 0.4, 0.04]);
      add(g, extrude('star-m', starShape(0.15, 0.07), 0.03, 0.015), C.dkgold, [0, 0.4, 0.055]);
      return g;
    },
    14() { // snowman
      const g = new T.Group();
      add(g, sph(0.3), C.white, [0, 0.3, 0]); add(g, sph(0.22), C.white, [0, 0.71, 0]); add(g, sph(0.17), C.white, [0, 1.01, 0]);
      face(g, 0, 1.03, 0.15, 0.75, { smile: false });
      add(g, cone(0.035, 0.16), C.orange, [0, 0.98, 0.22], { r: [Math.PI / 2, 0, 0] });
      [0.76, 0.66].forEach((y) => add(g, sph(0.03), C.black, [0, y, 0.21]));
      add(g, tor(0.16, 0.045), C.red, [0, 0.87, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, rbox(0.08, 0.2, 0.04), C.red, [0.1, 0.78, 0.15], { r: [0, 0, 0.2] });
      add(g, cyl(0.17, 0.17, 0.025), C.black, [0, 1.16, 0]); add(g, cyl(0.11, 0.11, 0.17), C.black, [0, 1.25, 0]);
      add(g, cyl(0.113, 0.113, 0.035), C.red, [0, 1.19, 0], { line: false });
      for (const s of [-1, 1]) add(g, cyl(0.014, 0.018, 0.3), C.brown, [s * 0.3, 0.8, 0], { r: [0, 0, -s * 1.0] });
      return g;
    },
    15() { // rainbow
      const g = new T.Group();
      [C.red, C.orange, C.yellow, C.green, C.blue, C.purple].forEach((c, i) => add(g, tor(0.5 - i * 0.066, 0.036, Math.PI), c, [0, 0.14, 0]));
      for (const s of [-1, 1]) { add(g, sph(0.13), C.white, [s * 0.46, 0.14, 0.02]); add(g, sph(0.1), C.white, [s * 0.46 + 0.11, 0.1, 0.02]); add(g, sph(0.1), C.white, [s * 0.46 - 0.11, 0.1, 0.02]); face(g, s * 0.46, 0.15, 0.14, 0.55); }
      return g;
    },
    16() { // scallop shell + pearl
      const g = new T.Group();
      for (let i = 0; i < 7; i++) {
        const a = -0.95 + i * 0.317;
        add(g, cap(0.075, 0.38), i % 2 ? C.peach : 0xffcfbd, [Math.sin(a) * 0.27, 0.14 + Math.cos(a) * 0.27, 0], { r: [0, 0, -a], s: [1, 1, 0.5] });
      }
      add(g, sph(0.1), C.peach, [0, 0.12, 0], { s: [1.5, 0.8, 0.8] });
      add(g, sph(0.08), 0xfdf6ff, [0, 0.16, 0.14]);
      face(g, 0, 0.44, 0.045, 0.75);
      return g;
    },
    17() { // golden microphone
      const g = new T.Group(), m = new T.Group(); m.rotation.z = -0.28; g.add(m);
      add(m, cyl(0.055, 0.04, 0.44), C.purple, [0, 0.3, 0]);
      add(m, cyl(0.078, 0.066, 0.07), C.gold, [0, 0.54, 0]);
      add(m, sph(0.15), C.gold, [0, 0.67, 0]);
      for (let i = 0; i < 3; i++) add(m, tor(0.151, 0.006), C.dkgold, [0, 0.67, 0], { r: [0, (i * Math.PI) / 3, 0], basic: true });
      add(m, tor(0.151, 0.006), C.dkgold, [0, 0.67, 0], { r: [Math.PI / 2, 0, 0], basic: true });
      add(g, extrude('star-s', starShape(0.07, 0.035), 0.02, 0.01), C.yellow, [0.3, 0.86, 0]);
      add(g, extrude('star-s', starShape(0.07, 0.035), 0.02, 0.01), C.pink, [-0.22, 0.72, 0.05], { s: 0.7 });
      return g;
    },
    18() { // christmas tree
      const g = new T.Group();
      add(g, cyl(0.07, 0.08, 0.16), C.brown, [0, 0.08, 0]);
      const tiers = [[0.45, 0.42, 0.37], [0.36, 0.38, 0.66], [0.26, 0.34, 0.92]];
      tiers.forEach(([r, h, y], i) => add(g, cone(r, h), i % 2 ? C.dkgreen : C.green, [0, y, 0]));
      const orn = [[0.3, 0.6, C.red], [0.3, -0.5, C.gold], [0.58, 0.3, C.blue], [0.6, -0.7, C.hot], [0.84, 0.1, C.yellow]];
      orn.forEach(([y, a, c]) => {
        const t = tiers.find(([, h, cy]) => y >= cy - h / 2 && y <= cy + h / 2) || tiers[0];
        const r = t[0] * (1 - (y - (t[2] - t[1] / 2)) / t[1]) + 0.02;
        add(g, sph(0.045), c, [Math.sin(a) * r, y, Math.cos(a) * r]);
      });
      add(g, extrude('star-t', starShape(0.12, 0.055), 0.04, 0.02), C.yellow, [0, 1.16, 0]);
      face(g, 0, 0.62, 0.235, 0.8);
      return g;
    },
    19() { // penguin
      const g = new T.Group();
      add(g, sph(0.3), C.navy, [0, 0.4, 0], { s: [1, 1.25, 0.95] });
      add(g, sph(0.25), C.white, [0, 0.34, 0.13], { s: [0.85, 1.05, 0.7] });
      face(g, 0, 0.62, 0.245, 1, { smile: false });
      add(g, cone(0.06, 0.13), C.orange, [0, 0.54, 0.3], { r: [2.0, 0, 0] });
      for (const s of [-1, 1]) { add(g, sph(0.07), C.orange, [s * 0.1, 0.04, 0.12], { s: [1.2, 0.5, 1.6] }); add(g, sph(0.1), C.navy, [s * 0.3, 0.42, 0], { s: [0.4, 1.2, 0.8], r: [0, 0, s * 0.3] }); }
      add(g, G('beanie', () => new T.SphereGeometry(0.26, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42)), C.red, [0, 0.6, -0.01], { r: [-0.25, 0, 0] });
      add(g, sph(0.065), C.white, [0, 0.87, -0.04]);
      return g;
    },
    20() { // snowflake
      const g = new T.Group(), f = new T.Group(); f.position.y = 0.62; g.add(f);
      for (let k = 0; k < 6; k++) {
        const arm = new T.Group(); arm.rotation.z = (k * Math.PI) / 3; f.add(arm);
        add(arm, rbox(0.07, 0.42, 0.07), 0xbfeaff, [0, 0.3, 0]);
        for (const s of [-1, 1]) add(arm, rbox(0.05, 0.15, 0.05), 0xd9f4ff, [s * 0.07, 0.38, 0], { r: [0, 0, -s * 0.8] });
        add(arm, sph(0.04), C.white, [0, 0.52, 0]);
      }
      add(f, sph(0.13), C.aqua, [0, 0, 0]);
      face(f, 0, 0.01, 0.115, 0.75);
      return g;
    },
    21() { // carousel pony
      const g = new T.Group();
      add(g, cyl(0.26, 0.29, 0.07), C.pink, [0, 0.035, 0]);
      add(g, cyl(0.022, 0.022, 1.3), C.gold, [0, 0.68, 0]);
      add(g, sph(0.05), C.gold, [0, 1.35, 0]);
      const q = quad({ body: 0xffe3f1, snout: 0xffd0e6, mane: [C.lilac, C.aqua], hoof: C.gold });
      add(q.g, rbox(0.3, 0.06, 0.42), C.purple, [0, 0.69, 0]);
      q.wrap.scale.setScalar(0.78); q.wrap.position.y = 0.22; g.add(q.wrap);
      return g;
    },
    22() { const q = quad({ body: 0xb5783f, snout: 0xe8c9a0, mane: [0x8d5a2b], antlers: true, rednose: true, hoof: 0x5a3a20 }); return q.wrap; },
    23() { // cookie
      const g = new T.Group();
      for (const s of [-1, 1]) {
        add(g, cap(0.045, 0.12), C.choc, [s * 0.13, 0.1, 0]);
        add(g, cap(0.035, 0.14), C.choc, [s * 0.42, 0.56, 0], { r: [0, 0, s * 1.1] });
      }
      add(g, cyl(0.34, 0.34, 0.12), 0xe0a050, [0, 0.52, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, tor(0.32, 0.06), 0xc9843a, [0, 0.52, 0]);
      for (const [x, y] of [[-0.19, 0.68], [0.18, 0.7], [-0.23, 0.42], [0.22, 0.38], [0.02, 0.8], [-0.04, 0.27]]) add(g, sph(0.04), C.choc, [x, y, 0.06], { s: [1, 1, 0.6] });
      face(g, 0, 0.52, 0.07);
      return g;
    },
    24() { // Santa
      const g = chibi({ top: C.red, bottom: C.red });
      add(g, tor(0.19, 0.035), C.white, [0, 0.29, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, tor(0.17, 0.028), C.black, [0, 0.4, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, rbox(0.09, 0.07, 0.03), C.gold, [0, 0.4, 0.18]);
      add(g, sph(0.2), C.white, [0, 0.6, 0.12], { s: [1.05, 0.85, 0.6] });
      for (const s of [-1, 1]) add(g, sph(0.05), C.white, [s * 0.05, 0.73, 0.22], { s: [1.3, 0.7, 0.7] });
      add(g, cone(0.23, 0.4), C.red, [0.03, 1.17, -0.01], { r: [0, 0, -0.18] });
      add(g, tor(0.24, 0.05), C.white, [0, 0.98, -0.01], { r: [Math.PI / 2, 0, 0] });
      add(g, sph(0.07), C.white, [0.068, 1.37, -0.01]);
      return g;
    },
    25() { return gift(C.red, 0xd92c3c, C.gold, true); },
  };
  function gift(box, lid, ribbon, withFace) {
    const g = new T.Group();
    add(g, rbox(0.56, 0.4, 0.56), box, [0, 0.2, 0]);
    add(g, rbox(0.57, 0.41, 0.1), ribbon, [0, 0.2, 0], { line: false });
    add(g, rbox(0.63, 0.12, 0.63), lid, [0, 0.45, 0]);
    add(g, rbox(0.64, 0.13, 0.11), ribbon, [0, 0.45, 0], { line: false });
    add(g, rbox(0.11, 0.13, 0.64), ribbon, [0, 0.45, 0], { line: false });
    for (const s of [-1, 1]) add(g, tor(0.09, 0.035), ribbon, [s * 0.08, 0.57, 0], { r: [0, Math.PI / 2, s * 0.6] });
    add(g, sph(0.05), ribbon, [0, 0.55, 0]);
    if (withFace) face(g, 0, 0.21, 0.285, 1.1);
    return g;
  }
  const lights = (scene) => {
    scene.add(new T.HemisphereLight(0xffffff, 0xd8c8ff, 1.6));
    const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 5); scene.add(sun);
  };

  // ================================================================= looks, places and songs she can pick
  // Each look is a full set of 25 toy builders. Classic is the original set; more are added with Toys.addLook().
  const LOOKS = { classic: { label: 'Classic', build: BUILD } };
  const LOOK_SAMPLE = 3; // the unicorn shows off each look in the picker
  const PREFS_KEY = 'neko-toybox';
  const prefs = { place: 'carousel', look: 'classic', song: 'jingle' };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY)) || {}); } catch (e) { /* first visit */ }
  const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
  const lookKey = (k) => (LOOKS[k] ? k : 'classic');
  function makeToy(d, look = prefs.look) {
    const b = LOOKS[lookKey(look)].build;
    return b[d] ? b[d]() : gift(C.lilac, C.lilac, C.white);
  }
  const addLook = (key, look) => { LOOKS[key] = look; };

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  // "E5/1.5" = the note E in octave 5 for 1.5 beats; "R/1" = rest
  const tune = (s, shift = 0) => s.trim().split(/\s+/).map((n) => {
    const [p, b] = n.split('/');
    if (p === 'R') return [0, parseFloat(b)];
    const m = p.match(/^([A-G])([#b]?)(\d)$/);
    const midi = 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + shift;
    return [440 * Math.pow(2, (midi - 69) / 12), parseFloat(b)];
  });
  const NOTE = { C: 523, D: 587, E: 659, F: 698, G: 784, A: 880 };
  const SONGS = {
    jingle: { name: 'Jingle Bells', icon: '🔔', beat: 0.36,
      notes: 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2'.split(' ').map((s) => [NOTE[s[0]], parseFloat(s.slice(1))]) },
    wish: { name: 'We Wish You a Merry Christmas', icon: '🎅', beat: 0.4,
      notes: tune('G4/1 C5/1 C5/.5 D5/.5 C5/.5 B4/.5 A4/1 A4/1 A4/1 D5/1 D5/.5 E5/.5 D5/.5 C5/.5 B4/1 G4/1 G4/1 E5/1 E5/.5 F5/.5 E5/.5 D5/.5 C5/1 A4/1 G4/.5 G4/.5 A4/1 D5/1 B4/1 C5/3') },
    deck: { name: 'Deck the Halls', icon: '🎄', beat: 0.32,
      notes: tune(`G5/1.5 F5/.5 E5/1 D5/1 C5/1 D5/1 E5/1 C5/1 D5/.5 E5/.5 F5/.5 D5/.5 E5/1.5 D5/.5 C5/1 B4/1 C5/2
        G5/1.5 F5/.5 E5/1 D5/1 C5/1 D5/1 E5/1 C5/1 D5/.5 E5/.5 F5/.5 D5/.5 E5/1.5 D5/.5 C5/1 B4/1 C5/2
        G5/1.5 F5/.5 E5/1 D5/1 C5/1 D5/1 E5/1 C5/1 A5/.5 A5/.5 A5/.5 A5/.5 G5/1.5 F5/.5 E5/1 D5/1 C5/2`) },
    twinkle: { name: 'Twinkle Twinkle Little Star', icon: '⭐', beat: 0.42,
      notes: tune(`C5/1 C5/1 G5/1 G5/1 A5/1 A5/1 G5/2 F5/1 F5/1 E5/1 E5/1 D5/1 D5/1 C5/2
        G5/1 G5/1 F5/1 F5/1 E5/1 E5/1 D5/2 G5/1 G5/1 F5/1 F5/1 E5/1 E5/1 D5/2
        C5/1 C5/1 G5/1 G5/1 A5/1 A5/1 G5/2 F5/1 F5/1 E5/1 E5/1 D5/1 D5/1 C5/2`) },
    silent: { name: 'Silent Night', icon: '🌙', beat: 0.24, // beats are eighth notes (6/8)
      notes: tune(`G4/3 A4/1 G4/2 E4/6 G4/3 A4/1 G4/2 E4/6 D5/4 D5/2 B4/6 C5/4 C5/2 G4/6
        A4/4 A4/2 C5/3 B4/1 A4/2 G4/3 A4/1 G4/2 E4/6 A4/4 A4/2 C5/3 B4/1 A4/2 G4/3 A4/1 G4/2 E4/6
        D5/4 D5/2 F5/3 D5/1 B4/2 C5/6 E5/6 C5/3 G4/1 E4/2 G4/3 F4/1 D4/2 C4/12`, 5) },
  };

  // ================================================================= sticker pictures
  const thumbs = {};
  let tr, tscene, tcam;
  function thumb(d, look = prefs.look) {
    const key = lookKey(look) + ':' + d;
    if (key in thumbs) return thumbs[key];
    try {
      if (!tr) {
        tr = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        tr.setSize(256, 256, false); tr.setClearColor(0x000000, 0);
        tscene = new T.Scene(); lights(tscene);
        tcam = new T.PerspectiveCamera(30, 1, 0.1, 50);
      }
      const toy = makeToy(d, look); toy.rotation.y = 0.25; tscene.add(toy);
      const box = new T.Box3().setFromObject(toy), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
      const dist = (Math.max(size.x, size.y) / 2 / Math.tan((15 * Math.PI) / 180)) * 1.12;
      tcam.position.set(c.x, c.y + dist * 0.12, c.z + dist); tcam.lookAt(c);
      tr.render(tscene, tcam);
      thumbs[key] = tr.domElement.toDataURL('image/png');
      tscene.remove(toy);
    } catch (e) { thumbs[key] = null; }
    return thumbs[key];
  }


  // ================================================================= toy box
  const N = 25, R = 4.2;
  let built = false, ui, renderer, scene, camera, world, dim, snow, raf = 0, clock;
  let mode = 'browse', focused = null, busy = false, musicOn = true, musicTimer = 0;
  const slots = [], tweens = [], bursts = [], places = {};
  const P = () => window.ADVENT_PHRASES;
  const easeBack = (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
  const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function tween(dur, fn, done) { tweens.push({ t: 0, dur, fn, done }); }
  const hfovTan = (aspect) => Math.tan((camera.fov * Math.PI) / 360) * aspect;

  function labelTexture(text) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill();
    x.lineWidth = 8; x.strokeStyle = '#c9a8ff'; x.stroke();
    x.fillStyle = '#6b3fa0'; x.font = 'bold 64px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 68);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  let dotTex;
  function dotTexture() {
    if (dotTex) return dotTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (dotTex = new T.CanvasTexture(c));
  }

  // The places she can pick. Each build() returns the scene plus how it moves:
  // cam(aspect) sets up the camera · drag(dx) answers a swipe · update(t, dt) runs every frame ·
  // aim(d, quick, done) brings toy d into view, then calls done().
  const PLACES = {
    carousel: { icon: '🎠', label: 'Merry-go-round', build: buildCarousel },
    village: { icon: '⛄', label: 'Snow village', build: buildWander },
    street: { icon: '🛷', label: 'Snowy street', build: buildStreet },
    hill: { icon: '🏔️', label: 'Snowy hill', build: buildHill },
  };

  // ---------------------------------------------------------------- place: merry-go-round
  function buildCarousel() {
    const group = new T.Group(), anchors = [];
    add(group, cyl(R + 0.9, R + 1.0, 0.36), C.pink, [0, -0.2, 0]);
    add(group, cyl(R + 0.75, R + 0.75, 0.05), 0xfff0f7, [0, 0.0, 0], { line: false });
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; add(group, sph(0.13), i % 2 ? C.gold : C.white, [Math.sin(a) * (R + 0.98), -0.2, Math.cos(a) * (R + 0.98)], { line: false }); }
    for (let i = 0; i < 12; i++) add(group, cyl(0.42, 0.42, 0.42), i % 2 ? C.hot : C.white, [0, 0.21 + i * 0.42, 0], { line: false });
    const canopy = new T.Group(); canopy.position.y = 5.2; group.add(canopy);
    for (let i = 0; i < 16; i++) {
      const wedge = new T.ConeGeometry(R + 1.2, 1.6, 2, 1, true, (i * Math.PI * 2) / 16, (Math.PI * 2) / 16);
      const m = new T.Mesh(wedge, M(i % 2 ? C.hot : C.white)); m.material.side = T.DoubleSide; canopy.add(m);
    }
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; add(canopy, sph(0.22), i % 2 ? C.lilac : C.aqua, [Math.sin(a) * (R + 1.15), -0.8, Math.cos(a) * (R + 1.15)], { line: false }); }
    add(canopy, extrude('star-top', starShape(0.45, 0.2), 0.15, 0.06), C.yellow, [0, 1.25, 0]);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const slot = new T.Group(); slot.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); slot.rotation.y = a; group.add(slot);
      add(slot, cyl(0.018, 0.018, 5.2), C.gold, [0, 2.6, -0.42], { line: false });
      add(slot, cyl(0.36, 0.4, 0.14), [C.lilac, C.aqua, C.pink, C.yellow][i % 4], [0, 0.07, 0]);
      const anchor = new T.Group(); anchor.position.y = 0.14; slot.add(anchor); anchors.push(anchor);
    }
    let rot = 0, vel = 0, holdUntil = 0;
    return {
      group, anchors, base: 0.14, back: '⬅ Back to the merry-go-round',
      hint: '👆 Swipe to spin · tap a toy!', hello: () => P().toyBoxHello,
      cam(aspect) {
        // keep about 5 toys across the screen, whatever the shape of the screen
        const dist = Math.max(4.6, 2.7 / hfovTan(aspect));
        camera.position.set(0, 1.4 + dist * 0.18, R + dist);
        camera.lookAt(0, 0.85 + Math.max(0, 1 - aspect) * 2.2, R - 0.6); // tall screens: aim higher so the whole merry-go-round is centered
      },
      drag(dx) { rot += dx * 0.006; vel = dx * 0.006; },
      stop() { vel = 0; },
      update(t) {
        if (mode === 'browse' && !busy) { vel *= 0.94; rot += vel + (Math.abs(vel) < 0.002 && t > holdUntil && !calm() ? 0.0025 : 0); }
        group.rotation.y = rot;
        const bob = calm() ? 0 : 0.12;
        slots.forEach((sl, i) => { sl.anchor.position.y = 0.14 + (bob * (Math.sin(t * 1.7 + i * 0.9) + 1)) / 2; });
      },
      aim(d, quick, done) {
        const target = -((d - 1) / N) * Math.PI * 2, from = quick ? target : target + 1.6; // a quick spin-in so she sees it travel round
        rot = from; vel = 0; group.rotation.y = rot;
        tween(quick ? 0.25 : 1.2, (p) => { rot = from + (target - from) * easeInOut(p); }, () => {
          rot = target; group.rotation.y = rot; group.updateMatrixWorld(true);
          holdUntil = clock.elapsedTime + 5; // stay put for a moment so the chosen toy stays in front
          done();
        });
      },
    };
  }

  // ---------------------------------------------------------------- snowy scenery shared by the village places
  function house(wall, trim, k, smoke) {
    const h = new T.Group(), W = 2.2, H = 1.6, D = 1.8, half = W / 2 + 0.3, rise = 1.0, ang = Math.atan2(rise, half), len = Math.hypot(half, rise);
    add(h, rbox(W, H, D), wall, [0, H / 2, 0]);
    const apex = (rise * (W / 2)) / half, gable = new T.Shape();
    gable.moveTo(-W / 2, 0); gable.lineTo(W / 2, 0); gable.lineTo(0, apex); gable.lineTo(-W / 2, 0);
    add(h, extrude('gable', gable, D - 0.12, 0.02), wall, [0, H + apex / 2 - 0.02, 0]);
    for (const s of [-1, 1]) {
      add(h, rbox(len + 0.12, 0.16, D + 0.4), trim, [(s * half) / 2, H + rise / 2 + 0.04, 0], { r: [0, 0, -s * ang] });
      add(h, rbox(len + 0.1, 0.14, D + 0.46), C.white, [(s * half) / 2 + s * Math.sin(ang) * 0.13, H + rise / 2 + 0.04 + Math.cos(ang) * 0.13, 0], { r: [0, 0, -s * ang] });
    }
    add(h, rbox(0.3, 0.75, 0.3), 0xc0605a, [0.55, H + 0.75, -0.25]);
    add(h, rbox(0.38, 0.12, 0.38), C.white, [0.55, H + 1.15, -0.25]);
    for (let i = 0; i < 3; i++) { const m = add(h, sph(0.13), 0xf4f1ff, [0.55, H + 1.3, -0.25], { basic: true }); smoke.push({ m, k: i / 3, x: 0.55, y: H + 1.3 }); }
    add(h, rbox(0.55, 0.85, 0.1), C.choc, [0, 0.43, D / 2 + 0.02]);
    add(h, sph(0.04), C.gold, [0.17, 0.42, D / 2 + 0.09], { line: false });
    add(h, tor(0.14, 0.045), C.dkgreen, [0, 0.66, D / 2 + 0.1]);
    add(h, sph(0.045), C.red, [0, 0.53, D / 2 + 0.13], { line: false });
    for (const s of [-1, 1]) {
      add(h, rbox(0.46, 0.46, 0.06), 0xffe29a, [s * 0.68, 0.95, D / 2 + 0.01], { basic: true });
      add(h, rbox(0.46, 0.05, 0.04), C.white, [s * 0.68, 0.95, D / 2 + 0.05], { line: false });
      add(h, rbox(0.05, 0.46, 0.04), C.white, [s * 0.68, 0.95, D / 2 + 0.05], { line: false });
      add(h, rbox(0.56, 0.08, 0.14), C.white, [s * 0.68, 0.7, D / 2 + 0.06], { line: false });
    }
    add(h, sph(0.12), 0xffe29a, [0, H + 0.42, D / 2 - 0.04], { basic: true, s: [1, 1, 0.4] });
    h.scale.setScalar(k);
    return h;
  }
  const HOUSE_COLS = [[0xffc8dd, C.hot], [0xc9f0e6, C.teal], [0xfff0b8, C.orange], [0xd9ccff, C.purple], [0xffd6c2, C.red], [0xc8e4ff, C.blue]];
  function smokeTick(smoke, t) {
    for (const s of smoke) {
      const p = (t * 0.25 + s.k) % 1;
      s.m.position.set(s.x + Math.sin(p * 5) * 0.12, s.y + p * 1.3, -0.25);
      s.m.scale.setScalar(0.6 + p * 1.6);
    }
  }
  function pine(k) {
    const g = new T.Group();
    add(g, cyl(0.12, 0.14, 0.4), C.brown, [0, 0.2, 0]);
    [[0.9, 1.0, 0.8], [0.7, 0.9, 1.4], [0.48, 0.8, 1.95]].forEach(([r, h, y]) => {
      add(g, cone(r, h), C.dkgreen, [0, y, 0]);
      add(g, cone(r * 0.52, h * 0.45), C.white, [0, y + h * 0.28, 0], { line: false });
    });
    g.scale.setScalar(k); return g;
  }
  function lamp() {
    const g = new T.Group();
    add(g, cyl(0.05, 0.07, 1.8), C.navy, [0, 0.9, 0]);
    add(g, cyl(0.15, 0.11, 0.08), C.navy, [0, 1.84, 0]);
    add(g, sph(0.15), 0xfff1b0, [0, 2.0, 0], { basic: true });
    add(g, cone(0.22, 0.2), C.navy, [0, 2.22, 0]);
    add(g, sph(0.05), C.gold, [0, 2.36, 0], { line: false });
    for (let i = 0; i < 4; i++) add(g, cyl(0.055, 0.055, 0.1), i % 2 ? C.white : C.red, [0, 0.5 + i * 0.1, 0], { line: false });
    add(g, tor(0.1, 0.035), C.dkgreen, [0, 1.55, 0.06]);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: dotTexture(), color: 0xffe08a, transparent: true, opacity: 0.75, depthWrite: false }));
    glow.position.y = 2.0; glow.scale.setScalar(1.3); g.add(glow);
    return g;
  }
  // the big village tree, with twinkly lights and presents underneath
  function bigTree() {
    const tree = new T.Group(), glows = [];
    add(tree, cyl(0.26, 0.32, 0.5), C.brown, [0, 0.25, 0]);
    const tiers = [[1.65, 1.5, 1.15], [1.32, 1.3, 2.05], [0.98, 1.15, 2.85], [0.62, 0.95, 3.5]];
    const bulbs = [C.red, C.gold, C.aqua, C.hot, 0xffffff, C.blue];
    tiers.forEach(([r, h, y], ti) => {
      add(tree, cone(r, h), ti % 2 ? C.dkgreen : C.green, [0, y, 0]);
      const n = Math.round(r * 9);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + ti * 0.45, yy = y - h / 2 + 0.2, rr = r * (1 - 0.2 / h) + 0.04;
        glows.push(add(tree, sph(0.075), bulbs[(k + ti) % bulbs.length], [Math.sin(a) * rr, yy, Math.cos(a) * rr], { basic: true }));
      }
    });
    add(tree, extrude('star-top', starShape(0.45, 0.2), 0.15, 0.06), C.yellow, [0, 4.2, 0]);
    const starGlow = new T.Sprite(new T.SpriteMaterial({ map: dotTexture(), color: 0xfff0a0, transparent: true, opacity: 0.8, depthWrite: false }));
    starGlow.position.y = 4.2; starGlow.scale.setScalar(2.2); tree.add(starGlow);
    [[C.red, C.gold], [C.teal, C.white], [C.purple, C.yellow], [C.hot, C.white], [C.blue, C.pink], [C.green, C.red]].forEach(([b, rb], i) => {
      const gg = gift(b, b, rb, false), a = (i / 6) * Math.PI * 2 + 0.3;
      gg.position.set(Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7); gg.rotation.y = a + 0.5; gg.scale.setScalar(0.7 + (i % 3) * 0.15); tree.add(gg);
    });
    return { group: tree, tick(t) { if (!calm()) glows.forEach((m, k) => m.scale.setScalar(0.7 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.4 + k * 1.9)))); } };
  }
  function snowGround(group, w, d, x = 0, z = 0) {
    const g = new T.Mesh(new T.PlaneGeometry(w, d), M(0xf5f8ff)); g.rotation.x = -Math.PI / 2; g.position.set(x, 0, z); group.add(g);
    return g;
  }
  let shadowMat, shadowGeo;
  // a toy's spot: a soft shadow on the snow, and the anchor the toy stands on
  function spotFor(group) {
    if (!shadowMat) {
      shadowMat = new T.MeshBasicMaterial({ map: dotTexture(), color: 0x5b4aa0, transparent: true, opacity: 0.35, depthWrite: false });
      shadowGeo = new T.CircleGeometry(0.5, 24);
    }
    const spot = new T.Group(); group.add(spot);
    const sh = new T.Mesh(shadowGeo, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; spot.add(sh);
    const anchor = new T.Group(); anchor.position.y = 0.02; spot.add(anchor);
    return { spot, anchor };
  }
  // now and then a toy does a happy little hop
  function hopIdle(sl, t, dt, base) {
    if (calm()) { sl.anchor.position.y = base; return; }
    const h = sl.hop || (sl.hop = { at: t + 1 + Math.random() * 6, p: -1 });
    if (h.p < 0 && t > h.at) h.p = 0;
    if (h.p >= 0) {
      h.p = Math.min(1, h.p + dt / 0.5);
      sl.anchor.position.y = base + Math.sin(Math.PI * h.p) * 0.3;
      if (h.p >= 1) { h.p = -1; h.at = t + 3 + Math.random() * 8; }
    }
  }
  const turnTo = (a, b, k) => a + ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * Math.min(1, k);

  // ---------------------------------------------------------------- place: snow village (the toys wander about)
  function buildWander() {
    const group = new T.Group(), anchors = [], walkers = [], smoke = [];
    snowGround(group, 80, 60, 0, -10);
    const yard = new T.Mesh(new T.CircleGeometry(1, 64), M(0xe2e8ff)); yard.rotation.x = -Math.PI / 2; yard.position.y = 0.006; group.add(yard);
    const tree = bigTree(); tree.group.position.set(0, 0, -5.2); tree.group.scale.setScalar(0.85); group.add(tree.group);
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 4.4, [wall, trim] = HOUSE_COLS[i % HOUSE_COLS.length];
      const h = house(wall, trim, 1.2 + (i % 3) * 0.15, smoke); h.position.set(x, 0, -10.5 - Math.abs(i - 4) * 0.4); group.add(h);
      const p = pine(1.3 + (i % 2) * 0.3); p.position.set(x + 2.2, 0, -12.5); group.add(p);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const p = pine(1.1 + (k % 2) * 0.3); p.position.set(s * (9.5 + (k % 2) * 1.6), 0, -7 + k * 2.8); group.add(p); }
    const lamps = [-1, 1].flatMap((s) => [-1, 1].map((f) => { const l = lamp(); l.scale.setScalar(0.85); group.add(l); return { l, s, f }; }));
    let A = 4.5, B = 2.4;
    // walk to an open patch of snow: try a few spots and keep the one furthest from everyone else
    const pick = (w) => {
      let best = -1;
      for (let k = 0; k < 8; k++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()), x = Math.cos(a) * r * A, z = Math.sin(a) * r * B;
        let near = Infinity;
        for (const o of walkers) if (o.w !== w) near = Math.min(near, Math.hypot(o.w.x - x, o.w.z - z), Math.hypot(o.w.tx - x, o.w.tz - z));
        if (near > best) { best = near; w.tx = x; w.tz = z; }
      }
    };
    for (let i = 0; i < N; i++) {
      const s = spotFor(group), w = { x: 0, z: 0, tx: 0, tz: 0, h: 0, pause: Math.random() * 3, step: 0 };
      anchors.push(s.anchor); walkers.push({ spot: s.spot, w });
      const r = Math.sqrt((i + 0.5) / N), a = i * 2.39996; // start spread evenly, like the seeds in a sunflower
      w.x = Math.cos(a) * r * A; w.z = Math.sin(a) * r * B; pick(w);
    }
    const SPACE = 1.0;
    return {
      group, anchors, base: 0.02, back: '⬅ Back to the village',
      hint: '👆 Tap a toy to say hi!', hello: () => P().villageHello,
      cam(aspect) {
        // tall screens look down more steeply, so the toys get a deeper patch of snow to roam
        const tn = hfovTan(aspect), tall = aspect < 1;
        const dist = tall ? clamp(4.2 / tn, 11, 18) : clamp(6.2 / tn, 7.5, 14), tilt = tall ? 0.62 : 0.3;
        camera.position.set(0, 0.6 + Math.sin(tilt) * dist, -0.8 + Math.cos(tilt) * dist);
        camera.lookAt(0, 0.6, -0.8);
        const oldA = A, oldB = B;
        A = clamp(dist * tn * 0.85 - 0.6, 1.8, 5.6); B = tall ? 4.2 : 2.6;
        yard.scale.set(A + 0.7, B + 0.7, 1);
        lamps.forEach(({ l, s, f }) => l.position.set(s * (A + 1.4), 0, f * (B + 0.6) - 0.3));
        walkers.forEach(({ w }) => { w.x *= A / oldA; w.tx *= A / oldA; w.z *= B / oldB; w.tz *= B / oldB; }); // stretch the crowd to the new patch of snow
      },
      drag() {}, stop() {},
      update(t, dt) {
        tree.tick(t); smokeTick(smoke, t);
        const still = calm(), speed = still ? 0.3 : 0.55;
        walkers.forEach(({ spot, w }, i) => {
          const sl = slots[i];
          if (sl === focused) return;
          let friend = null;
          for (const o of walkers) if (o.w !== w && Math.hypot(o.w.x - w.x, o.w.z - w.z) < 1.3) { friend = o.w; break; }
          let y = 0;
          for (const o of walkers) { // friends gently make room for each other, even when standing still
            if (o.w === w) continue;
            const ox = w.x - o.w.x, oz = w.z - o.w.z, od = Math.hypot(ox, oz);
            if (od < SPACE * 0.85 && od > 0.001) { w.x += (ox / od) * (SPACE * 0.85 - od) * dt * 2; w.z += (oz / od) * (SPACE * 0.85 - od) * dt * 2; }
          }
          if (w.pause > 0) {
            // stop for a chat with a friend, or turn round to wave at Neko
            w.pause -= dt;
            w.h = turnTo(w.h, friend ? Math.atan2(friend.x - w.x, friend.z - w.z) : 0, dt * 3);
            if (friend && !still) y = Math.max(0, Math.sin(t * 5 + i)) * 0.07;
            if (w.pause <= 0) pick(w);
          } else {
            const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
            if (d < 0.12) w.pause = 1.5 + Math.random() * 3.5;
            else {
              let vx = (dx / d) * speed, vz = (dz / d) * speed;
              for (const o of walkers) {
                if (o.w === w) continue;
                const ox = w.x - o.w.x, oz = w.z - o.w.z, od = Math.hypot(ox, oz);
                if (od < SPACE && od > 0.001) { vx += (ox / od) * (SPACE - od) * 2.5; vz += (oz / od) * (SPACE - od) * 2.5; }
              }
              w.x = clamp(w.x + vx * dt, -A, A); w.z = clamp(w.z + vz * dt, -B, B);
              w.h = turnTo(w.h, Math.atan2(vx, vz), dt * 6);
              w.step += dt * 10;
              if (!still) y = Math.abs(Math.sin(w.step)) * 0.09;
            }
          }
          spot.position.set(w.x, 0, w.z); spot.rotation.y = w.h;
          sl.anchor.position.y = 0.02 + y;
        });
      },
      aim(d, quick, done) { done(); },
    };
  }

  // ---------------------------------------------------------------- place: snowy street (slide along it)
  function buildStreet() {
    const group = new T.Group(), anchors = [], smoke = [], GAP = 1.7, END = (N - 1) * GAP;
    snowGround(group, END + 60, 60, END / 2, -12);
    const walk = new T.Mesh(new T.PlaneGeometry(END + 14, 2.2), M(0xe2e8ff)); walk.rotation.x = -Math.PI / 2; walk.position.set(END / 2, 0.006, 0); group.add(walk);
    add(group, rbox(END + 14, 0.12, 0.2), 0xc6d0f2, [END / 2, 0.04, 1.15], { line: false });
    for (let i = 0, x = -7; x < END + 8; i++, x += 4.3) {
      const [wall, trim] = HOUSE_COLS[i % HOUSE_COLS.length];
      const h = house(wall, trim, 1.15 + (i % 3) * 0.13, smoke); h.position.set(x, 0, -3.8); group.add(h);
      const p = pine(1.1 + (i % 2) * 0.35); p.position.set(x + 2.15, 0, -4.4); group.add(p);
    }
    for (let x = -8; x < END + 9; x += 1.3) add(group, sph(0.5), x % 2.6 < 1.3 ? C.white : 0xeef2ff, [x, -0.12, 2.3 + Math.sin(x) * 0.2], { s: [1.5, 0.55, 1], line: false });
    for (let i = 0; i < 9; i++) add(group, sph(6), C.white, [-10 + i * 8, -2.5, -22 - (i % 2) * 3], { s: [1.6, 0.8, 1], line: false });
    for (let i = 1; i < N; i += 3) { const l = lamp(); l.scale.setScalar(0.85); l.position.set((i + 0.5) * GAP, 0, -1.0); group.add(l); }
    const trees = [-4.3, END + 4.3].map((x) => { const tr = bigTree(); tr.group.scale.setScalar(0.65); tr.group.position.set(x, 0, -0.6); group.add(tr.group); return tr; });
    for (let i = 0; i < N; i++) { const s = spotFor(group); s.spot.position.set(i * GAP, 0, i % 2 ? -0.25 : 0.25); anchors.push(s.anchor); }
    let camX = 0, vel = 0, dist = 7, camY = 3, lookY = 1, tn = 1;
    const place = () => { camera.position.set(camX, camY, dist + 0.3); camera.lookAt(camX, lookY, -0.4); };
    return {
      group, anchors, base: 0.02, back: '⬅ Back to the street',
      hint: '👆 Swipe to walk along · tap a toy!', hello: () => P().streetHello,
      cam(aspect) {
        tn = hfovTan(aspect); dist = clamp(5.2 / tn, 6.5, 13);
        camY = 1.4 + dist * 0.2; lookY = 1.0 + Math.max(0, 1 - aspect) * 0.6;
        place();
      },
      drag(dx) { const k = (2 * dist * tn) / innerWidth; camX = clamp(camX - dx * k, 0, END); vel = -dx * k; },
      stop() { vel = 0; },
      update(t, dt) {
        if (mode === 'browse' && !busy) { vel *= 0.9; camX = clamp(camX + vel, 0, END); }
        place();
        trees.forEach((tr) => tr.tick(t)); smokeTick(smoke, t);
        slots.forEach((sl) => { if (sl !== focused) hopIdle(sl, t, dt, 0.02); });
      },
      aim(d, quick, done) {
        const from = camX, to = (d - 1) * GAP; vel = 0;
        tween(quick ? 0.25 : Math.min(1.4, 0.4 + Math.abs(to - from) * 0.04), (p) => { camX = from + (to - from) * easeInOut(p); place(); }, () => { camX = to; place(); done(); });
      },
    };
  }

  // ---------------------------------------------------------------- place: snowy hill (everyone in view at once)
  function buildHill() {
    const group = new T.Group(), anchors = [], spots = [], smoke = [], hill = new T.Group(), top = new T.Group();
    group.add(hill); group.add(top);
    snowGround(group, 90, 70, 0, -15);
    const tree = bigTree(); tree.group.scale.setScalar(0.75); tree.group.position.set(0, 0, -1.6); top.add(tree.group);
    for (let i = 0; i < 9; i++) {
      if (i === 4) continue;
      const x = (i - 4) * 3.4, [wall, trim] = HOUSE_COLS[i % HOUSE_COLS.length];
      const h = house(wall, trim, 1.1 + (i % 3) * 0.12, smoke); h.position.set(x, 0, -3.4 - Math.abs(i - 4) * 0.25); top.add(h);
      const p = pine(1.2 + (i % 2) * 0.3); p.position.set(x + 1.7, 0, -5.2); top.add(p);
    }
    for (let i = 0; i < N; i++) { const s = spotFor(group); spots.push(s.spot); anchors.push(s.anchor); }
    const GX = 1.25, GZ = 1.35, H = 0.62;
    return {
      group, anchors, base: 0.02, back: '⬅ Back to the snowy hill',
      hint: '👆 Tap a toy to say hi!', hello: () => P().hillHello,
      cam(aspect) {
        // rows of snowy steps going up the hill, with day 1 at the front left
        const cols = aspect >= 1.5 ? 7 : aspect >= 1.05 ? 6 : aspect >= 0.7 ? 5 : 4, rows = Math.ceil(N / cols), W = cols * GX + 1.6;
        hill.clear();
        for (let r = 1; r < rows; r++) add(hill, rbox(W, r * H, GZ + 0.02), r % 2 ? 0xeef2ff : 0xf7f9ff, [0, (r * H) / 2, -r * GZ]);
        const topY = (rows - 1) * H, topZ = -(rows - 1) * GZ;
        add(hill, rbox(70, topY + 0.001, 16), 0xf7f9ff, [0, topY / 2, topZ - GZ / 2 - 8], { line: false });
        top.position.set(0, topY, topZ - GZ / 2 - 1.2);
        for (let i = 0; i < N; i++) {
          const r = Math.floor(i / cols), inRow = Math.min(cols, N - r * cols), c = i - r * cols;
          spots[i].position.set((c - (inRow - 1) / 2) * GX + (r % 2 ? GX * 0.25 : -GX * 0.25), r * H, -r * GZ);
        }
        const tn = hfovTan(aspect), tilt = 0.5;
        const depth = (rows - 1) * GZ, height = topY + 1.4;
        const fitW = (W / 2 / tn) * 1.04, fitH = ((depth * Math.sin(tilt) + height * Math.cos(tilt)) / 2 / Math.tan((camera.fov * Math.PI) / 360)) * 1.7;
        const dist = Math.max(6, fitW, fitH), cx = 0, cy = topY / 2 + 0.6, cz = -depth / 2;
        camera.position.set(cx, cy + Math.sin(tilt) * dist, cz + Math.cos(tilt) * dist);
        camera.lookAt(cx, cy + 0.2 + (dist - fitH) * 0.06, cz);
      },
      drag() {}, stop() {},
      update(t, dt) {
        tree.tick(t); smokeTick(smoke, t);
        slots.forEach((sl) => { if (sl !== focused) hopIdle(sl, t, dt, 0.02); });
      },
      aim(d, quick, done) { done(); },
    };
  }

  function setPlace(key) {
    if (!PLACES[key]) key = 'carousel';
    if (!places[key]) { places[key] = PLACES[key].build(); scene.add(places[key].group); }
    dropFocus();
    for (const k in places) places[k].group.visible = k === key;
    world = places[key];
    slots.forEach((sl, i) => { sl.anchor = world.anchors[i]; sl.anchor.position.y = world.base; sl.hop = null; if (sl.toy) sl.anchor.add(sl.toy); });
    ui.dataset.place = key;
    ui.querySelector('.tb-top h2').textContent = `${PLACES[key].icon} Neko's Toy Box`;
    ui.querySelector('.tb-hint').textContent = world.hint;
    resize();
  }

  // ---------------------------------------------------------------- picker (place · toys · song)
  function pickerHTML() {
    const choice = (name, value, inner) => `<label class="tb-choice"><input type="radio" name="tb-${name}" value="${value}"${prefs[name] === value ? ' checked' : ''}><span>${inner}</span></label>`;
    const group = (legend, items) => `<fieldset><legend>${legend}</legend><div class="tb-choices">${items}</div></fieldset>`;
    const placeItems = Object.entries(PLACES).map(([k, p]) => choice('place', k, `<b aria-hidden="true">${p.icon}</b>${p.label}`)).join('');
    const looks = Object.entries(LOOKS).map(([k, l]) => { const src = thumb(LOOK_SAMPLE, k); return choice('look', k, `${src ? `<img src="${src}" alt="">` : ''}${l.label}`); }).join('');
    const songs = Object.entries(SONGS).map(([k, s]) => choice('song', k, `<b aria-hidden="true">${s.icon}</b>${s.name}`)).join('');
    return group('Place', placeItems) + group('Toys', looks) + group('Song', songs);
  }

  function build() {
    built = true;
    prefs.look = lookKey(prefs.look);
    if (!SONGS[prefs.song]) prefs.song = 'jingle';
    if (!PLACES[prefs.place]) prefs.place = 'carousel';
    ui = document.createElement('div'); ui.className = 'tb'; ui.hidden = true;
    ui.innerHTML = `<canvas class="tb-canvas"></canvas>
      <div class="tb-top"><h2>🎠 Neko's Toy Box</h2><span class="tb-count"></span></div>
      <button class="tb-btn tb-close" aria-label="Close toy box">✕</button>
      <button class="tb-btn tb-music" aria-label="Music on or off">🎵</button>
      <button class="tb-btn tb-opts" aria-label="Pick the place, toys and song" aria-expanded="false" aria-controls="tb-panel">🎨</button>
      <div class="tb-panel" id="tb-panel" hidden>${pickerHTML()}</div>
      <div class="tb-name" hidden></div>
      <button class="tb-back" hidden>⬅ Back to the merry-go-round</button>
      <div class="tb-hint"></div>`;
    document.body.append(ui);
    const canvas = ui.querySelector('canvas');
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    scene = new T.Scene(); lights(scene);
    camera = new T.PerspectiveCamera(42, 1, 0.1, 120);
    clock = new T.Clock();
    for (let i = 0; i < N; i++) slots.push({ d: i + 1, anchor: null, toy: null, kind: null, look: null, taps: 0 });

    // dim layer behind a focused toy
    dim = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: 0x1b0f3a, transparent: true, opacity: 0, depthWrite: false }));
    scene.add(dim);

    // snow, which follows the camera around
    const n = 420, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 30; pos[i * 3 + 1] = Math.random() * 10; pos[i * 3 + 2] = (Math.random() - 0.5) * 30; }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3));
    snow = new T.Points(sg, new T.PointsMaterial({ size: 0.12, map: dotTexture(), transparent: true, depthWrite: false, color: 0xffffff }));
    scene.add(snow);

    // input
    const panel = ui.querySelector('.tb-panel'), optsBtn = ui.querySelector('.tb-opts'), musicBtn = ui.querySelector('.tb-music');
    const showPanel = (open) => { panel.hidden = !open; optsBtn.setAttribute('aria-expanded', String(open)); };
    let down = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (!panel.hidden) { const wasInside = panel.contains(document.activeElement); showPanel(false); if (wasInside) optsBtn.focus(); }
      down = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX }; canvas.setPointerCapture(e.pointerId); world.stop();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.lx; down.lx = e.clientX;
      if (mode === 'browse' && !busy) world.drag(dx);
      else if (mode === 'focus' && focused && !busy) focused.toy.rotation.y += dx * 0.012;
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 450;
      down = null;
      if (moved < 10 && quick) tap(e);
    });
    ui.querySelector('.tb-close').onclick = close;
    ui.querySelector('.tb-back').onclick = () => unfocus();
    musicBtn.onclick = () => { musicOn = !musicOn; musicBtn.classList.toggle('off', !musicOn); musicOn ? music() : clearTimeout(musicTimer); };
    optsBtn.onclick = () => showPanel(panel.hidden);
    ui.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { showPanel(false); optsBtn.focus(); } });
    panel.addEventListener('change', (e) => {
      const key = e.target.name.slice(3), value = e.target.value;
      prefs[key] = value; savePrefs(); Advent.sfx.sparkle();
      if (key === 'place') { setPlace(value); refresh(); Advent.hush(); Advent.speak(world.hello()); }
      if (key === 'look') { dropFocus(); refresh(); dispatchEvent(new Event('toys-look')); }
      if (key === 'song') { musicOn = true; musicBtn.classList.remove('off'); music(); }
    });
    addEventListener('resize', resize);
    setPlace(prefs.place);
  }

  function placeDim() {
    const dir = new T.Vector3(); camera.getWorldDirection(dir);
    dim.position.copy(camera.position).addScaledVector(dir, focusDist() + 1.2); dim.quaternion.copy(camera.quaternion);
  }
  function resize() {
    if (!renderer || ui.hidden) return;
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
    camera.aspect = w / h;
    world.cam(camera.aspect);
    camera.updateProjectionMatrix();
    placeDim();
  }
  const focusDist = () => 3.0;
  function focusTarget() {
    const dir = new T.Vector3(); camera.getWorldDirection(dir);
    const F = focusDist(), vis = 2 * F * Math.tan((camera.fov * Math.PI) / 360);
    const s = Math.min(vis * 0.42, vis * camera.aspect * 0.62);
    const pos = camera.position.clone().addScaledVector(dir, F); pos.y -= s * 0.55;
    return { pos, s };
  }

  function refresh() {
    for (const sl of slots) {
      const have = Advent.status(sl.d) === 'opened', want = have ? 'toy' : 'box', look = have ? prefs.look : null;
      if (sl.kind === want && sl.look === look) continue;
      if (sl.toy) sl.toy.parent.remove(sl.toy);
      const root = new T.Group(), inner = new T.Group(); root.add(inner);
      if (have) inner.add(makeToy(sl.d));
      else {
        const box = gift(0xe2d6ff, 0xd3c2ff, C.white, false); box.scale.setScalar(0.7); inner.add(box);
        const sp = new T.Sprite(new T.SpriteMaterial({ map: labelTexture(String(sl.d)) })); sp.scale.setScalar(0.42); sp.position.y = 0.72; inner.add(sp);
      }
      root.userData.inner = inner;
      sl.anchor.add(root); sl.toy = root; sl.kind = want; sl.look = look;
    }
    ui.querySelector('.tb-count').textContent = `${Advent.openedCount()} / 25 toys`;
  }

  function slotFromHit(obj) { while (obj) { if (obj.userData && obj.userData.slotRef) return obj.userData.slotRef; obj = obj.parent; } return null; }
  function tap(e) {
    if (busy) return;
    const r = renderer.domElement.getBoundingClientRect();
    const v = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new T.Raycaster(); ray.setFromCamera(v, camera);
    if (mode === 'focus') {
      const hit = ray.intersectObject(focused.toy, true).length;
      return hit ? trick(focused) : unfocus();
    }
    for (const sl of slots) sl.toy.userData.slotRef = sl;
    const hits = ray.intersectObjects(slots.map((s) => s.toy), true);
    const sl = hits.length && slotFromHit(hits[0].object);
    if (!sl) return;
    if (sl.kind === 'toy') focus(sl);
    else { animate(sl, 'wiggle'); Advent.sfx.nope(); Advent.speak(P().toyLocked(sl.d)); }
  }

  function animate(sl, type) { sl.toy.userData.inner.userData.anim = { type, t: 0, dur: type === 'spin' ? 1.1 : 0.9 }; }
  function trick(sl, hello) {
    const types = ['hop', 'spin', 'wiggle'];
    animate(sl, hello ? 'hop' : types[sl.taps % 3]);
    sl.taps++;
    const day = Advent.DAYS[sl.d - 1];
    Advent.speak(hello || sl.taps % 4 === 0 ? day.toy.line : P().tricks[sl.taps % P().tricks.length]);
    Advent.sfx.sparkle();
    const p = new T.Vector3(); sl.toy.getWorldPosition(p); p.y += sl.toy.scale.x * 0.6;
    burst(p, sl.toy.scale.x);
  }

  function burst(at, scale) {
    const n = 40, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), v = [];
    const palette = [0xff8cc0, 0xffe066, 0x7fdcf5, 0xc9a8ff, 0xffffff].map((c) => new T.Color(c));
    for (let i = 0; i < n; i++) {
      pos.set([at.x, at.y, at.z], i * 3); const c = palette[i % palette.length]; col.set([c.r, c.g, c.b], i * 3);
      v.push(new T.Vector3((Math.random() - 0.5) * 4, Math.random() * 3 + 1, (Math.random() - 0.5) * 2).multiplyScalar(scale * 0.7));
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    const pts = new T.Points(g, new T.PointsMaterial({ size: 0.18 * scale, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false }));
    scene.add(pts); bursts.push({ pts, v, t: 0 });
  }

  function focus(sl, entrance) {
    mode = 'focus'; focused = sl; busy = true; sl.taps = 0;
    scene.updateMatrixWorld(true); placeDim();
    const toy = sl.toy; scene.attach(toy);
    const { pos, s } = focusTarget();
    const from = { p: toy.position.clone(), q: toy.quaternion.clone(), s: toy.scale.x };
    if (entrance) { from.p = pos.clone().add(new T.Vector3(0, 4, 0)); from.q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI, 0)); from.s = s * 0.3; toy.position.copy(from.p); }
    const toQ = new T.Quaternion();
    tween(entrance ? 1.0 : 0.6, (p) => {
      const e = easeBack(p);
      toy.position.lerpVectors(from.p, pos, entrance ? easeInOut(Math.min(1, p * 1.3)) : e);
      toy.quaternion.slerpQuaternions(from.q, toQ, Math.min(1, p * 1.4));
      toy.scale.setScalar(from.s + (s - from.s) * e);
      dim.material.opacity = Math.max(dim.material.opacity, 0.5 * Math.min(1, p * 2));
    }, () => { busy = false; trick(sl, true); });
    const name = ui.querySelector('.tb-name'); name.textContent = Advent.DAYS[sl.d - 1].toy.name; name.hidden = false;
    const back = ui.querySelector('.tb-back'); back.textContent = world.back; back.hidden = false;
    ui.querySelector('.tb-hint').textContent = '👆 Tap the toy for a trick · swipe to turn it';
  }

  function settle(sl) { sl.anchor.attach(sl.toy); sl.toy.position.set(0, 0, 0); sl.toy.quaternion.identity(); sl.toy.scale.setScalar(1); }
  function unfocus() {
    if (!focused || busy) return;
    const sl = focused, toy = sl.toy; busy = true;
    const from = { p: toy.position.clone(), q: toy.quaternion.clone(), s: toy.scale.x };
    const to = new T.Vector3(), tq = new T.Quaternion(); sl.anchor.getWorldPosition(to); sl.anchor.getWorldQuaternion(tq);
    tween(0.55, (p) => {
      const e = easeInOut(p);
      toy.position.lerpVectors(from.p, to, e); toy.quaternion.slerpQuaternions(from.q, tq, e); toy.scale.setScalar(from.s + (1 - from.s) * e);
      dim.material.opacity = 0.5 * (1 - p);
    }, () => { settle(sl); focused = null; mode = 'browse'; busy = false; });
    ui.querySelector('.tb-name').hidden = true; ui.querySelector('.tb-back').hidden = true;
    ui.querySelector('.tb-hint').textContent = world.hint;
    Advent.hush();
  }
  // put a focused toy straight back on its spot, with no animation
  function dropFocus() {
    if (focused) { settle(focused); focused = null; }
    mode = 'browse'; busy = false; tweens.length = 0; dim.material.opacity = 0;
    ui.querySelector('.tb-name').hidden = true; ui.querySelector('.tb-back').hidden = true;
    if (world) ui.querySelector('.tb-hint').textContent = world.hint;
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    world.update(t, dt);
    slots.forEach((sl, i) => {
      const inner = sl.toy && sl.toy.userData.inner; if (!inner) return;
      const an = inner.userData.anim;
      if (an) {
        an.t += dt; const p = Math.min(1, an.t / an.dur);
        inner.position.y = 0; inner.rotation.set(0, 0, 0); inner.scale.setScalar(1);
        if (an.type === 'hop') { inner.position.y = Math.sin(Math.PI * p) * 0.55; const q = Math.sin(2 * Math.PI * p) * 0.15; inner.scale.set(1 - q, 1 + q, 1 - q); }
        if (an.type === 'spin') { inner.rotation.y = easeInOut(p) * Math.PI * 2; inner.position.y = Math.sin(Math.PI * p) * 0.25; }
        if (an.type === 'wiggle') { inner.rotation.z = Math.sin(p * Math.PI * 6) * 0.35 * (1 - p); }
        if (p >= 1) { inner.userData.anim = null; inner.position.y = 0; inner.rotation.set(0, 0, 0); inner.scale.setScalar(1); }
      } else inner.rotation.z = Math.sin(t * 2 + i) * 0.04;
    });
    for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; tw.t += dt; const p = Math.min(1, tw.t / tw.dur); tw.fn(p); if (p >= 1) { tweens.splice(i, 1); tw.done && tw.done(); } }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i], pa = b.pts.geometry.attributes.position; b.t += dt;
      b.v.forEach((v, k) => { v.y -= 4 * dt; pa.array[k * 3] += v.x * dt; pa.array[k * 3 + 1] += v.y * dt; pa.array[k * 3 + 2] += v.z * dt; });
      pa.needsUpdate = true; b.pts.material.opacity = Math.max(0, 1 - b.t / 1.2);
      if (b.t > 1.2) { scene.remove(b.pts); b.pts.geometry.dispose(); bursts.splice(i, 1); }
    }
    snow.position.set(camera.position.x, 0, camera.position.z - 10);
    const sp = snow.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) { let y = sp.array[i * 3 + 1] - dt * 0.6; if (y < -0.5) y = 10; sp.array[i * 3 + 1] = y; sp.array[i * 3] += Math.sin(t + i) * 0.002; }
    sp.needsUpdate = true;
    renderer.render(scene, camera);
  }

  // gentle music-box tunes
  function music() {
    clearTimeout(musicTimer);
    const song = SONGS[prefs.song] || SONGS.jingle;
    let i = 0;
    const next = () => {
      if (!musicOn || ui.hidden) return;
      const [f, b] = song.notes[i];
      if (f) { Advent.tone(f * 2, 0.9, 'sine', 0.035); Advent.tone(f, 0.6, 'triangle', 0.02); }
      i = (i + 1) % song.notes.length;
      musicTimer = setTimeout(next, b * song.beat * 1000 + (i === 0 ? 1500 : 0));
    };
    next();
  }

  function open(opts = {}) {
    if (!built) build();
    ui.hidden = false; document.body.classList.add('tb-open');
    resize(); refresh();
    dropFocus();
    clock.getDelta();
    slots.forEach((sl) => { sl.hop = null; }); // the clock jumped while the box was shut, so restart the idle hops
    if (!raf) loop();
    // opts.focus: bring that toy into view and forward · opts.at: just bring that spot into view
    const d = opts.focus || opts.at;
    if (d) {
      busy = true;
      world.aim(d, opts.entrance, () => {
        busy = false;
        const sl = slots[d - 1];
        if (opts.focus && sl.kind === 'toy') focus(sl, opts.entrance);
        else if (sl.kind === 'box') { animate(sl, 'wiggle'); Advent.speak(P().toyLocked(d)); }
        else { animate(sl, 'hop'); Advent.speak(world.hello()); }
      });
    } else Advent.speak(world.hello());
    if (musicOn) music();
  }
  function close() {
    ui.hidden = true; document.body.classList.remove('tb-open');
    const panel = ui.querySelector('.tb-panel'); panel.hidden = true; ui.querySelector('.tb-opts').setAttribute('aria-expanded', 'false');
    cancelAnimationFrame(raf); raf = 0; clearTimeout(musicTimer); Advent.hush();
  }

  window.Toys = {
    ok: true, thumb, open, close, makeToy, addLook,
    kit: { T, C, M, G, add, sph, cap, cone, cyl, tor, extrude, rbox, starShape, heartShape, face, gift },
  };
})();
