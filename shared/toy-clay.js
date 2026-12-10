/* Neko's Advent — the Clay toys: chunky stop-motion figures.
   Big googly eyes that each look a different way, thick brows, toothy grins, blob noses, big
   feet and rich, glossy colors. Parts are gently lumpy, as if shaped by hand. */
(function () {
  'use strict';
  if (!(window.Toys && window.Toys.style)) return;
  const { T, G, add, sph, cap, cone, cyl, tor, extrude, rbox, starShape, heartShape } = window.Toys.kit;
  const { surf, stick, own, register } = window.Toys.style;

  const K = {
    crimson: 0xc8102e, tomato: 0xe8442e, sun: 0xffb400, leaf: 0x3fa34d, dkleaf: 0x22703a, teal: 0x00897b,
    royal: 0x1e5bc6, sky: 0x6cc4ff, grape: 0x7b2fbf, lav: 0xb28dde, hot: 0xe84a8a, pink: 0xff9ec4,
    tang: 0xff7a00, choc: 0x5d3a1a, cream: 0xfff3d6, white: 0xf7f4ee, black: 0x1f1a24, gray: 0x9aa0ab,
    gold: 0xe8a317, mouth: 0x5a1020, mint: 0x6fd6c8,
    skin: 0xf6b89a, skinB: 0x9a5b3a, skinC: 0xd9925f, skinD: 0x5e3a24,
  };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const Zn = V(0, 0, 1);
  const hemiTop = () => G('hemiTop', () => new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2));
  const hemiBot = () => G('hemiBot', () => new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
  const ell = (par, c, r, color, o = {}) => add(par, sph(1), color, c, { ...o, s: r });
  const flatAt = (x, y, z) => (dx = 0, dy = 0) => ({ p: V(x + dx, y + dy, z), n: Zn });
  const ellAt = (c, r) => (a, b = 0, lift = 0) => surf(c, r, a, b, lift);

  // ---------------------------------------------------------------- googly eyes, brows, grins
  const eyeWhite = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const eyeBlack = new T.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });
  function feat(par, at) { const g = new T.Group(); g.position.copy(at.p); stick(g, at.n); par.add(g); return g; }
  const shine = new T.MeshBasicMaterial({ color: 0xffffff });
  function googly(par, at, r, look) {
    const f = feat(par, at);
    const w = new T.Mesh(sph(r), eyeWhite); w.position.z = r * 0.3; f.add(w);
    const d = V(look[0] * 0.3, look[1] * 0.3, 1).normalize();
    const p = new T.Mesh(sph(r * 0.62), eyeBlack); p.position.copy(d).multiplyScalar(r * 0.5); p.position.z += r * 0.3; f.add(p);
    const h = new T.Mesh(sph(r * 0.17), shine); h.position.set(p.position.x + r * 0.2, p.position.y + r * 0.22, p.position.z + r * 0.5); f.add(h);
    return own(f);
  }
  // two eyes looking the same way, a little up and toward her
  function eyes(par, atL, atR, r = 0.07, look = [0.15, 0.3]) { googly(par, atL, r * 0.85, look); googly(par, atR, r * 0.85, look); }
  function brow(par, at, w, rz, color = K.black) { const f = feat(par, at); add(f, cap(0.018, w), color, [0, 0, 0.02], { r: [0, 0, Math.PI / 2 + rz] }); return f; }
  // an open "D" smile with a tongue; teeth only where a toy asks for them
  function grin(par, at, w = 0.1, o = {}) {
    const f = feat(par, at);
    add(f, hemiBot(), K.mouth, [0, w * 0.18, 0.005], { s: [w * 0.9, w * 0.62, 0.03] });
    const n = o.teeth ?? 0;
    for (let i = 0; i < n; i++) add(f, rbox(w * 0.36, w * 0.2, 0.025), K.white, [(i - (n - 1) / 2) * w * 0.4, w * 0.08, 0.024]);
    if (o.tongue !== false) ell(f, [0, -w * 0.22, 0.022], [w * 0.4, w * 0.16, 0.018], 0xff6f8f);
    return f;
  }
  function cheeks(par, atL, atR, r = 0.045) { for (const at of [atL, atR]) ell(feat(par, at), [0, 0, 0], [r, r * 0.7, r * 0.35], 0xff7a9a); }

  // ---------------------------------------------------------------- body templates
  function kid(o) {
    const g = new T.Group(), skin = o.skin ?? K.skin, legs = [], arms = [];
    for (const s of [-1, 1]) {
      const leg = new T.Group(); leg.position.set(s * 0.09, 0.27, 0); g.add(leg);
      add(leg, cap(0.065, 0.1), o.bottom ?? o.top, [0, -0.1, 0]);
      ell(leg, [0, -0.21, 0.05], [0.1, 0.065, 0.15], o.shoes ?? K.black);
      legs.push(leg);
    }
    ell(g, [0, 0.43, 0], [0.21, 0.2, 0.18], o.top);
    for (const s of [-1, 1]) {
      const arm = new T.Group(); arm.position.set(s * 0.18, 0.53, 0); g.add(arm);
      add(arm, cap(0.055, 0.13), o.sleeve ?? o.top, [0, -0.1, 0]);
      add(arm, sph(0.07), o.hands ?? skin, [0, -0.22, 0]);
      arm.rotation.z = s * (o.armsUp ? 2.5 : 0.5);
      arms.push(arm);
    }
    const head = [0, 0.86, 0], hr = [0.3, 0.27, 0.27], at = ellAt(head, hr);
    ell(g, head, hr, skin);
    add(g, sph(0.075), skin, at(-0.05, 0, 0.03).p.toArray());
    if (o.face !== false) {
      eyes(g, at(0.28, -0.32, -0.01), at(0.28, 0.32, -0.01), 0.075);
      grin(g, at(-0.42, 0, -0.01), 0.1);
      cheeks(g, at(-0.2, -0.62), at(-0.2, 0.62));
    }
    return { g, legs, arms, head, hr, at };
  }

  function beast(o) {
    const wrap = new T.Group(), g = new T.Group(); wrap.add(g); g.rotation.y = -0.6;
    ell(g, [0, 0.42, 0], [0.34, 0.24, 0.23], o.body);
    for (const [x, z] of [[0.2, 0.11], [0.2, -0.11], [-0.2, 0.11], [-0.2, -0.11]]) {
      add(g, cyl(0.08, 0.09, 0.22), o.body, [x, 0.17, z]);
      ell(g, [x + 0.02, 0.05, z], [0.11, 0.06, 0.1], o.hoof);
    }
    add(g, cap(0.12, 0.14), o.body, [0.25, 0.6, 0], { r: [0, 0, -0.55] });
    const head = new T.Group(); head.position.set(0.34, 0.82, 0); head.rotation.y = 0.85; g.add(head);
    const hr = [0.21, 0.2, 0.2];
    ell(head, [0, 0, 0], hr, o.body);
    const sc = [0, -0.08, 0.17], sr = o.snoutR ?? [0.16, 0.12, 0.13];
    ell(head, sc, sr, o.snout);
    const s = ellAt(sc, sr);
    if (o.nose) add(head, sph(0.06), o.nose, s(0.25, 0, 0.02).p.toArray());
    else for (const k of [-1, 1]) ell(feat(head, s(0.35, k * 0.35)), [0, 0, 0], [0.022, 0.03, 0.015], K.black);
    grin(head, s(-0.45, 0), 0.08, { tongue: !!o.tongue, teeth: o.teeth ?? 0 });
    if (o.tongue) ell(head, [0.03, -0.2, 0.25], [0.045, 0.07, 0.025], 0xff6f8f, { r: [0.4, 0, 0.2] });
    const h = ellAt([0, 0, 0], hr);
    eyes(head, h(0.45, -0.38), h(0.45, 0.38), 0.065);
    for (const k of [-1, 1]) {
      if (o.flop) ell(head, [k * 0.2, -0.02, -0.02], [0.06, 0.15, 0.09], o.ear ?? o.body, { r: [0, 0, k * 0.3] });
      else add(head, cone(0.06, 0.14), o.ear ?? o.body, [k * 0.11, 0.2, -0.04], { r: [0, 0, -k * 0.35] });
    }
    return { wrap, g, head };
  }
  // a rolled clay snake along a curve
  function roll(par, pts, r, color, n = 10) {
    const c = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
    for (let i = 0; i <= n; i++) add(par, sph(r), color, c.getPoint(i / n).toArray());
    return c.getPoint(1);
  }

  // ---------------------------------------------------------------- the 25 clay toys
  const BUILD = {
    1() { // Twinkle: a fat clay star that stands on its own two feet
      const g = new T.Group();
      for (const s of [-1, 1]) { add(g, cap(0.05, 0.16), K.sun, [s * 0.11, 0.26, 0]); ell(g, [s * 0.12, 0.06, 0.06], [0.1, 0.06, 0.14], K.tang); }
      add(g, extrude('kstar', starShape(0.45, 0.24), 0.18, 0.08), K.sun, [0, 0.7, 0]);
      const at = flatAt(0, 0, 0.17);
      eyes(g, at(-0.09, 0.78), at(0.09, 0.78), 0.08);
      for (const s of [-1, 1]) brow(g, at(s * 0.09, 0.88), 0.06, s * 0.2);
      grin(g, at(0, 0.62), 0.1);
      return g;
    },
    2() { // Marina: a clay mermaid with big purple hair, sitting on a rock
      const g = new T.Group();
      ell(g, [0, 0.13, -0.02], [0.32, 0.15, 0.26], K.gray);
      ell(g, [-0.15, 0.2, 0.1], [0.12, 0.09, 0.1], 0x8a909b);
      const tip = roll(g, [[0, 0.36, 0], [0.06, 0.28, 0.12], [0.18, 0.28, 0.2], [0.3, 0.33, 0.22]], 0.12, K.teal, 8);
      for (const s of [-1, 1]) ell(g, [tip.x + 0.08, tip.y + s * 0.07, tip.z], [0.1, 0.05, 0.04], 0x006b60, { r: [0, 0, s * 0.6] });
      ell(g, [0, 0.52, 0], [0.17, 0.16, 0.15], K.skinB);
      for (const s of [-1, 1]) ell(g, [s * 0.07, 0.56, 0.12], [0.06, 0.05, 0.04], K.hot);
      for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * 0.15, 0.6, 0); a.rotation.z = s * 0.7; g.add(a); add(a, cap(0.05, 0.13), K.skinB, [0, -0.1, 0]); }
      const head = [0, 0.86, 0], hr = [0.25, 0.24, 0.23], at = ellAt(head, hr);
      for (const [x, y, z, r] of [[0, 1.04, -0.06, 0.16], [-0.2, 0.96, -0.08, 0.13], [0.2, 0.96, -0.08, 0.13], [-0.24, 0.76, -0.1, 0.12], [0.24, 0.76, -0.1, 0.12], [-0.2, 0.58, -0.1, 0.1], [0.2, 0.58, -0.1, 0.1], [0, 0.86, -0.16, 0.2]]) add(g, sph(r), K.grape, [x, y, z]);
      ell(g, head, hr, K.skinB);
      add(g, sph(0.065), K.skinB, at(-0.05, 0, 0.03).p.toArray());
      add(g, extrude('kstar-s', starShape(0.08, 0.04), 0.03, 0.02), K.sun, [0.17, 1.08, 0.08], { r: [0, 0.3, 0.3] });
      eyes(g, at(0.28, -0.32), at(0.28, 0.32), 0.07);
      grin(g, at(-0.42, 0), 0.09);
      return g;
    },
    3() { // Sparkle: a chunky lavender unicorn with a rolled rainbow mane
      const b = beast({ body: K.lav, snout: K.pink, hoof: K.grape });
      add(b.head, cone(0.06, 0.28), K.gold, [0, 0.27, 0.06], { r: [0.3, 0, 0] });
      for (let i = 0; i < 3; i++) add(b.head, tor(0.05 - i * 0.012, 0.014), K.sun, [0, 0.19 + i * 0.07, 0.035 + i * 0.022], { r: [Math.PI / 2 + 0.3, 0, 0] });
      [K.crimson, K.tang, K.sun, K.leaf, K.royal, K.grape].forEach((c, i) => add(b.g, cap(0.04, 0.12), c, [0.14 + i * 0.04, 0.62 + i * 0.07, -0.05], { r: [0, 0, -0.9] }));
      [K.hot, K.sun, K.sky].forEach((c, i) => add(b.g, cap(0.045, 0.24), c, [-0.38, 0.38, -0.05 + i * 0.05], { r: [0, 0, -0.4 + i * 0.15] }));
      return b.wrap;
    },
    4() { // Kicky: a big-headed clay kid mid-kick, shouting hi-yah
      const k = kid({ top: K.white, bottom: K.white, shoes: K.skinC, skin: K.skinC, face: false });
      const g = k.g, at = k.at;
      add(g, tor(0.18, 0.035), K.black, [0, 0.36, 0], { r: [Math.PI / 2, 0, 0], s: [1, 0.88, 1] });
      for (const s of [-1, 1]) add(g, cap(0.03, 0.12), K.black, [0.05 + s * 0.04, 0.28, 0.16], { r: [0, 0, s * 0.3] });
      add(g, hemiTop(), K.black, [0, 0.9, -0.02], { s: [0.32, 0.25, 0.3], r: [-0.4, 0, 0] });
      eyes(g, at(0.25, -0.32, -0.01), at(0.25, 0.32, -0.01), 0.07, [0.5, 0.2]);
      for (const s of [-1, 1]) brow(g, at(0.5, s * 0.32), 0.08, s * -0.2);
      const m = feat(g, at(-0.4, 0, -0.01)); ell(m, [0, 0, 0.01], [0.065, 0.06, 0.035], K.mouth); add(m, rbox(0.08, 0.025, 0.02), K.white, [0, 0.04, 0.03]);
      add(g, sph(0.075), K.skinC, at(-0.08, 0, 0.03).p.toArray());
      k.legs[1].rotation.z = 1.35;
      k.arms[0].rotation.z = -2.0; k.arms[1].rotation.z = 1.0;
      g.position.x = -0.06;
      return g;
    },
    5() { // Ozosnel: a dappled gray clay horse with a carrot in his grin
      const b = beast({ body: 0xc9ccd4, snout: 0xe3e5ea, hoof: K.black, teeth: 2 });
      for (const [x, y, z, r] of [[-0.18, 0.5, 0.2, 0.05], [-0.05, 0.42, 0.22, 0.04], [-0.24, 0.36, 0.19, 0.04], [0.1, 0.5, 0.21, 0.04], [-0.12, 0.3, 0.2, 0.035]]) ell(b.g, [x, y, z], [r, r, r * 0.4], 0x8f94a1);
      ell(b.g, [0, 0.45, 0], [0.16, 0.255, 0.245], K.crimson);
      for (const z of [-0.2, 0, 0.2]) add(b.g, sph(0.025), K.gold, [0, 0.69, z]);
      for (let i = 0; i < 5; i++) add(b.g, cap(0.04, 0.1), K.black, [0.14 + i * 0.045, 0.66 + i * 0.07, -0.08], { r: [0, 0, -0.9] });
      add(b.head, cone(0.04, 0.22), K.tang, [0.2, -0.16, 0.24], { r: [0, 0, -1.3] });
      for (const s of [-1, 1]) add(b.head, cap(0.015, 0.06), K.leaf, [0.32, -0.13 + s * 0.02, 0.24], { r: [0, 0, -1.3 + s * 0.5] });
      return b.wrap;
    },
    6() { // chocolate N: thick clay chocolate with drips and sprinkles
      const g = new T.Group();
      for (const x of [-0.24, 0.24]) add(g, rbox(0.22, 0.8, 0.24), K.choc, [x, 0.42, 0]);
      add(g, rbox(0.22, 0.88, 0.22), 0x6e4524, [0, 0.42, 0], { r: [0, 0, 0.55] });
      for (const [x, y, l] of [[-0.3, 0.8, 0.1], [-0.2, 0.78, 0.16], [0.2, 0.8, 0.12], [0.3, 0.79, 0.07]]) add(g, cap(0.025, l), 0x3e2410, [x, y - l / 2, 0.125]);
      const cols = [K.hot, K.sun, K.sky, K.white, K.leaf];
      for (let i = 0; i < 12; i++) add(g, cap(0.012, 0.03), cols[i % 5], [-0.3 + ((i * 37) % 60) / 100, 0.3 + ((i * 53) % 50) / 100, 0.125], { r: [0, 0, i * 1.3] });
      const at = flatAt(0, 0, 0.12);
      eyes(g, at(-0.08, 0.55), at(0.08, 0.55), 0.07);
      grin(g, at(0, 0.4), 0.09);
      return g;
    },
    7() { // Twirl: a clay dancer with a big puff of hair and a ruffled tutu
      const k = kid({ top: K.hot, bottom: K.pink, shoes: K.hot, armsUp: true, skin: K.skinD });
      const g = k.g;
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; ell(g, [Math.sin(a) * 0.22, 0.34, Math.cos(a) * 0.2], [0.09, 0.05, 0.08], i % 2 ? K.pink : K.hot, { r: [0, a, 0] }); }
      add(g, sph(0.3), K.black, [0, 0.95, -0.12]);
      for (const s of [-1, 1]) add(g, sph(0.13), K.black, [s * 0.24, 1.08, -0.06]);
      add(g, extrude('kheart-s', heartShape(), 0.04, 0.02), K.sun, [0.18, 1.06, 0.14], { s: 0.2, r: [0, 0.4, -0.3] });
      return g;
    },
    8() { // Pip: a spotty clay pup in a yellow rescue helmet, tongue out
      const b = beast({ body: K.white, snout: K.white, hoof: 0xd9d0c0, nose: K.black, flop: true, ear: K.choc, tongue: true, snoutR: [0.14, 0.11, 0.14] });
      for (const [x, y, z, r] of [[-0.15, 0.52, 0.18, 0.08], [0.08, 0.4, 0.21, 0.06], [-0.25, 0.35, 0.16, 0.05]]) ell(b.g, [x, y, z], [r, r, r * 0.4], K.choc);
      add(b.head, hemiTop(), K.sun, [0, 0.08, -0.02], { s: [0.22, 0.18, 0.22] });
      add(b.head, tor(0.2, 0.025), 0xe09600, [0, 0.08, 0.0], { r: [Math.PI / 2, 0, 0] });
      ell(b.head, [0, 0.2, 0.14], [0.05, 0.035, 0.02], K.crimson);
      add(b.g, tor(0.12, 0.03), K.crimson, [0.26, 0.62, 0], { order: 'ZXY', r: [Math.PI / 2, 0, -0.55] });
      add(b.g, cap(0.04, 0.14), K.white, [-0.36, 0.56, 0], { r: [0, 0, 0.7] });
      return b.wrap;
    },
    9() { // Lovey: a chunky clay heart with stubby arms and big sneakers
      const g = new T.Group();
      for (const s of [-1, 1]) {
        add(g, cap(0.045, 0.12), K.crimson, [s * 0.12, 0.2, 0]);
        ell(g, [s * 0.13, 0.06, 0.06], [0.1, 0.065, 0.15], K.white);
        add(g, cap(0.045, 0.14), K.crimson, [s * 0.5, 0.66, 0.02], { r: [0, 0, s * 1.1] });
        add(g, sph(0.06), K.crimson, [s * 0.6, 0.73, 0.02]);
      }
      add(g, extrude('kheart', heartShape(), 0.2, 0.1), K.crimson, [0, 0.66, 0], { s: 1.05 });
      const at = flatAt(0, 0, 0.21);
      eyes(g, at(-0.1, 0.74), at(0.1, 0.74), 0.085, [0, 0.4]);
      grin(g, at(0, 0.58), 0.12);
      cheeks(g, at(-0.24, 0.62), at(0.24, 0.62), 0.05);
      return g;
    },
    10() { // Bobby: a purple clay balloon tied to a little weight
      const g = new T.Group(), c = [0, 0.82, 0], r = [0.3, 0.35, 0.29], at = ellAt(c, r);
      add(g, cyl(0.1, 0.12, 0.08), K.sun, [0, 0.04, 0]);
      roll(g, [[0, 0.46, 0], [0.05, 0.34, 0.02], [-0.04, 0.22, 0], [0.02, 0.1, 0]], 0.018, K.cream, 16);
      add(g, cone(0.07, 0.09), K.grape, [0, 0.47, 0], { r: [Math.PI, 0, 0] });
      ell(g, c, r, K.grape);
      ell(feat(g, at(0.5, -0.5)), [0, 0, 0], [0.05, 0.09, 0.02], 0xc9a2f0, { r: [0, 0, 0.5] });
      eyes(g, at(0.15, -0.3), at(0.15, 0.3), 0.085);
      for (const s of [-1, 1]) brow(g, at(0.4, s * 0.3), 0.07, s * 0.25);
      grin(g, at(-0.2, 0), 0.11);
      cheeks(g, at(-0.1, -0.6), at(-0.1, 0.6), 0.05);
      return g;
    },
    11() { // Mittens: a stripy orange tabby with white mitten paws and buck teeth
      const g = new T.Group(), body = K.tang, dk = 0xc85400;
      const bc = [0, 0.3, -0.02], br = [0.25, 0.28, 0.23];
      ell(g, bc, br, body);
      for (const a of [0.5, 0.1, -0.3]) for (const s of [-1, 1]) add(g, cap(0.025, 0.1), dk, surf(bc, br, a, s * 1.3, 0.005).p.toArray(), { r: [0, 0, s * 0.3] });
      for (const s of [-1, 1]) { ell(g, [s * 0.11, 0.06, 0.17], [0.09, 0.06, 0.11], K.white); ell(g, [s * 0.22, 0.08, 0.06], [0.08, 0.07, 0.12], K.white); }
      roll(g, [[0.15, 0.08, -0.2], [0.34, 0.12, -0.05], [0.36, 0.32, 0.05], [0.28, 0.42, 0.08]], 0.05, body, 10);
      const head = [0, 0.74, 0.02], hr = [0.28, 0.24, 0.24], at = ellAt(head, hr);
      ell(g, head, hr, body);
      for (const s of [-1, 1]) {
        add(g, cone(0.09, 0.15), body, [s * 0.16, 0.96, 0], { r: [0, 0, -s * 0.4] });
        add(g, cone(0.05, 0.08), K.pink, [s * 0.155, 0.94, 0.045], { r: [0, 0, -s * 0.4], s: [1, 1, 0.5] });
        add(g, cap(0.03, 0.08), dk, at(0.8, s * 0.3, 0.005).p.toArray(), { r: [0.3, 0, 0] });
      }
      ell(g, [0, 0.66, 0.22], [0.13, 0.08, 0.07], K.white);
      add(g, sph(0.05), K.hot, [0, 0.7, 0.29]);
      for (const s of [-1, 1]) {
        add(g, rbox(0.03, 0.045, 0.02), K.white, [s * 0.017, 0.6, 0.285]);
        for (const t of [-1, 1]) add(g, cap(0.006, 0.16), K.black, [s * 0.2, 0.66 + t * 0.02, 0.22], { r: [0, 0, Math.PI / 2 - s * t * 0.15] });
      }
      eyes(g, at(0.3, -0.33), at(0.3, 0.33), 0.075, [0, 0.2]);
      return g;
    },
    12() { // party maracas: clay maracas covered in dots, singing along
      const g = new T.Group();
      [[-0.15, 0.32, K.hot, K.sun], [0.15, -0.32, K.teal, K.tang]].forEach(([x, rz, c1, c2]) => {
        const m = new T.Group(); m.position.x = x; m.rotation.z = rz; g.add(m);
        const c = [0, 0.62, 0], r = [0.16, 0.2, 0.16], at = ellAt(c, r);
        add(m, cyl(0.035, 0.05, 0.36), K.choc, [0, 0.26, 0]);
        ell(m, c, r, c1);
        for (const [a, b] of [[0.7, 0.6], [-0.6, -0.9], [-0.7, 0.8], [0.5, -1.4], [0.9, -0.5], [-0.2, 1.4]]) ell(feat(m, at(a, b)), [0, 0, 0], [0.025, 0.025, 0.01], c2);
        eyes(m, at(0.2, -0.38), at(0.2, 0.38), 0.05);
        grin(m, at(-0.3, 0), 0.06, { teeth: 2 });
      });
      return g;
    },
    13() { // gold medal: a thick clay medal with a raised star and a proud grin
      const g = new T.Group();
      add(g, rbox(0.14, 0.52, 0.05), K.crimson, [-0.09, 0.84, -0.04], { r: [0, 0, -0.32] });
      add(g, rbox(0.14, 0.52, 0.05), K.royal, [0.09, 0.84, -0.04], { r: [0, 0, 0.32] });
      add(g, cyl(0.28, 0.28, 0.1), K.gold, [0, 0.4, 0], { r: [Math.PI / 2, 0, 0] });
      add(g, tor(0.27, 0.035), K.sun, [0, 0.4, 0.04]);
      add(g, extrude('kstar-m', starShape(0.07, 0.035), 0.03, 0.015), K.sun, [0, 0.55, 0.065]);
      const at = flatAt(0, 0, 0.05);
      eyes(g, at(-0.08, 0.42), at(0.08, 0.42), 0.06);
      grin(g, at(0, 0.3), 0.08);
      return g;
    },
    14() { // Flurry: a lumpy clay snowman in earmuffs, with a huge carrot nose
      const g = new T.Group(), hc = [0, 0.74, 0], hr = [0.24, 0.23, 0.23], at = ellAt(hc, hr);
      ell(g, [0, 0.3, 0], [0.32, 0.3, 0.3], K.white);
      for (const y of [0.4, 0.26]) add(g, sph(0.035), K.black, [0, y, 0.3 - (0.3 - y) * 0.1]);
      for (const s of [-1, 1]) {
        add(g, cap(0.02, 0.26), K.choc, [s * 0.38, 0.5, 0], { r: [0, 0, s * 1.0] });
        add(g, cap(0.015, 0.07), K.choc, [s * 0.47, 0.6, 0], { r: [0, 0, s * 0.2] });
      }
      ell(g, hc, hr, K.white);
      add(g, tor(0.245, 0.025, Math.PI), K.crimson, [0, 0.76, -0.02]);
      for (const s of [-1, 1]) ell(g, [s * 0.24, 0.76, -0.02], [0.06, 0.09, 0.09], K.crimson);
      add(g, cone(0.055, 0.24), K.tang, at(0, 0, 0.1).p.toArray(), { r: [Math.PI / 2, 0, 0] });
      eyes(g, at(0.35, -0.33), at(0.35, 0.33), 0.065);
      for (let i = 0; i < 5; i++) add(g, sph(0.022), K.black, at(-0.42 - Math.cos((i - 2) * 0.5) * 0.08, (i - 2) * 0.18, 0.005).p.toArray());
      return g;
    },
    15() { // rainbow: six fat rolled clay snakes and two grinning clouds
      const g = new T.Group();
      [K.crimson, K.tang, K.sun, K.leaf, K.royal, K.grape].forEach((c, i) => add(g, tor(0.5 - i * 0.085, 0.045, Math.PI), c, [0, 0.2, 0]));
      for (const s of [-1, 1]) {
        const cc = [s * 0.34, 0.2, 0.04];
        add(g, sph(0.14), K.white, cc); add(g, sph(0.1), K.white, [s * 0.34 + 0.13, 0.13, 0.03]); add(g, sph(0.1), K.white, [s * 0.34 - 0.13, 0.13, 0.03]);
        const at = ellAt(cc, [0.14, 0.14, 0.14]);
        eyes(g, at(0.25, -0.35), at(0.25, 0.35), 0.045);
        grin(g, at(-0.35, 0), 0.05, { teeth: 2, tongue: false });
      }
      return g;
    },
    16() { // Pearl: a pink clam with googly eyes on stalks, holding her pearl
      const g = new T.Group(), r = [0.38, 0.17, 0.3];
      add(g, hemiBot(), 0xff7f7f, [0, 0.19, 0], { s: r });
      ell(g, [0, 0.19, 0], [0.37, 0.015, 0.29], 0xffc4c4);
      const lid = new T.Group(); lid.position.set(0, 0.19, -0.28); lid.rotation.x = -0.6; g.add(lid);
      add(lid, hemiTop(), 0xff7f7f, [0, 0, 0.28], { s: [0.38, 0.19, 0.3] });
      ell(lid, [0, 0, 0.28], [0.37, 0.015, 0.29], 0xffc4c4);
      for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; add(lid, cone(0.03, 0.06), 0xff7f7f, [Math.sin(a) * 0.36, -0.01, 0.28 + Math.cos(a) * 0.28], { r: [Math.PI, 0, 0] }); }
      for (const s of [-1, 1]) {
        add(lid, cap(0.025, 0.14), 0xff7f7f, [s * 0.12, 0.25, 0.28], { r: [0, 0, -s * 0.2] });
        googly(lid, { p: V(s * 0.14, 0.36, 0.28), n: V(0, 0.6, 0.8).normalize() }, 0.07, [0, 0.3]);
      }
      add(g, sph(0.13), K.white, [0, 0.31, 0.04]);
      add(g, sph(0.035), 0xffffff, [-0.05, 0.36, 0.15]);
      return g;
    },
    17() { // golden microphone: a chunky clay mic singing, with a coiled cord
      const g = new T.Group(), c = [0, 0.76, 0], r = [0.18, 0.18, 0.18], at = ellAt(c, r);
      add(g, cyl(0.2, 0.22, 0.06), K.black, [0, 0.03, 0]);
      add(g, tor(0.12, 0.022), K.grape, [0.12, 0.08, 0.06], { r: [Math.PI / 2, 0, 0] });
      add(g, cyl(0.06, 0.045, 0.46), K.grape, [0, 0.32, 0]);
      add(g, cyl(0.085, 0.07, 0.08), K.gold, [0, 0.57, 0]);
      ell(g, c, r, K.gold);
      for (let i = 0; i < 3; i++) add(g, tor(0.182, 0.008), 0xb37a00, c, { r: [0, (i * Math.PI) / 3, 0] });
      eyes(g, at(0.25, -0.38), at(0.25, 0.38), 0.06);
      const m = feat(g, at(-0.35, 0)); ell(m, [0, 0, 0.01], [0.06, 0.07, 0.03], K.mouth); ell(m, [0, -0.02, 0.025], [0.035, 0.025, 0.02], 0xff6f8f);
      return g;
    },
    18() { // Christmas tree: a gumdrop clay tree on little feet
      const g = new T.Group();
      for (const s of [-1, 1]) ell(g, [s * 0.1, 0.05, 0.06], [0.09, 0.06, 0.13], K.choc);
      add(g, cyl(0.08, 0.09, 0.14), K.choc, [0, 0.14, 0]);
      [[0.44, 0.17, 0.33], [0.35, 0.15, 0.58], [0.25, 0.13, 0.8], [0.14, 0.1, 0.98]].forEach(([w, h, y], i) => ell(g, [0, y, 0], [w, h + 0.04, w * 0.92], i % 2 ? K.dkleaf : K.leaf));
      [[0.38, 0.9, K.crimson], [0.36, -0.8, K.sun], [0.6, 0.6, K.royal], [0.62, -0.5, K.hot], [0.82, 0.1, K.sun], [0.3, 0.1, K.sky]].forEach(([y, a, c]) => {
        const rr = y < 0.46 ? 0.44 : y < 0.7 ? 0.35 : 0.25;
        add(g, sph(0.045), c, [Math.sin(a) * rr * 0.95, y, Math.cos(a) * rr * 0.87]);
      });
      add(g, extrude('kstar-t', starShape(0.13, 0.065), 0.06, 0.03), K.sun, [0, 1.17, 0]);
      const at = ellAt([0, 0.58, 0], [0.35, 0.19, 0.32]);
      eyes(g, at(0.2, -0.3), at(0.2, 0.3), 0.06);
      grin(g, at(-0.4, 0), 0.08, { teeth: 2 });
      return g;
    },
    19() { // Waddles: a dark clay penguin with a huge beak, big feet and a bow tie
      const g = new T.Group(), c = [0, 0.42, 0], r = [0.3, 0.38, 0.27], at = ellAt(c, r);
      ell(g, c, r, 0x1f2a44);
      ell(g, [0, 0.36, 0.1], [0.22, 0.28, 0.19], K.white);
      ell(g, [0, 0.62, 0.12], [0.2, 0.14, 0.16], K.white);
      for (const s of [-1, 1]) {
        ell(g, [s * 0.31, 0.44, 0], [0.06, 0.2, 0.12], 0x1f2a44, { r: [0, 0, s * 0.4] });
        ell(g, [s * 0.11, 0.035, 0.12], [0.11, 0.035, 0.15], K.tang);
        add(g, cone(0.05, 0.08), K.crimson, [s * 0.05, 0.45, 0.28], { r: [0, 0, s * Math.PI / 2] });
      }
      add(g, sph(0.025), K.crimson, [0, 0.45, 0.29]);
      add(g, cone(0.07, 0.14), K.tang, [0, 0.58, 0.32], { r: [Math.PI / 2, 0, 0] });
      eyes(g, at(0.5, -0.28), at(0.5, 0.28), 0.07);
      return g;
    },
    20() { // Crystal: a chunky clay snowflake with a goofy grin
      const g = new T.Group(), f = new T.Group(); f.position.y = 0.62; g.add(f);
      for (let k = 0; k < 6; k++) {
        const arm = new T.Group(); arm.rotation.z = (k * Math.PI) / 3; f.add(arm);
        add(arm, cyl(0.055, 0.06, 0.38), K.sky, [0, 0.3, 0]);
        for (const s of [-1, 1]) add(arm, cap(0.035, 0.08), K.sky, [s * 0.07, 0.36, 0], { r: [0, 0, -s * 0.8] });
        add(arm, sph(0.06), K.white, [0, 0.5, 0]);
      }
      const cc = [0, 0, 0], cr = [0.17, 0.17, 0.12], at = ellAt(cc, cr);
      ell(f, cc, cr, K.white);
      eyes(f, at(0.3, -0.45), at(0.3, 0.45), 0.055);
      grin(f, at(-0.45, 0), 0.07, { teeth: 2 });
      return g;
    },
    21() { // carousel pony: a mint clay pony on a candy-cane pole
      const g = new T.Group();
      add(g, cyl(0.28, 0.3, 0.09), K.gold, [0, 0.045, 0]);
      add(g, cyl(0.03, 0.03, 1.3), K.white, [0, 0.7, 0]);
      for (let i = 0; i < 12; i++) add(g, tor(0.032, 0.012), K.crimson, [0, 0.14 + i * 0.1, 0], { r: [Math.PI / 2 + 0.4, 0, 0] });
      add(g, sph(0.06), K.gold, [0, 1.37, 0]);
      const b = beast({ body: K.mint, snout: 0xbff0e8, hoof: K.gold });
      ell(b.g, [0, 0.45, 0], [0.15, 0.255, 0.245], K.hot);
      [K.grape, K.hot, K.grape, K.hot].forEach((c, i) => add(b.g, cap(0.04, 0.12), c, [0.14 + i * 0.05, 0.64 + i * 0.08, -0.05], { r: [0, 0, -0.9] }));
      b.wrap.scale.setScalar(0.7); b.wrap.position.y = 0.26; g.add(b.wrap);
      return g;
    },
    22() { // Rudy: a gangly clay reindeer with a glowing red nose
      const b = beast({ body: 0x8a5a33, snout: 0xc89a6a, hoof: K.black, ear: 0xc89a6a });
      for (const s of [-1, 1]) {
        add(b.head, cap(0.03, 0.26), K.cream, [s * 0.14, 0.3, -0.05], { r: [0, 0, -s * 0.35] });
        add(b.head, cap(0.026, 0.12), K.cream, [s * 0.25, 0.36, -0.05], { r: [0, 0, -s * 1.2] });
        add(b.head, cap(0.026, 0.1), K.cream, [s * 0.17, 0.46, -0.05], { r: [0, 0, s * 0.3] });
      }
      const nose = new T.Mesh(sph(0.075), new T.MeshStandardMaterial({ color: 0xff2030, emissive: 0xc00010, emissiveIntensity: 0.6, roughness: 0.15 }));
      nose.position.set(0, -0.02, 0.32); b.head.add(own(nose));
      add(b.g, cap(0.03, 0.06), K.cream, [-0.36, 0.56, 0], { r: [0, 0, 0.8] });
      return b.wrap;
    },
    23() { // Jingle: a clay elf with huge ears, striped stockings and a droopy hat
      const k = kid({ top: K.leaf, bottom: K.crimson, shoes: K.leaf });
      const g = k.g;
      for (const leg of k.legs) for (let i = 0; i < 3; i++) add(leg, tor(0.066, 0.014), K.white, [0, -0.15 + i * 0.05, 0], { r: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) add(g, tor(0.04, 0.016, Math.PI * 1.3), K.leaf, [s * 0.09, 0.08, 0.2], { r: [0, Math.PI / 2, 0] });
      add(g, tor(0.2, 0.03), K.black, [0, 0.37, 0], { r: [Math.PI / 2, 0, 0], s: [1, 0.88, 1] });
      add(g, rbox(0.07, 0.06, 0.03), K.gold, [0, 0.37, 0.17]);
      for (const s of [-1, 1]) add(g, cone(0.07, 0.22), K.skin, [s * 0.35, 0.92, -0.02], { r: [0, 0, -s * 1.15], s: [1, 1, 0.5] });
      add(g, hemiTop(), K.leaf, [0, 0.98, -0.01], { s: [0.31, 0.24, 0.29] });
      const hat = new T.CatmullRomCurve3([V(0, 1.06, -0.02), V(0.05, 1.3, -0.08), V(0.2, 1.36, -0.1), V(0.3, 1.24, -0.08)]);
      for (let i = 0; i <= 10; i++) add(g, sph(Math.round((0.17 - i * 0.012) * 1000) / 1000), K.leaf, hat.getPoint(i / 10).toArray());
      const tip = hat.getPoint(1);
      add(g, sph(0.06), K.gold, [tip.x + 0.02, tip.y - 0.09, tip.z]);
      add(g, tor(0.29, 0.04), K.crimson, [0, 0.99, -0.01], { r: [Math.PI / 2, 0, 0] });
      return g;
    },
    24() { // Santa: a wide clay Santa with a lumpy beard, a huge nose and a fat-brimmed hat
      const g = new T.Group();
      for (const s of [-1, 1]) ell(g, [s * 0.14, 0.06, 0.08], [0.12, 0.07, 0.17], K.black);
      ell(g, [0, 0.38, 0], [0.36, 0.33, 0.31], K.crimson);
      add(g, tor(0.33, 0.045), K.black, [0, 0.32, 0], { r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1] });
      add(g, rbox(0.14, 0.11, 0.04), K.gold, [0, 0.32, 0.31]);
      add(g, rbox(0.07, 0.05, 0.03), K.black, [0, 0.32, 0.33]);
      for (const s of [-1, 1]) {
        add(g, cap(0.07, 0.14), K.crimson, [s * 0.36, 0.44, 0.02], { r: [0, 0, s * 0.8] });
        add(g, tor(0.07, 0.03), K.white, [s * 0.45, 0.36, 0.02], { r: [Math.PI / 2, 0, s * 0.8] });
        add(g, sph(0.075), K.black, [s * 0.49, 0.31, 0.03]);
      }
      const head = [0, 0.86, 0], hr = [0.26, 0.24, 0.24], at = ellAt(head, hr);
      ell(g, head, hr, K.skin);
      ell(g, [0, 0.7, 0.1], [0.26, 0.2, 0.17], K.white);
      for (const [x, y, z, rr] of [[-0.18, 0.62, 0.12, 0.1], [0.18, 0.62, 0.12, 0.1], [0, 0.56, 0.16, 0.11], [-0.1, 0.55, 0.13, 0.09], [0.1, 0.55, 0.13, 0.09]]) add(g, sph(rr), K.white, [x, y, z]);
      for (const s of [-1, 1]) ell(g, [s * 0.08, 0.77, 0.24], [0.09, 0.045, 0.05], K.white, { r: [0, 0, -s * 0.35] });
      add(g, sph(0.075), 0xf08a7a, [0, 0.82, 0.26]);
      eyes(g, at(0.28, -0.32), at(0.28, 0.32), 0.065);
      for (const s of [-1, 1]) brow(g, at(0.52, s * 0.32), 0.07, 0, K.white);
      add(g, cone(0.24, 0.4), K.crimson, [0.04, 1.18, -0.02], { r: [0, 0, -0.35] });
      add(g, sph(0.09), K.white, [0.18, 1.36, -0.02]);
      add(g, tor(0.25, 0.075), K.white, [0, 1.02, -0.01], { r: [Math.PI / 2 + 0.08, 0, 0] });
      return g;
    },
    25() { // the big present: a royal blue clay box with a lid askew and a big yellow bow
      const g = new T.Group();
      add(g, rbox(0.56, 0.46, 0.56), K.royal, [0, 0.24, 0]);
      add(g, rbox(0.12, 0.47, 0.57), K.sun, [0.16, 0.24, 0], { line: false });
      const lid = new T.Group(); lid.position.set(0.02, 0.53, 0); lid.rotation.set(0, 0.12, 0.06); g.add(lid);
      add(lid, rbox(0.63, 0.13, 0.63), 0x1747a0, [0, 0, 0]);
      add(lid, rbox(0.13, 0.14, 0.64), K.sun, [0.14, 0, 0]);
      for (const s of [-1, 1]) add(lid, tor(0.09, 0.04), K.sun, [0.14 + s * 0.09, 0.13, 0], { r: [0, Math.PI / 2, s * 0.6] });
      add(lid, sph(0.055), K.sun, [0.14, 0.11, 0]);
      const at = flatAt(0, 0, 0.28);
      eyes(g, at(-0.17, 0.32), at(0, 0.32), 0.075);
      grin(g, at(-0.085, 0.16), 0.1);
      return g;
    },
  };

  register('clay', BUILD);
})();
