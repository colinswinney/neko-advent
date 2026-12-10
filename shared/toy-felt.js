/* Neko's Advent — the Felt toys: soft stuffed plushies.
   Round bean bodies, stubby limbs, shiny button eyes, stitched mouths and seams, yarn hair,
   and a dusty, muted palette. */
(function () {
  'use strict';
  if (!(window.Toys && window.Toys.style)) return;
  const { T, add, sph, cap, cone, cyl, tor, extrude, rbox, starShape, heartShape, G } = window.Toys.kit;
  const { surf, stick, own, register } = window.Toys.style;

  const F = {
    rose: 0xd98e9a, blush: 0xf2b3b0, sage: 0x9cb89a, moss: 0x6f9a74, mustard: 0xe0b552, oat: 0xe6d6b8,
    cream: 0xf4ecdd, sky: 0x93b4d4, slate: 0x56627d, terra: 0xd57d55, berry: 0xb5485f, plum: 0x8a6283,
    mint: 0x9fd8c0, cocoa: 0x80583f, tan: 0xd1a878, char: 0x4a4248, thread: 0x3b2f35, gold: 0xe0ad45,
    lilac: 0xb9a6d6, coral: 0xe8876f, forest: 0x4f7f5c, red: 0xc5474d, skin: 0xf3cdb0, skin2: 0xb57a52, skin3: 0xe2ad80, skin4: 0x7d5038, ice: 0xc9e2f0,
  };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const Y = V(0, 1, 0), Zn = V(0, 0, 1);
  const hemiTop = () => G('hemiTop', () => new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2));
  const hemiBot = () => G('hemiBot', () => new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
  const ell = (par, c, r, color, o = {}) => add(par, sph(1), color, c, { ...o, s: r });

  // where a face feature goes: at(dx, dy, lift) → { p, n }
  const flatAt = (x, y, z, n = Zn) => (dx, dy, lift = 0.004) => ({ p: V(x + dx, y + dy, z).addScaledVector(n, lift), n });
  const ellAt = (c, r, a0, b0 = 0) => (dx, dy, lift = 0.004) => surf(c, r, a0 + dy / r[1], b0 + dx / r[0], lift);

  // ---------------------------------------------------------------- thread, buttons, felt patches
  function dash(par, a, b, color = F.thread, w = 0.0065) {
    const d = b.clone().sub(a), L = d.length();
    const m = add(par, cap(w, Math.max(0.002, Math.round((L - w) * 1000) / 1000)), color, null, { line: false });
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(Y, d.normalize());
    return m;
  }
  function thread(par, pts, color, w) { for (let i = 0; i + 1 < pts.length; i++) dash(par, pts[i], pts[i + 1], color, w); }
  function dashed(par, pts, o = {}) {
    const path = o.closed ? [...pts, pts[0]] : pts, len = o.len ?? 0.03, gap = o.gap ?? 0.022;
    let t = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1], L = a.distanceTo(b);
      while (t < L) {
        const t1 = Math.min(L, t + len);
        if (t1 - t > 0.008) dash(par, a.clone().lerp(b, t / L), a.clone().lerp(b, t1 / L), o.color);
        t += len + gap;
      }
      t -= L;
    }
  }
  const btnMat = new T.MeshStandardMaterial({ color: 0x1c1720, roughness: 0.16, metalness: 0.1 });
  const btnThread = new T.MeshBasicMaterial({ color: 0xe9dccb });
  function button(par, at, r) {
    const g = new T.Group(); g.position.copy(at.p); stick(g, at.n); par.add(g);
    const b = new T.Mesh(sph(r), btnMat); b.scale.set(1, 1, 0.45); g.add(b);
    for (const s of [-1, 1]) { const h = new T.Mesh(sph(r * 0.15), btnThread); h.position.set(s * r * 0.33, 0, r * 0.42); g.add(h); }
    return own(g);
  }
  function patch(par, at, rx, ry, color, rz = 0) {
    const m = add(par, sph(1), color, null, { line: false, s: [rx, ry, 0.008] });
    m.position.copy(at.p); stick(m, at.n); m.rotateZ(rz);
    return m;
  }
  // button eyes, felt cheeks and a stitched "w" mouth
  function face(par, at, k = 1, o = {}) {
    const gap = (o.gap ?? 0.1) * k;
    for (const s of [-1, 1]) {
      button(par, at(s * gap, 0, 0.006), 0.042 * k);
      if (o.cheeks !== false) patch(par, at(s * (gap + 0.075 * k), -0.065 * k, 0.002), 0.042 * k, 0.03 * k, F.blush);
    }
    if (o.mouth !== false) {
      const pts = [], w = (o.mw ?? 0.05) * k, y = (o.my ?? -0.065) * k;
      for (let i = 0; i <= 12; i++) { const t = i / 6 - 1; pts.push(at(t * w, y - Math.abs(Math.sin(Math.PI * t)) * 0.022 * k, 0.003).p); }
      thread(par, pts, F.thread, 0.006 * k);
    }
  }
  // a dashed seam down an ellipsoid from latitude a0 to a1 at longitude b
  function seam(par, c, r, b, a0, a1, n = 18) {
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(surf(c, r, a0 + ((a1 - a0) * i) / n, b, 0.003).p);
    dashed(par, pts);
  }
  // a chain of felt balls along a curve, fat at the start and thin at the end
  function tube(par, pts, r0, r1, color, n = 12) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
    for (let i = 0; i <= n; i++) { const t = i / n; add(par, sph(Math.round((r0 + (r1 - r0) * t) * 1000) / 1000), color, curve.getPoint(t).toArray()); }
    return curve.getPoint(1);
  }
  function yarnCap(par, c, r, color, tilt = -0.35) { return add(par, hemiTop(), color, c, { s: [r[0] * 1.07, r[1] * 1.07, r[2] * 1.07], r: [tilt, 0, 0] }); }
  function bow(par, x, y, z, color, k = 1) {
    for (const s of [-1, 1]) ell(par, [x + s * 0.06 * k, y, z], [0.06 * k, 0.04 * k, 0.025 * k], color, { r: [0, 0, s * 0.35] });
    add(par, sph(0.026 * k), color, [x, y, z + 0.01]);
  }

  // ---------------------------------------------------------------- body templates
  function doll(o) {
    const g = new T.Group(), skin = o.skin ?? F.skin, legs = [], arms = [];
    if (!o.noLegs) for (const s of [-1, 1]) {
      const leg = new T.Group(); leg.position.set(s * 0.085, 0.28, 0); g.add(leg);
      add(leg, cap(0.065, 0.12), o.bottom ?? o.top, [0, -0.11, 0]);
      ell(leg, [0, -0.22, 0.03], [0.08, 0.06, 0.11], o.shoes ?? F.char);
      legs.push(leg);
    }
    ell(g, [0, 0.45, 0], [0.2, 0.2, 0.17], o.top);
    for (const s of [-1, 1]) {
      const arm = new T.Group(); arm.position.set(s * 0.16, 0.56, 0); g.add(arm);
      add(arm, cap(0.055, 0.12), o.sleeve ?? o.top, [0, -0.1, 0]);
      add(arm, sph(0.06), o.hands ?? skin, [0, -0.2, 0]);
      arm.rotation.z = s * (o.armsUp ? 2.5 : 0.5);
      arms.push(arm);
    }
    const head = [0, 0.86, 0], hr = [0.27, 0.26, 0.25];
    ell(g, head, hr, skin);
    if (o.face !== false) face(g, ellAt(head, hr, -0.04), 1);
    return { g, legs, arms, head, hr };
  }

  function sitter(o) {
    const g = new T.Group(), body = o.body;
    const bc = [0, 0.3, -0.02], br = [0.26, 0.28, 0.24];
    ell(g, bc, br, body);
    if (o.belly) patch(g, surf(bc, br, -0.05, 0, 0.002), 0.16, 0.19, o.belly);
    for (const s of [-1, 1]) {
      add(g, cap(0.065, 0.14), body, [s * 0.1, 0.15, 0.15]);
      ell(g, [s * 0.1, 0.05, 0.19], [0.075, 0.055, 0.09], o.paw ?? body);
      ell(g, [s * 0.21, 0.12, 0.02], [0.1, 0.12, 0.16], body);
      ell(g, [s * 0.22, 0.04, 0.13], [0.075, 0.05, 0.1], o.paw ?? body);
    }
    const head = [0, 0.74, 0.02], hr = o.headR ?? [0.25, 0.23, 0.22];
    ell(g, head, hr, body);
    let snout = null;
    if (o.snout) {
      snout = { c: [0, 0.67, 0.2], r: o.snoutR ?? [0.12, 0.085, 0.08] };
      ell(g, snout.c, snout.r, o.snoutColor ?? body);
    }
    face(g, ellAt(head, hr, 0.12), 1, { mouth: !o.snout, gap: o.snout ? 0.11 : 0.1 });
    return { g, head, hr, snout };
  }

  function quad(o) {
    const wrap = new T.Group(), g = new T.Group(); wrap.add(g); g.rotation.y = -0.6;
    ell(g, [0, 0.44, 0], [0.32, 0.21, 0.2], o.body);
    for (const [x, z] of [[0.19, 0.1], [0.19, -0.1], [-0.19, 0.1], [-0.19, -0.1]]) {
      add(g, cap(0.072, 0.14), o.leg ?? o.body, [x, 0.18, z]);
      ell(g, [x, 0.05, z + 0.01], [0.085, 0.05, 0.09], o.hoof);
    }
    add(g, cap(0.1, 0.12), o.body, [0.24, 0.62, 0], { r: [0, 0, -0.5] });
    const head = new T.Group(); head.position.set(0.33, 0.84, 0); head.rotation.y = 0.85; g.add(head);
    const hr = [0.19, 0.18, 0.17];
    ell(head, [0, 0, 0], hr, o.body);
    ell(head, [0, -0.07, 0.13], [0.12, 0.095, 0.1], o.snout);
    for (const s of [-1, 1]) add(head, sph(0.012), F.thread, [s * 0.04, -0.06, 0.232], { line: false });
    face(head, ellAt([0, 0, 0], hr, 0.32), 0.85, { mouth: false });
    for (const s of [-1, 1]) add(head, cone(0.05, 0.11), o.ear ?? o.body, [s * 0.1, 0.17, -0.03], { r: [0, 0, -s * 0.35] });
    // yarn mane along the neck and a yarn tail
    const mane = o.mane;
    for (let i = 0; i < 6; i++) add(g, tor(0.045, 0.015), mane[i % mane.length], [0.15 + i * 0.035, 0.6 + i * 0.075, -0.02], { r: [0, Math.PI / 2, 0], line: false });
    for (let i = 0; i < 4; i++) add(g, cap(0.022, 0.24), mane[i % mane.length], [-0.36 - i * 0.012, 0.33, -0.04 + i * 0.03], { r: [0.2 * (i - 1.5), 0, -0.35] });
    return { wrap, g, head };
  }

  // ---------------------------------------------------------------- the 25 felt toys
  const BUILD = {
    1() { // Twinkle: a puffy star ornament with blanket stitches and a hanging loop
      const g = new T.Group(), s = starShape(0.48, 0.25);
      add(g, extrude('fstar', s, 0.1, 0.09), F.mustard, [0, 0.62, 0]);
      dashed(g, s.getPoints().map((p) => V(p.x * 0.84, 0.62 + p.y * 0.84, 0.145)), { closed: true });
      add(g, tor(0.06, 0.014), F.rose, [0, 1.24, 0]);
      face(g, flatAt(0, 0.6, 0.142), 1.15);
      return g;
    },
    2() { // Marina: a rag doll with coral yarn hair and a curled tail
      const g = new T.Group();
      [[0, 0.42, 0, 0.17], [0.04, 0.29, 0.02, 0.15], [0.1, 0.18, 0.05, 0.12], [0.18, 0.11, 0.08, 0.09]].forEach(([x, y, z, r]) => add(g, sph(r), F.sage, [x, y, z]));
      for (const s of [-1, 1]) ell(g, [0.27 + s * 0.05, 0.07, 0.1 + s * 0.03], [0.1, 0.045, 0.035], F.moss, { r: [0, 0, s * 0.7] });
      seam(g, [0, 0.42, 0], [0.17, 0.17, 0.17], 0, -0.9, 0.6, 10);
      add(g, tor(0.155, 0.03), F.moss, [0, 0.52, 0], { r: [Math.PI / 2, 0, 0] });
      ell(g, [0, 0.63, 0], [0.15, 0.13, 0.13], F.skin3);
      for (const s of [-1, 1]) ell(g, [s * 0.065, 0.66, 0.11], [0.06, 0.05, 0.03], F.lilac);
      for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * 0.14, 0.7, 0); a.rotation.z = s * 0.6; g.add(a); add(a, cap(0.045, 0.14), F.skin3, [0, -0.1, 0]); }
      const head = [0, 0.93, 0], hr = [0.26, 0.25, 0.24];
      ell(g, head, hr, F.skin3);
      yarnCap(g, [0, 0.95, -0.01], hr, F.coral);
      for (let i = 0; i < 11; i++) { const a = -1.75 + i * 0.35; add(g, cap(0.036, 0.4), F.coral, [Math.sin(a) * 0.25, 0.78, -Math.cos(a) * 0.2 - 0.03], { r: [-Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12] }); }
      add(g, extrude('fstar-s', starShape(0.07, 0.035), 0.02, 0.015), F.rose, [0.19, 1.1, 0.13], { r: [0, 0.4, 0.3] });
      face(g, ellAt(head, hr, -0.08), 1);
      return g;
    },
    3() { // Sparkle: a sitting plush unicorn with a yarn-loop mane
      const u = sitter({ body: F.cream, belly: F.blush, paw: F.lilac, snout: true, snoutColor: F.blush });
      const g = u.g;
      add(g, cone(0.05, 0.24), F.mustard, [0, 1.04, 0.08], { r: [0.3, 0, 0] });
      for (const y of [0.98, 1.04]) add(g, tor(0.034 - (y - 0.98) * 0.25, 0.006), F.thread, [0, y, 0.065 + (y - 0.98) * 0.3], { r: [Math.PI / 2 + 0.3, 0, 0], line: false });
      for (const s of [-1, 1]) add(g, cone(0.055, 0.12), F.cream, [s * 0.15, 0.95, -0.02], { r: [0, 0, -s * 0.45] });
      for (const s of [-1, 1]) add(g, sph(0.014), F.thread, [s * 0.04, 0.68, 0.282], { line: false });
      const mane = [F.rose, F.lilac, F.mint, F.mustard];
      for (let i = 0; i < 7; i++) { const { p } = surf(u.head, u.hr, 1.05 - i * 0.33, Math.PI, 0.01); add(g, tor(0.05, 0.016), mane[i % 4], p.toArray(), { r: [0, Math.PI / 2, 0], line: false }); }
      for (let i = 0; i < 3; i++) add(g, tor(0.055, 0.017), mane[i], [0, 0.16 + i * 0.07, -0.27], { r: [0, Math.PI / 2, 0], line: false });
      return g;
    },
    4() { // Kicky: a rag doll in a white gi with a spiky yarn head and a red headband
      const d = doll({ top: F.cream, bottom: F.cream, skin: F.skin2, shoes: F.skin2 });
      const g = d.g;
      add(g, tor(0.17, 0.03), F.char, [0, 0.38, 0], { r: [Math.PI / 2, 0, 0], s: [1, 0.85, 1] });
      for (const s of [-1, 1]) add(g, cap(0.022, 0.12), F.char, [0.05 + s * 0.035, 0.31, 0.15], { r: [0, 0, s * 0.25] });
      thread(g, [V(-0.13, 0.6, 0.11), V(0, 0.47, 0.172), V(0.13, 0.6, 0.11)], F.oat, 0.008);
      yarnCap(g, [0, 0.89, -0.02], d.hr, F.char, -0.5);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; add(g, cone(0.05, 0.14), F.char, [Math.sin(a) * 0.17, 1.13 - Math.abs(a) * 0.05, -0.06 - Math.cos(a) * 0.04], { r: [-0.4, 0, -a * 0.6] }); }
      add(g, tor(0.262, 0.025), F.red, [0, 0.97, -0.01], { r: [Math.PI / 2 - 0.25, 0, 0] });
      for (const s of [-1, 1]) add(g, cap(0.02, 0.12), F.red, [s * 0.04 - 0.02, 0.92, -0.27], { r: [0.3, 0, s * 0.5] });
      d.legs[1].rotation.z = 1.3;
      d.arms[0].rotation.z = -2.0; d.arms[1].rotation.z = 1.0;
      g.position.x = -0.06;
      return g;
    },
    5() { // Ozosnel: a stubby plush horse with a stitched saddle blanket and a felt carrot
      const q = quad({ body: 0xe7e3ea, snout: F.oat, hoof: F.slate, mane: [F.slate, 0x7d87a0] });
      ell(q.g, [0, 0.45, 0], [0.15, 0.225, 0.215], F.red);
      seam(q.g, [0, 0.45, 0], [0.15, 0.225, 0.215], Math.PI / 2, -0.2, 1.2, 8);
      const carrot = add(q.head, cone(0.035, 0.18), F.terra, [0.1, -0.12, 0.2], { r: [0, 0, -1.4] });
      for (let i = 0; i < 2; i++) dash(carrot, V(-0.03, 0.02 - i * 0.05, 0.02), V(0.03, 0.02 - i * 0.05, 0.02));
      for (const s of [-1, 1]) add(q.head, cap(0.012, 0.05), F.moss, [-0.0, -0.11, 0.2], { r: [0, 0, 1.4 + s * 0.4] });
      return q.wrap;
    },
    6() { // chocolate N: a stitched plush letter with a gold foil wrapper and a bow
      const g = new T.Group();
      for (const x of [-0.24, 0.24]) {
        add(g, rbox(0.2, 0.78, 0.2), F.cocoa, [x, 0.47, 0]);
        dashed(g, [V(x - 0.06, 0.16, 0.101), V(x - 0.06, 0.8, 0.101), V(x + 0.06, 0.8, 0.101), V(x + 0.06, 0.16, 0.101)], { color: F.oat });
      }
      add(g, rbox(0.2, 0.86, 0.19), 0x8d6249, [0, 0.47, 0], { r: [0, 0, 0.55] });
      add(g, rbox(0.76, 0.22, 0.24), F.gold, [0, 0.15, 0]);
      const zig = []; for (let i = 0; i <= 12; i++) zig.push(V(-0.36 + i * 0.06, 0.22 + (i % 2) * 0.03, 0.122));
      thread(g, zig, F.thread, 0.006);
      bow(g, -0.24, 0.9, 0.1, F.rose, 1.2);
      face(g, flatAt(0, 0.5, 0.1, V(0, 0, 1)), 0.85);
      return g;
    },
    7() { // Twirl: a rag doll in a puffy felt tutu with a yarn bun
      const d = doll({ top: F.rose, bottom: F.blush, shoes: F.berry, armsUp: true });
      const g = d.g;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ell(g, [Math.sin(a) * 0.2, 0.36, Math.cos(a) * 0.18], [0.11, 0.05, 0.08], i % 2 ? F.blush : F.cream, { r: [0, a, 0] }); }
      yarnCap(g, [0, 0.88, -0.02], d.hr, F.cocoa);
      add(g, sph(0.11), F.cocoa, [0, 1.15, -0.06]);
      bow(g, 0, 1.08, 0.04, F.berry);
      return g;
    },
    8() { // Pip: a sitting plush pup with floppy ears, an eye patch and a rescue badge
      const p = sitter({ body: F.oat, belly: F.cream, paw: F.cream, snout: true, snoutColor: F.cream });
      const g = p.g;
      patch(g, ellAt(p.head, p.hr, 0.12)(-0.11, 0.01, 0.002), 0.075, 0.07, F.cocoa, 0.3);
      for (const s of [-1, 1]) ell(g, [s * 0.25, 0.7, -0.01], [0.07, 0.17, 0.05], F.cocoa, { r: [0, 0, s * 0.28] });
      add(g, sph(0.035), F.char, [0, 0.69, 0.285]);
      thread(g, [V(-0.03, 0.62, 0.27), V(0, 0.64, 0.278), V(0.03, 0.62, 0.27)], F.thread, 0.006);
      add(g, tor(0.17, 0.03), F.sky, [0, 0.56, 0.01], { r: [Math.PI / 2 - 0.2, 0, 0] });
      const tag = add(g, cyl(0.045, 0.045, 0.02), F.gold, [0, 0.5, 0.19], { r: [Math.PI / 2 - 0.2, 0, 0] });
      patch(g, surf([0, 0.3, -0.02], [0.26, 0.28, 0.24], 0.15, 0.42, 0.004), 0.06, 0.06, F.cream);
      for (const r of [0, Math.PI / 2]) patch(g, surf([0, 0.3, -0.02], [0.26, 0.28, 0.24], 0.15, 0.42, 0.007), 0.04, 0.012, F.red, r);
      add(g, cap(0.035, 0.1), F.oat, [0, 0.2, -0.27], { r: [-0.7, 0, 0] });
      void tag;
      return g;
    },
    9() { // Lovey: a pillow heart with dangly legs and a felt plaster
      const g = new T.Group();
      add(g, extrude('fheart', heartShape(), 0.12, 0.09), F.rose, [0, 0.66, 0], { s: 1.1 });
      dashed(g, heartShape().getPoints(10).map((p) => V(p.x * 0.95, 0.66 + p.y * 0.95, 0.167)), { closed: true });
      for (const s of [-1, 1]) {
        add(g, cap(0.035, 0.14), F.rose, [s * 0.11, 0.2, 0]);
        ell(g, [s * 0.11, 0.06, 0.03], [0.065, 0.05, 0.09], F.berry);
        add(g, cap(0.035, 0.12), F.rose, [s * 0.5, 0.62, 0], { r: [0, 0, s * 0.9] });
      }
      patch(g, flatAt(0.26, 0.86, 0.165)(0, 0, 0.004), 0.08, 0.035, F.cream, -0.6);
      face(g, flatAt(0, 0.67, 0.165), 1.1);
      return g;
    },
    10() { // Bobby: a mint plush balloon with panel seams and a yarn string
      const g = new T.Group(), c = [0, 0.82, 0], r = [0.3, 0.34, 0.29];
      ell(g, c, r, F.mint);
      for (const b of [-0.8, 0.8]) seam(g, c, r, b, -1.25, 1.3);
      add(g, cone(0.06, 0.08), F.mint, [0, 0.46, 0], { r: [Math.PI, 0, 0] });
      add(g, tor(0.035, 0.016), F.moss, [0, 0.43, 0], { r: [Math.PI / 2, 0, 0] });
      const s = []; for (let i = 0; i <= 8; i++) s.push(V(Math.sin(i * 1.3) * 0.04, 0.42 - i * 0.05, 0));
      thread(g, s, F.oat, 0.01);
      add(g, extrude('fheart-s', heartShape(), 0.03, 0.02), F.rose, [0.02, 0.03, 0], { s: 0.18 });
      patch(g, surf(c, r, 0.55, -0.55, 0.003), 0.05, 0.08, F.cream, 0.5);
      face(g, ellAt(c, r, -0.02), 1.1);
      return g;
    },
    11() { // Mittens: a dusty-blue plush kitty with white mitten paws and stitched whiskers
      const k = sitter({ body: 0x9aa3b8, belly: F.cream, paw: F.cream, snout: true, snoutColor: F.cream, snoutR: [0.11, 0.07, 0.07], headR: [0.27, 0.22, 0.22] });
      const g = k.g;
      for (const s of [-1, 1]) {
        add(g, cone(0.085, 0.14), 0x9aa3b8, [s * 0.16, 0.94, 0], { r: [0, 0, -s * 0.4] });
        add(g, cone(0.05, 0.08), F.blush, [s * 0.155, 0.925, 0.035], { r: [0, 0, -s * 0.4], s: [1, 1, 0.4], line: false });
        for (const t of [-0.12, 0.05]) thread(g, [V(s * 0.1, 0.665 + t * 0.2, 0.25), V(s * 0.3, 0.68 + t * 0.6, 0.18)], F.thread, 0.005);
      }
      add(g, cone(0.03, 0.035), F.rose, [0, 0.69, 0.272], { r: [Math.PI, 0, 0] });
      const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 6 - 1; pts.push(V(t * 0.04, 0.645 - Math.abs(Math.sin(Math.PI * t)) * 0.018, 0.268 - Math.abs(t) * 0.012)); }
      thread(g, pts, F.thread, 0.005);
      tube(g, [[0.2, 0.06, -0.15], [0.36, 0.1, 0.0], [0.38, 0.28, 0.08], [0.3, 0.4, 0.1]], 0.05, 0.04, 0x9aa3b8, 10);
      return g;
    },
    12() { // Jingle: a rag-doll elf with a floppy hat, felt ears and a zigzag tunic
      const d = doll({ skin: F.skin4, top: F.forest, bottom: F.red, shoes: F.forest });
      const g = d.g;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; add(g, cone(0.045, 0.09), F.forest, [Math.sin(a) * 0.17, 0.3, Math.cos(a) * 0.15], { r: [Math.PI, 0, 0] }); }
      add(g, tor(0.19, 0.025), F.mustard, [0, 0.4, 0], { r: [Math.PI / 2, 0, 0], s: [1, 0.85, 1] });
      for (const s of [-1, 1]) add(g, cone(0.05, 0.15), F.skin4, [s * 0.29, 0.88, 0], { r: [0, 0, -s * 1.35] });
      for (let i = 0; i < 5; i++) add(g, sph(0.05), F.terra, [-0.2 + i * 0.1, 0.99 - Math.abs(i - 2) * 0.012, 0.15 - Math.abs(i - 2) * 0.04]);
      add(g, hemiTop(), F.forest, [0, 0.95, -0.01], { s: [0.27, 0.22, 0.26] });
      const tip = tube(g, [[0, 1.1, -0.02], [-0.06, 1.25, -0.04], [-0.2, 1.3, -0.05], [-0.32, 1.22, -0.03], [-0.36, 1.1, 0]], 0.17, 0.05, F.forest, 12);
      add(g, sph(0.055), F.gold, [tip.x, tip.y - 0.06, tip.z]);
      add(g, tor(0.265, 0.035), F.red, [0, 0.96, -0.01], { r: [Math.PI / 2, 0, 0] });
      return g;
    },
    13() { // gold medal: a pillow disc with a star patch, a smile and felt ribbons
      const g = new T.Group(), c = [0, 0.4, 0], r = [0.27, 0.27, 0.085];
      add(g, rbox(0.13, 0.52, 0.03), F.sky, [-0.09, 0.84, -0.03], { r: [0, 0, -0.32] });
      add(g, rbox(0.13, 0.52, 0.03), F.berry, [0.09, 0.84, -0.03], { r: [0, 0, 0.32] });
      ell(g, c, r, F.gold);
      const ring = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, x = Math.cos(a) * 0.22, y = Math.sin(a) * 0.22; ring.push(V(x, 0.4 + y, 0.085 * Math.sqrt(1 - (0.22 / 0.27) ** 2) + 0.004)); }
      dashed(g, ring, { closed: true });
      add(g, extrude('fstar-m', starShape(0.08, 0.04), 0.01, 0.006), F.cream, [0, 0.5, 0.082]);
      face(g, flatAt(0, 0.36, 0.085), 0.9);
      return g;
    },
    14() { // Flurry: a two-ball plush snowman in a knitted beanie and striped scarf
      const g = new T.Group(), hc = [0, 0.72, 0], hr = [0.23, 0.22, 0.22];
      ell(g, [0, 0.29, 0], [0.3, 0.28, 0.28], F.cream);
      ell(g, hc, hr, F.cream);
      for (const y of [0.34, 0.2]) add(g, cyl(0.03, 0.03, 0.02), F.char, [0, y, 0.27 + (0.29 - y) * 0.1], { r: [Math.PI / 2, 0, 0] });
      add(g, tor(0.19, 0.04), F.berry, [0, 0.53, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, tor(0.185, 0.03), F.cream, [0, 0.53, 0], { r: [Math.PI / 2, 0, 0], s: [1.02, 1.02, 0.6] });
      add(g, rbox(0.08, 0.22, 0.03), F.berry, [0.12, 0.43, 0.2], { r: [0.2, 0, 0.25] });
      for (let i = 0; i < 3; i++) dash(g, V(0.09 + i * 0.025 + 0.03 * 0.25, 0.31, 0.225), V(0.09 + i * 0.025, 0.27, 0.23), F.berry, 0.008);
      add(g, hemiTop(), F.sky, [0, 0.79, -0.01], { s: [0.245, 0.22, 0.245], r: [-0.15, 0, 0] });
      add(g, tor(0.235, 0.035), 0xa9c4de, [0, 0.8, 0], { r: [Math.PI / 2 - 0.15, 0, 0] });
      add(g, sph(0.07), F.cream, [0, 1.03, -0.04]);
      add(g, cone(0.04, 0.15), F.terra, [0, 0.7, 0.27], { r: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) {
        add(g, cap(0.055, 0.12), F.cream, [s * 0.31, 0.4, 0], { r: [0, 0, s * 1.0] });
        add(g, sph(0.06), F.berry, [s * 0.4, 0.46, 0]);
      }
      face(g, ellAt(hc, hr, 0.08), 0.9, { my: -0.12, mw: 0.045 });
      return g;
    },
    15() { // rainbow: six puffy felt arches with two cloud friends
      const g = new T.Group();
      [0xd9645b, 0xe8955a, 0xe8c45a, 0x8fbf7f, 0x7fa8d1, 0x9b84c2].forEach((c, i) => add(g, tor(0.5 - i * 0.072, 0.036, Math.PI), c, [0, 0.2, 0], { s: [1, 1, 0.8] }));
      for (const s of [-1, 1]) {
        add(g, sph(0.13), F.cream, [s * 0.32, 0.18, 0.03]);
        add(g, sph(0.1), F.cream, [s * 0.32 + 0.12, 0.13, 0.03]);
        add(g, sph(0.1), F.cream, [s * 0.32 - 0.12, 0.13, 0.03]);
        face(g, ellAt([s * 0.32, 0.18, 0.03], [0.13, 0.13, 0.13], 0), 0.6);
      }
      return g;
    },
    16() { // Pearl: an open plush clam holding a smiling pearl
      const g = new T.Group(), r = [0.4, 0.18, 0.32];
      add(g, hemiBot(), F.blush, [0, 0.2, 0], { s: r });
      ell(g, [0, 0.2, 0], [0.39, 0.012, 0.31], 0xf8d6cf, { line: false });
      for (const b of [-0.9, -0.45, 0, 0.45, 0.9]) seam(g, [0, 0.2, 0], r, b, -1.2, -0.1, 8);
      const lid = new T.Group(); lid.position.set(0, 0.2, -0.3); lid.rotation.x = -0.75; g.add(lid);
      add(lid, hemiTop(), F.blush, [0, 0, 0.3], { s: [0.4, 0.2, 0.32] });
      ell(lid, [0, 0, 0.3], [0.39, 0.012, 0.31], 0xf8d6cf, { line: false });
      for (const b of [-0.9, -0.45, 0, 0.45, 0.9]) seam(lid, [0, 0, 0.3], [0.4, 0.2, 0.32], b, 0.15, 1.2, 8);
      const pc = [0, 0.34, 0.06], pr = [0.15, 0.15, 0.15];
      ell(g, pc, pr, 0xf7f2ec);
      face(g, ellAt(pc, pr, 0), 0.75);
      return g;
    },
    17() { // golden microphone: a plush mic with a stitched grille and a cushion base
      const g = new T.Group(), c = [0, 0.74, 0], r = [0.17, 0.17, 0.17];
      ell(g, [0, 0.05, 0], [0.17, 0.05, 0.17], F.plum);
      add(g, cap(0.055, 0.34), F.plum, [0, 0.32, 0]);
      add(g, tor(0.07, 0.025), F.mustard, [0, 0.56, 0], { r: [Math.PI / 2, 0, 0] });
      ell(g, c, r, F.mustard);
      for (const b of [-1.2, -0.6, 0.6, 1.2]) seam(g, c, r, b, -1.1, 1.1, 12);
      face(g, ellAt(c, r, -0.05), 0.8);
      add(g, extrude('fnote', (() => { const s = new T.Shape(); s.absellipse(0, 0, 0.05, 0.038, 0, Math.PI * 2); return s; })(), 0.02, 0.01), F.rose, [0.3, 0.92, 0]);
      add(g, cap(0.012, 0.13), F.rose, [0.345, 0.99, 0]);
      return g;
    },
    18() { // Christmas tree: a soft felt cone with a stitched garland and pom-pom ornaments
      const g = new T.Group(), R = 0.42, H = 0.95, base = 0.13, slope = Math.atan(R / H);
      add(g, cyl(0.13, 0.1, 0.14), F.terra, [0, 0.07, 0]);
      add(g, cone(R, H), F.forest, [0, base + H / 2, 0]);
      const rAt = (y) => R * (1 - (y - base) / H);
      const spiral = []; for (let i = 0; i <= 80; i++) { const t = i / 80, y = base + 0.08 + t * 0.7, a = t * Math.PI * 5 - 1.2; const r = rAt(y) + 0.004; spiral.push(V(Math.sin(a) * r, y, Math.cos(a) * r)); }
      dashed(g, spiral.filter((p) => p.z > -0.05), { color: F.cream });
      [[0.25, -0.9, F.berry], [0.3, 0.8, F.mustard], [0.52, -0.5, F.sky], [0.58, 0.6, F.rose], [0.78, 0.0, F.mustard], [0.2, 0.15, F.sky]].forEach(([y, a, c]) => add(g, sph(0.045), c, [Math.sin(a) * (rAt(y) + 0.02), y, Math.cos(a) * (rAt(y) + 0.02)]));
      add(g, extrude('fstar-t', starShape(0.13, 0.065), 0.03, 0.03), F.mustard, [0, 1.12, 0]);
      const n = V(0, Math.sin(slope), Math.cos(slope));
      face(g, (dx, dy, lift = 0.004) => ({ p: V(dx, 0.48 + dy, rAt(0.48 + dy) * Math.cos(dx / rAt(0.48))).addScaledVector(n, lift), n }), 0.85);
      return g;
    },
    19() { // Waddles: a slate plush penguin in a knitted scarf
      const g = new T.Group(), c = [0, 0.42, 0], r = [0.3, 0.38, 0.27];
      ell(g, c, r, F.slate);
      ell(g, [0, 0.36, 0.08], [0.23, 0.3, 0.21], F.cream);
      ell(g, [0, 0.56, 0.265], [0.07, 0.035, 0.07], F.mustard);
      for (const s of [-1, 1]) {
        ell(g, [s * 0.3, 0.42, 0], [0.06, 0.2, 0.12], F.slate, { r: [0, 0, s * 0.25] });
        ell(g, [s * 0.1, 0.03, 0.14], [0.09, 0.03, 0.11], F.mustard);
      }
      add(g, tor(0.295, 0.045), F.berry, [0, 0.47, 0], { r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1] });
      add(g, rbox(0.08, 0.22, 0.03), F.berry, [0.14, 0.35, 0.26], { r: [0.1, 0, 0.2] });
      face(g, ellAt(c, r, 0.48), 1, { mouth: false, gap: 0.095 });
      return g;
    },
    20() { // Crystal: a stitched felt snowflake ornament with a ribbon loop
      const g = new T.Group(), f = new T.Group(); f.position.y = 0.62; g.add(f);
      for (let k = 0; k < 6; k++) {
        const arm = new T.Group(); arm.rotation.z = (k * Math.PI) / 3; f.add(arm);
        add(arm, cap(0.05, 0.34), F.sky, [0, 0.3, 0], { s: [1, 1, 0.6] });
        for (const s of [-1, 1]) add(arm, cap(0.032, 0.1), F.ice, [s * 0.06, 0.36, 0], { r: [0, 0, -s * 0.8], s: [1, 1, 0.6] });
        dashed(arm, [V(0, 0.17, 0.032), V(0, 0.48, 0.032)], { color: F.cream, len: 0.025, gap: 0.02 });
      }
      ell(f, [0, 0, 0], [0.15, 0.15, 0.07], F.cream);
      add(g, tor(0.05, 0.012), F.rose, [0, 1.22, 0]);
      face(f, flatAt(0, 0, 0.068), 0.8);
      return g;
    },
    21() { // carousel pony: a plush pony on a striped felt pole
      const g = new T.Group();
      ell(g, [0, 0.05, 0], [0.27, 0.05, 0.27], F.rose);
      add(g, cyl(0.025, 0.025, 1.3), F.cream, [0, 0.68, 0]);
      const sp = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 12; sp.push(V(Math.sin(a) * 0.028, 0.1 + t * 1.2, Math.cos(a) * 0.028)); }
      thread(g, sp.filter((p) => p.z > -0.01), F.berry, 0.008);
      add(g, sph(0.05), F.mustard, [0, 1.35, 0]);
      const q = quad({ body: 0xf1cdd6, snout: 0xf8e0e6, hoof: F.mustard, mane: [F.lilac, F.mint] });
      ell(q.g, [0, 0.45, 0], [0.14, 0.225, 0.215], F.plum);
      q.wrap.scale.setScalar(0.74); q.wrap.position.y = 0.24; g.add(q.wrap);
      return g;
    },
    22() { // Rudy: a sitting cocoa plush reindeer with felt antlers and a pom-pom nose
      const r = sitter({ body: F.cocoa, belly: F.tan, paw: F.char, snout: true, snoutColor: F.tan });
      const g = r.g;
      for (const s of [-1, 1]) {
        add(g, cap(0.032, 0.22), F.oat, [s * 0.15, 1.04, -0.03], { r: [0, 0, -s * 0.45] });
        add(g, cap(0.026, 0.09), F.oat, [s * 0.26, 1.08, -0.03], { r: [0, 0, -s * 1.3] });
        add(g, cap(0.026, 0.08), F.oat, [s * 0.18, 1.18, -0.03], { r: [0, 0, s * 0.2] });
        ell(g, [s * 0.27, 0.86, -0.01], [0.08, 0.04, 0.03], F.cocoa, { r: [0, 0, -s * 0.4] });
      }
      add(g, sph(0.065), F.red, [0, 0.7, 0.27]);
      add(g, tor(0.17, 0.03), F.forest, [0, 0.56, 0.01], { r: [Math.PI / 2 - 0.2, 0, 0] });
      add(g, sph(0.045), F.gold, [0, 0.5, 0.2]);
      dash(g, V(-0.02, 0.49, 0.244), V(0.02, 0.49, 0.244));
      return g;
    },
    23() { // Chip: a pillow cookie with felt chocolate chips and a stitched edge
      const g = new T.Group(), c = [0, 0.5, 0], r = [0.34, 0.34, 0.1], at = ellAt(c, r, 0);
      for (const s of [-1, 1]) {
        add(g, cap(0.045, 0.12), F.cocoa, [s * 0.13, 0.1, 0]);
        add(g, cap(0.04, 0.13), F.cocoa, [s * 0.41, 0.54, 0], { r: [0, 0, s * 1.1] });
      }
      ell(g, c, r, F.tan);
      const ring = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; ring.push(V(Math.cos(a) * 0.29, 0.5 + Math.sin(a) * 0.29, 0.1 * Math.sqrt(1 - (0.29 / 0.34) ** 2) + 0.004)); }
      dashed(g, ring, { closed: true });
      for (const [x, y, rz] of [[-0.17, 0.16, 0.4], [0.16, 0.18, -0.3], [-0.2, -0.1, 1], [0.19, -0.13, 0.2], [0, 0.22, 0]]) patch(g, at(x, y, 0.003), 0.035, 0.028, F.char, rz);
      face(g, at, 0.9);
      return g;
    },
    24() { // Santa: a round plush Santa with a pom-pom beard and a floppy stocking cap
      const g = new T.Group(), bc = [0, 0.36, 0], br = [0.34, 0.33, 0.3];
      for (const s of [-1, 1]) ell(g, [s * 0.13, 0.06, 0.1], [0.11, 0.07, 0.14], F.char);
      ell(g, bc, br, F.red);
      add(g, tor(0.33, 0.035), F.char, [0, 0.33, 0], { r: [Math.PI / 2, 0, 0], s: [1, 0.9, 1] });
      add(g, rbox(0.11, 0.09, 0.03), F.gold, [0, 0.33, 0.3]);
      seam(g, bc, br, 0, -1.0, -0.15, 6);
      for (const s of [-1, 1]) {
        ell(g, [s * 0.33, 0.42, 0.02], [0.08, 0.13, 0.08], F.red, { r: [0, 0, s * 0.6] });
        add(g, tor(0.06, 0.025), F.cream, [s * 0.4, 0.32, 0.02], { r: [Math.PI / 2, 0, s * 0.6] });
        add(g, sph(0.065), F.forest, [s * 0.43, 0.27, 0.03]);
      }
      const hc = [0, 0.82, 0], hr = [0.24, 0.23, 0.22];
      ell(g, hc, hr, F.skin);
      ell(g, [0, 0.66, 0.1], [0.2, 0.17, 0.13], F.cream);
      for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) add(g, sph(0.075), F.cream, [Math.sin(a) * 0.2, 0.58 - Math.cos(a) * 0.06 + Math.abs(a) * 0.05, 0.12 + Math.cos(a) * 0.04]);
      for (const s of [-1, 1]) ell(g, [s * 0.065, 0.755, 0.2], [0.075, 0.035, 0.035], F.cream, { r: [0, 0, -s * 0.3] });
      add(g, sph(0.04), F.rose, [0, 0.8, 0.225]);
      face(g, ellAt(hc, hr, 0.2), 1, { mouth: false, gap: 0.105 });
      for (const s of [-1, 1]) ell(g, [s * 0.1, 0.93, 0.19], [0.045, 0.018, 0.018], F.cream, { r: [0, 0, s * 0.15] });
      add(g, hemiTop(), F.red, [0, 0.98, 0], { s: [0.235, 0.2, 0.225] });
      const tip = tube(g, [[0, 1.08, -0.01], [0.07, 1.2, -0.03], [0.18, 1.25, -0.04], [0.29, 1.2, -0.03], [0.34, 1.07, -0.01]], 0.16, 0.055, F.red, 12);
      add(g, sph(0.075), F.cream, [tip.x + 0.01, tip.y - 0.08, tip.z]);
      add(g, tor(0.235, 0.055), F.cream, [0, 0.98, 0], { r: [Math.PI / 2, 0, 0] });
      return g;
    },
    25() { // the big present: a soft pillow box with a floppy felt bow
      const g = new T.Group();
      add(g, rbox(0.6, 0.48, 0.58), F.sage, [0, 0.25, 0]);
      add(g, rbox(0.13, 0.5, 0.6), F.rose, [-0.16, 0.25, 0], { line: false });
      for (const x of [-0.21, -0.11]) dashed(g, [V(x, 0.08, 0.303), V(x, 0.42, 0.303)], { color: F.cream });
      for (const s of [-1, 1]) ell(g, [-0.16 + s * 0.13, 0.56, 0], [0.13, 0.08, 0.05], F.rose, { r: [0, 0, s * 0.4] });
      add(g, sph(0.055), F.berry, [-0.16, 0.53, 0.02]);
      face(g, flatAt(0.08, 0.27, 0.29), 1.1);
      return g;
    },
  };

  register('felt', BUILD);
})();
