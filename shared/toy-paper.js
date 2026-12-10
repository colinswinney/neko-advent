/* Neko's Advent — the Paper toys: flat construction-paper cut-outs.
   Every toy is layered from simple cut shapes (circles, triangles, rectangles, hearts), with dot
   eyes, a die-cut cream border, a soft drop shadow and a little wooden stand. Animals are drawn
   side-on. Bold craft-paper colors. */
(function () {
  'use strict';
  if (!(window.Toys && window.Toys.style)) return;
  const { T, G, add, rbox, starShape, heartShape } = window.Toys.kit;
  const { own, register, textures } = window.Toys.style;

  const P = {
    red: 0xe63946, orange: 0xf4842d, yellow: 0xffc53d, ltyellow: 0xffe28a, green: 0x2fb36f, dkgreen: 0x1e7f4f,
    teal: 0x1fb5ad, ltteal: 0x7fdccf, blue: 0x3a86ff, navy: 0x2b3a67, purple: 0x7b4fd6, lilac: 0xb79cf0,
    pink: 0xff6fae, ltpink: 0xffb3d1, white: 0xfffdf8, black: 0x2b2b3d, brown: 0x9c5a2e, ltbrown: 0xd9a066,
    tan: 0xe8c08a, skin: 0xf6c49a, gold: 0xf2b705, dkgold: 0xd18f00, gray: 0xd5d8e4, dkgray: 0x7d8299,
    cheek: 0xff8fab, skin2: 0xc68a5e, skin3: 0x8d5524, skin4: 0xf1c27d, wood: 0xd9b38c, cream: 0xfff4dc,
  };
  const LAYER = 0.012, BORDER = 0.022;

  // ---------------------------------------------------------------- cut shapes (unit size, centered)
  function poly(pts) { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; }
  const SHAPES = {
    circle: () => { const s = new T.Shape(); s.absarc(0, 0, 0.5, 0, Math.PI * 2, false); return s; },
    rect: () => poly([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]),
    round: () => {
      const s = new T.Shape(), r = 0.2;
      s.moveTo(-0.5 + r, -0.5); s.lineTo(0.5 - r, -0.5); s.quadraticCurveTo(0.5, -0.5, 0.5, -0.5 + r); s.lineTo(0.5, 0.5 - r);
      s.quadraticCurveTo(0.5, 0.5, 0.5 - r, 0.5); s.lineTo(-0.5 + r, 0.5); s.quadraticCurveTo(-0.5, 0.5, -0.5, 0.5 - r);
      s.lineTo(-0.5, -0.5 + r); s.quadraticCurveTo(-0.5, -0.5, -0.5 + r, -0.5); return s;
    },
    tri: () => poly([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]]),
    half: () => { const s = new T.Shape(); s.moveTo(0.5, 0); s.absarc(0, 0, 0.5, 0, Math.PI, false); s.lineTo(0.5, 0); return s; },
    star: () => starShape(0.5, 0.22),
    star4: () => starShape(0.5, 0.15, 4),
    burst: () => starShape(0.5, 0.3, 9),
    heart: () => heartShape(),
    hex: () => poly(Array.from({ length: 6 }, (_, i) => [0.5 * Math.cos((i * Math.PI) / 3), 0.5 * Math.sin((i * Math.PI) / 3)])),
    tear: () => {
      const s = new T.Shape(); s.moveTo(0, 0.5); s.quadraticCurveTo(0.35, 0.1, 0.35, -0.15);
      s.absarc(0, -0.15, 0.35, 0, -Math.PI, true); s.quadraticCurveTo(-0.35, 0.1, 0, 0.5); return s;
    },
    scallop: () => poly(Array.from({ length: 160 }, (_, i) => { const a = (i / 160) * Math.PI * 2, r = 0.42 + 0.08 * Math.abs(Math.cos(4.5 * a)); return [r * Math.cos(a), r * Math.sin(a)]; })),
    ribbon: () => poly([[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [0, -0.25], [-0.5, -0.5]]),
    tail: () => { const s = new T.Shape(); s.moveTo(-0.5, 0.5); s.lineTo(0.5, 0.5); s.quadraticCurveTo(0.45, -0.1, 0.1, -0.5); s.lineTo(-0.1, -0.5); s.quadraticCurveTo(-0.45, -0.1, -0.5, 0.5); return s; },
    tunic: () => { const p = [[-0.3, 0.5], [0.3, 0.5], [0.5, -0.3]]; for (let i = 0; i <= 8; i++) p.push([0.5 - i / 8, i % 2 ? -0.5 : -0.3]); return poly(p); },
    zig: () => { const p = []; for (let i = 0; i <= 8; i++) p.push([-0.5 + i / 8, i % 2 ? 0.5 : 0.1]); for (let i = 8; i >= 0; i--) p.push([-0.5 + i / 8, i % 2 ? -0.1 : -0.5]); return poly(p); },
    foil: () => { const p = [[-0.5, -0.5], [0.5, -0.5]]; for (let i = 0; i <= 10; i++) p.push([0.5 - i / 10, i % 2 ? 0.3 : 0.5]); return poly(p); },
  };
  const trap = (t) => poly([[-0.5, -0.5], [0.5, -0.5], [t / 2, 0.5], [-t / 2, 0.5]]);
  const arc = (r) => { const s = new T.Shape(); s.moveTo(0.5, 0); s.absarc(0, 0, 0.5, 0, Math.PI, false); s.lineTo(-r / 2, 0); s.absarc(0, 0, r / 2, Math.PI, 0, true); s.lineTo(0.5, 0); return s; };
  function geo(name) {
    return G('paper:' + name, () => {
      const [k, a] = name.split(':'), s = k === 'trap' ? trap(+a) : k === 'arc' ? arc(+a) : SHAPES[k]();
      return new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 32 });
    });
  }

  let edgeMat, shadowMat;
  const mats = () => {
    if (!edgeMat) {
      edgeMat = new T.MeshLambertMaterial({ color: 0xfffaf0, map: textures().paper });
      // all shadow pieces sit in one plane; LessDepth keeps overlaps from doubling up the darkness
      shadowMat = new T.MeshBasicMaterial({ color: 0x2a1840, transparent: true, opacity: 0.2, depthFunc: T.LessDepth });
    }
    return [edgeMat, shadowMat];
  };

  // cut a shape: name, color, center x/y, width/height, layer (stacking order), rotation
  function cut(par, name, color, x, y, w, h, layer, rz = 0, o = {}) {
    const m = add(par, geo(name), color, [x, y, layer * LAYER], { line: false, r: [0, 0, rz], s: [w, h, 1] });
    if (o.edge !== false) {
      const [em, sm] = mats(), b = o.border ?? BORDER;
      const e = new T.Mesh(geo(name), em); e.position.set(x, y, -0.024); e.rotation.z = rz; e.scale.set(w + 2 * b, h + 2 * b, 1); par.add(own(e));
      const sh = new T.Mesh(geo(name), sm); sh.position.set(x + 0.022, y - 0.026, -0.034); sh.rotation.z = rz; sh.scale.set(w + 2 * b, h + 2 * b, 1); par.add(own(sh));
    }
    return m;
  }
  // a strip from point a to point b (arms, legs, sticks)
  function strip(par, color, a, b, w, layer, o) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return cut(par, o?.shape ?? 'round', color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w, Math.hypot(dx, dy) + w * 0.6, layer, Math.atan2(dx, -dy) + Math.PI, o);
  }
  // dot eyes, round cheeks and an arc smile
  function face(par, x, y, layer, k = 1, o = {}) {
    for (const s of [-1, 1]) {
      if (o.white) cut(par, 'circle', P.white, x + s * 0.075 * k, y, 0.09 * k, 0.1 * k, layer, 0, { edge: false });
      cut(par, 'circle', P.black, x + s * 0.075 * k, y, 0.055 * k, 0.062 * k, layer + 1, 0, { edge: false });
      if (o.cheeks !== false) cut(par, 'circle', P.cheek, x + s * 0.135 * k, y - 0.05 * k, 0.065 * k, 0.045 * k, layer, 0, { edge: false });
    }
    if (o.smile !== false) cut(par, 'arc:0.55', o.mouth ?? P.black, x, y - 0.035 * k, 0.11 * k, 0.11 * k, layer, Math.PI, { edge: false });
  }
  function eye(par, x, y, layer, k = 1) {
    cut(par, 'circle', P.black, x, y, 0.055 * k, 0.062 * k, layer, 0, { edge: false });
    cut(par, 'circle', P.cheek, x + 0.05 * k, y - 0.06 * k, 0.06 * k, 0.04 * k, layer, 0, { edge: false });
  }
  // the little wooden block every cut-out stands in, with an optional craft stick
  function stand(g, w = 0.44, stick = 0) {
    const b = add(g, rbox(w, 0.08, 0.16), P.wood, [0, 0.04, -0.01]);
    if (stick) cut(g, 'rect', P.wood, 0, (0.06 + stick) / 2, 0.045, stick - 0.06, 0);
    return b;
  }

  // a side-on four-legged animal facing right
  function profile(g, o) {
    for (const [x, l] of [[-0.21, 1], [-0.11, 2], [0.11, 1], [0.21, 2]]) {
      cut(g, 'round', l === 1 ? o.back ?? o.body : o.body, x, 0.26, 0.08, 0.32, l);
      cut(g, 'round', o.hoof, x, 0.11, 0.09, 0.06, l + 1, 0, { edge: false });
    }
    cut(g, 'round', o.body, -0.02, 0.48, 0.58, 0.3, 3);
    cut(g, 'round', o.body, 0.2, 0.68, 0.17, 0.36, 3, -0.45);
    cut(g, 'circle', o.body, 0.3, 0.86, 0.29, 0.28, 4);
    cut(g, 'round', o.snout ?? o.body, 0.42, 0.8, 0.22, 0.15, 4, -0.25);
    cut(g, 'tri', o.ear ?? o.body, 0.24, 1.0, 0.08, 0.13, 3, 0.35);
    cut(g, 'circle', P.dkgray, 0.48, 0.8, 0.025, 0.025, 5, 0, { edge: false });
    eye(g, 0.32, 0.89, 5);
    cut(g, 'arc:0.55', P.black, 0.43, 0.765, 0.07, 0.07, 5, Math.PI - 0.25, { edge: false });
  }

  // ---------------------------------------------------------------- the 25 paper toys
  const BUILD = {
    1() { // Twinkle: a layered star on a craft stick, with sparkles
      const g = new T.Group(); stand(g, 0.3, 0.6);
      cut(g, 'star', P.yellow, 0, 0.66, 1.0, 1.0, 1);
      cut(g, 'star', P.ltyellow, 0, 0.67, 0.66, 0.66, 2, 0, { edge: false });
      for (const [x, y, s] of [[0.42, 1.0, 0.16], [-0.44, 0.9, 0.12], [0.4, 0.3, 0.1]]) cut(g, 'star4', P.white, x, y, s, s, 1);
      face(g, 0, 0.64, 3, 1.15);
      return g;
    },
    2() { // Marina: a paper doll mermaid with a scalloped tail
      const g = new T.Group(); stand(g, 0.34);
      cut(g, 'round', 0xe8553b, 0, 0.72, 0.48, 0.6, 1);
      cut(g, 'tail', P.teal, 0, 0.33, 0.3, 0.42, 2);
      for (const [x, y] of [[-0.06, 0.44], [0.06, 0.44], [0, 0.36], [-0.04, 0.28], [0.04, 0.28]]) cut(g, 'half', P.ltteal, x, y, 0.08, 0.08, 3, Math.PI, { edge: false });
      cut(g, 'heart', P.dkgreen, 0, 0.12, 0.36, 0.26, 2, Math.PI);
      cut(g, 'round', P.skin2, 0, 0.6, 0.2, 0.2, 3);
      for (const s of [-1, 1]) {
        strip(g, P.skin2, [s * 0.09, 0.66], [s * 0.2, 0.5], 0.06, 2);
        cut(g, 'circle', P.purple, s * 0.045, 0.62, 0.085, 0.075, 4, 0, { edge: false });
      }
      cut(g, 'circle', P.skin2, 0, 0.88, 0.38, 0.37, 3);
      cut(g, 'half', 0xe8553b, 0, 0.93, 0.42, 0.28, 4);
      cut(g, 'star', P.yellow, 0.16, 1.03, 0.12, 0.12, 5);
      face(g, 0, 0.86, 5);
      return g;
    },
    3() { // Sparkle: a side-on unicorn with a rainbow mane and a striped horn
      const g = new T.Group(); stand(g, 0.56);
      profile(g, { body: P.white, back: 0xeee8f8, hoof: P.lilac, snout: 0xfff0f6 });
      [P.pink, P.orange, P.yellow, P.teal, P.blue, P.purple].forEach((c, i) => cut(g, 'circle', c, 0.2 - i * 0.03, 0.98 - i * 0.075, 0.13, 0.13, 2));
      [P.pink, P.yellow, P.blue].forEach((c, i) => cut(g, 'tear', c, -0.33 - i * 0.02, 0.48 - i * 0.04, 0.12, 0.26, 2, 2.2 + i * 0.2));
      cut(g, 'tri', P.gold, 0.35, 1.07, 0.08, 0.24, 3, -0.35);
      for (let i = 0; i < 3; i++) cut(g, 'rect', P.white, 0.345 + i * 0.022, 1.03 + i * 0.055, 0.05 - i * 0.012, 0.012, 4, -0.35, { edge: false });
      return g;
    },
    4() { // Kicky: a side kick with a starburst, a red headband and spiky hair
      const g = new T.Group(); stand(g, 0.3);
      cut(g, 'burst', P.yellow, 0.45, 0.44, 0.28, 0.28, 0);
      strip(g, P.white, [-0.07, 0.42], [-0.08, 0.1], 0.11, 1);
      strip(g, P.white, [0.06, 0.44], [0.36, 0.46], 0.11, 1);
      cut(g, 'circle', P.skin4, 0.38, 0.46, 0.1, 0.09, 2);
      cut(g, 'circle', P.skin4, -0.08, 0.08, 0.12, 0.07, 2);
      cut(g, 'trap:0.8', P.white, 0, 0.53, 0.34, 0.3, 2);
      for (const s of [-1, 1]) cut(g, 'rect', P.gray, s * 0.045, 0.6, 0.025, 0.16, 3, s * 0.5, { edge: false });
      cut(g, 'rect', P.black, 0, 0.42, 0.34, 0.05, 3);
      for (const s of [-1, 1]) cut(g, 'rect', P.black, 0.04 + s * 0.03, 0.36, 0.035, 0.1, 3, s * 0.3);
      strip(g, P.white, [-0.15, 0.62], [-0.3, 0.75], 0.08, 1);
      strip(g, P.white, [0.15, 0.62], [0.3, 0.52], 0.08, 1);
      cut(g, 'circle', P.skin4, -0.31, 0.77, 0.08, 0.08, 2);
      cut(g, 'circle', P.skin4, 0.31, 0.51, 0.08, 0.08, 2);
      cut(g, 'circle', P.skin4, 0, 0.86, 0.36, 0.35, 3);
      for (let i = 0; i < 5; i++) cut(g, 'tri', P.black, -0.14 + i * 0.07, 1.05, 0.1, 0.12, 3, (i - 2) * -0.25);
      cut(g, 'half', P.black, 0, 0.93, 0.4, 0.24, 4);
      cut(g, 'rect', P.red, 0, 0.94, 0.4, 0.05, 5);
      cut(g, 'ribbon', P.red, -0.24, 0.89, 0.05, 0.14, 5, -0.6);
      face(g, 0, 0.84, 5, 1, { smile: false });
      cut(g, 'circle', 0x9b1d2a, 0, 0.77, 0.06, 0.05, 6, 0, { edge: false });
      return g;
    },
    5() { // Ozosnel: a dappled gray horse with a red blanket, munching a carrot
      const g = new T.Group(); stand(g, 0.56);
      profile(g, { body: P.gray, back: 0xc2c6d6, hoof: P.dkgray });
      for (const [x, y, s] of [[-0.18, 0.5, 0.07], [-0.08, 0.43, 0.05], [-0.22, 0.4, 0.05], [0.12, 0.52, 0.05]]) cut(g, 'circle', 0xb8bccd, x, y, s, s, 4, 0, { edge: false });
      for (let i = 0; i < 5; i++) cut(g, 'tri', P.navy, 0.17 - i * 0.025, 1.0 - i * 0.08, 0.1, 0.12, 2, 1.1);
      cut(g, 'tear', P.navy, -0.33, 0.45, 0.12, 0.3, 2, 2.4);
      cut(g, 'round', P.red, 0, 0.6, 0.26, 0.14, 5);
      cut(g, 'rect', P.gold, 0, 0.535, 0.26, 0.03, 6, 0, { edge: false });
      cut(g, 'tri', P.orange, 0.58, 0.77, 0.06, 0.22, 3, -1.6);
      for (let i = 0; i < 2; i++) cut(g, 'tri', P.green, 0.71, 0.77 + (i - 0.5) * 0.04, 0.05, 0.1, 3, -1.6 + (i - 0.5) * 0.8);
      return g;
    },
    6() { // chocolate letter N: embossed chocolate in a zigzag gold foil wrapper
      const g = new T.Group(); stand(g, 0.6);
      for (const x of [-0.22, 0.22]) { cut(g, 'rect', P.brown, x, 0.47, 0.2, 0.74, 1); cut(g, 'rect', 0xb5713f, x - 0.03, 0.5, 0.06, 0.62, 2, 0, { edge: false }); }
      cut(g, 'rect', P.brown, 0, 0.47, 0.2, 0.84, 3, 0.55);
      cut(g, 'rect', 0xb5713f, -0.03, 0.5, 0.05, 0.66, 4, 0.55, { edge: false });
      cut(g, 'foil', P.gold, 0, 0.18, 0.66, 0.26, 5);
      cut(g, 'rect', P.dkgold, -0.12, 0.17, 0.02, 0.18, 6, 0.1, { edge: false });
      cut(g, 'rect', P.dkgold, 0.15, 0.16, 0.02, 0.18, 6, -0.1, { edge: false });
      cut(g, 'heart', P.pink, 0.02, 0.17, 0.1, 0.1, 6);
      face(g, 0.02, 0.55, 5, 0.85);
      return g;
    },
    7() { // Twirl: a paper ballerina with a scalloped tutu and twirl lines
      const g = new T.Group(); stand(g, 0.34);
      for (const s of [-1, 1]) {
        strip(g, P.ltpink, [s * 0.05, 0.38], [s * 0.06, 0.12], 0.07, 1);
        cut(g, 'round', P.pink, s * 0.07, 0.1, 0.11, 0.06, 2);
        strip(g, P.skin3, [s * 0.08, 0.6], [s * 0.18, 0.88], 0.06, 1);
        cut(g, 'circle', P.skin3, s * 0.19, 0.9, 0.07, 0.07, 2);
        cut(g, 'arc:0.9', P.lilac, s * 0.42, 0.55, 0.3, 0.3, 1, -s * Math.PI / 2, { edge: false });
      }
      cut(g, 'scallop', P.pink, 0, 0.4, 0.6, 0.22, 3);
      cut(g, 'scallop', P.ltpink, 0, 0.42, 0.46, 0.15, 4, 0, { edge: false });
      cut(g, 'trap:0.6', P.red, 0, 0.56, 0.2, 0.2, 2, Math.PI);
      cut(g, 'circle', P.black, 0, 0.86, 0.36, 0.34, 2);
      cut(g, 'circle', P.black, 0, 1.04, 0.16, 0.15, 2);
      cut(g, 'circle', P.skin3, 0, 0.82, 0.32, 0.31, 3);
      cut(g, 'half', P.black, 0, 0.87, 0.34, 0.2, 4);
      cut(g, 'heart', P.pink, 0.1, 0.98, 0.12, 0.1, 5, 0.3);
      face(g, 0, 0.8, 5, 0.9);
      return g;
    },
    8() { // Pip: a side-on sitting pup in a red rescue vest
      const g = new T.Group(); stand(g, 0.46);
      cut(g, 'tear', P.ltbrown, -0.27, 0.44, 0.1, 0.24, 1, 0.9);
      cut(g, 'round', P.ltbrown, -0.05, 0.36, 0.34, 0.42, 2, 0.25);
      cut(g, 'circle', 0xc98d52, -0.13, 0.22, 0.24, 0.22, 3);
      cut(g, 'round', 0xc98d52, -0.02, 0.1, 0.18, 0.06, 4);
      cut(g, 'round', P.ltbrown, 0.1, 0.22, 0.09, 0.3, 3);
      cut(g, 'round', P.cream, 0.13, 0.08, 0.13, 0.06, 4);
      cut(g, 'round', P.red, -0.06, 0.42, 0.3, 0.2, 4, 0.25);
      cut(g, 'rect', P.white, -0.06, 0.42, 0.04, 0.12, 5, 0.25, { edge: false });
      cut(g, 'rect', P.white, -0.06, 0.42, 0.12, 0.04, 5, 0.25, { edge: false });
      cut(g, 'circle', P.ltbrown, 0.07, 0.68, 0.3, 0.29, 4);
      cut(g, 'round', P.cream, 0.2, 0.63, 0.2, 0.14, 5);
      cut(g, 'circle', P.black, 0.29, 0.66, 0.07, 0.06, 6);
      cut(g, 'tear', P.brown, -0.02, 0.63, 0.12, 0.24, 5, 0.25);
      cut(g, 'rect', P.blue, 0.06, 0.53, 0.22, 0.04, 5, -0.1);
      cut(g, 'circle', P.gold, 0.1, 0.49, 0.05, 0.05, 6);
      eye(g, 0.13, 0.72, 6);
      cut(g, 'arc:0.55', P.black, 0.22, 0.6, 0.07, 0.07, 6, Math.PI, { edge: false });
      return g;
    },
    9() { // Lovey: a layered heart on a stick, waving
      const g = new T.Group(); stand(g, 0.3, 0.5);
      for (const s of [-1, 1]) { strip(g, P.red, [s * 0.3, 0.66], [s * 0.48, 0.82], 0.06, 0); cut(g, 'circle', P.red, s * 0.49, 0.84, 0.08, 0.08, 1); }
      cut(g, 'heart', P.red, 0, 0.66, 1.1, 1.1, 1);
      cut(g, 'heart', P.pink, 0, 0.68, 0.78, 0.78, 2, 0, { edge: false });
      cut(g, 'round', P.white, -0.2, 0.82, 0.1, 0.05, 3, 0.6, { edge: false });
      face(g, 0, 0.66, 3, 1.1);
      return g;
    },
    10() { // Bobby: a yellow paper balloon tied to its block with a zigzag string
      const g = new T.Group(); stand(g, 0.3);
      for (let i = 0; i < 5; i++) strip(g, P.dkgray, [i % 2 ? 0.04 : -0.04, 0.44 - i * 0.07], [i % 2 ? -0.04 : 0.04, 0.37 - i * 0.07], 0.018, 0, { shape: 'rect' });
      cut(g, 'tri', P.orange, 0, 0.45, 0.1, 0.07, 1);
      cut(g, 'circle', P.yellow, 0, 0.79, 0.6, 0.68, 2);
      cut(g, 'arc:0.72', P.white, -0.04, 0.83, 0.42, 0.42, 3, 0.6, { edge: false });
      face(g, 0, 0.75, 3, 1.1);
      return g;
    },
    11() { // Mittens: a tuxedo kitty with white mitten paws and green eyes
      const g = new T.Group(); stand(g, 0.4);
      cut(g, 'arc:0.7', P.black, 0.24, 0.24, 0.4, 0.4, 1, -0.8);
      cut(g, 'circle', P.black, 0, 0.34, 0.46, 0.52, 2);
      cut(g, 'circle', P.white, 0, 0.3, 0.26, 0.34, 3, 0, { edge: false });
      for (const s of [-1, 1]) {
        cut(g, 'round', P.white, s * 0.09, 0.1, 0.13, 0.08, 4);
        cut(g, 'tri', P.black, s * 0.13, 0.9, 0.15, 0.17, 3, -s * 0.25);
        cut(g, 'tri', P.ltpink, s * 0.125, 0.885, 0.07, 0.08, 5, -s * 0.25, { edge: false });
        cut(g, 'circle', P.white, s * 0.045, 0.66, 0.12, 0.1, 5, 0, { edge: false });
        cut(g, 'circle', 0x9be564, s * 0.09, 0.77, 0.1, 0.1, 5, 0, { edge: false });
        cut(g, 'round', P.black, s * 0.09, 0.77, 0.025, 0.08, 6, 0, { edge: false });
        for (const t of [-1, 1]) cut(g, 'rect', P.white, s * 0.19, 0.665 + t * 0.02, 0.18, 0.008, 6, -s * t * 0.12, { edge: false });
      }
      cut(g, 'circle', P.black, 0, 0.73, 0.42, 0.38, 4);
      cut(g, 'tri', P.pink, 0, 0.695, 0.05, 0.04, 6, Math.PI, { edge: false });
      cut(g, 'arc:0.55', P.black, 0, 0.64, 0.06, 0.06, 6, Math.PI, { edge: false });
      return g;
    },
    12() { // Jingle: a paper elf with striped stockings, a zigzag tunic and a bell hat
      const g = new T.Group(); stand(g, 0.36);
      for (const s of [-1, 1]) {
        cut(g, 'rect', P.red, s * 0.07, 0.24, 0.08, 0.26, 1);
        for (let i = 0; i < 3; i++) cut(g, 'rect', P.white, s * 0.07, 0.15 + i * 0.07, 0.08, 0.03, 2, 0, { edge: false });
        cut(g, 'round', P.green, s * 0.1, 0.1, 0.15, 0.06, 2);
        cut(g, 'tri', P.green, s * 0.19, 0.13, 0.05, 0.08, 2, -s * 1.2);
        strip(g, P.green, [s * 0.14, 0.62], [s * 0.26, 0.42], 0.07, 2);
        cut(g, 'circle', P.skin, s * 0.27, 0.4, 0.07, 0.07, 3);
        cut(g, 'tri', P.skin, s * 0.19, 0.84, 0.09, 0.13, 3, -s * Math.PI / 2);
      }
      cut(g, 'tunic', P.green, 0, 0.5, 0.42, 0.34, 3);
      cut(g, 'rect', P.black, 0, 0.44, 0.33, 0.05, 4);
      cut(g, 'rect', P.gold, 0, 0.44, 0.06, 0.06, 5, 0, { edge: false });
      cut(g, 'circle', P.skin, 0, 0.82, 0.32, 0.31, 4);
      cut(g, 'tri', P.green, 0.06, 1.12, 0.34, 0.48, 5, -0.35);
      cut(g, 'circle', P.gold, 0.14, 1.34, 0.09, 0.09, 6);
      for (let i = 0; i < 4; i++) cut(g, 'circle', P.orange, -0.12 + i * 0.08, 0.93, 0.08, 0.06, 5, 0, { edge: false });
      cut(g, 'round', P.red, 0, 0.93, 0.36, 0.06, 6, -0.04);
      face(g, 0, 0.8, 5, 0.9);
      return g;
    },
    13() { // gold medal: a blue rosette award with ribbon tails
      const g = new T.Group(); stand(g, 0.34);
      for (const s of [-1, 1]) cut(g, 'ribbon', s < 0 ? P.blue : P.red, s * 0.08, 0.3, 0.14, 0.4, 1, s * 0.25);
      cut(g, 'scallop', P.blue, 0, 0.62, 0.64, 0.64, 2);
      cut(g, 'circle', P.gold, 0, 0.62, 0.44, 0.44, 3);
      cut(g, 'circle', P.ltyellow, 0, 0.62, 0.34, 0.34, 4, 0, { edge: false });
      cut(g, 'star', P.dkgold, 0, 0.62, 0.26, 0.26, 5, 0, { edge: false });
      return g;
    },
    14() { // Flurry: three paper snowballs, a top hat and twig arms
      const g = new T.Group(); stand(g, 0.4);
      for (const s of [-1, 1]) {
        strip(g, P.brown, [s * 0.14, 0.66], [s * 0.4, 0.82], 0.03, 1, { shape: 'rect' });
        strip(g, P.brown, [s * 0.32, 0.77], [s * 0.36, 0.9], 0.025, 1, { shape: 'rect' });
      }
      cut(g, 'circle', P.white, 0, 0.3, 0.5, 0.48, 2);
      cut(g, 'circle', P.white, 0, 0.65, 0.38, 0.36, 3);
      cut(g, 'circle', P.white, 0, 0.94, 0.3, 0.3, 4);
      for (const y of [0.34, 0.24, 0.62]) cut(g, 'circle', P.black, 0, y, 0.05, 0.05, 5, 0, { edge: false });
      cut(g, 'rect', P.red, 0, 0.8, 0.3, 0.07, 5);
      cut(g, 'rect', P.red, 0.08, 0.7, 0.07, 0.2, 6, 0.15);
      cut(g, 'rect', P.black, 0, 1.08, 0.36, 0.045, 5);
      cut(g, 'rect', P.black, 0, 1.19, 0.22, 0.2, 5);
      cut(g, 'rect', P.red, 0, 1.12, 0.22, 0.04, 6, 0, { edge: false });
      cut(g, 'tri', P.orange, 0.08, 0.93, 0.05, 0.16, 6, -Math.PI / 2, { edge: false });
      face(g, 0, 0.97, 5, 0.85, { smile: false });
      for (let i = 0; i < 5; i++) cut(g, 'circle', P.black, (i - 2) * 0.035, 0.87 - Math.cos(((i - 2) / 2) * 1.2) * 0.015, 0.025, 0.025, 6, 0, { edge: false });
      return g;
    },
    15() { // rainbow: six paper arches and two scalloped clouds
      const g = new T.Group(); stand(g, 0.8);
      [P.red, P.orange, P.yellow, P.green, P.blue, P.purple].forEach((c, i) => {
        const w = 1.0 - i * 0.14;
        cut(g, 'arc:' + ((w / 2 - 0.07) / (w / 2)).toFixed(3), c, 0, 0.2, w, w, 1 + i * 0.01);
      });
      for (const s of [-1, 1]) { cut(g, 'scallop', P.white, s * 0.33, 0.18, 0.38, 0.24, 2); face(g, s * 0.33, 0.19, 3, 0.6); }
      return g;
    },
    16() { // Pearl: a ribbed paper scallop shell with a pearl and bubbles
      const g = new T.Group(); stand(g, 0.5);
      cut(g, 'half', 0xffb59e, 0, 0.18, 0.94, 0.94, 1);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; cut(g, 'tri', 0xffd2c2, Math.sin(a) * 0.24, 0.18 + Math.cos(a) * 0.24, 0.06, 0.44, 2, -a, { edge: false }); }
      cut(g, 'round', 0xf28f79, 0, 0.18, 0.22, 0.1, 3);
      cut(g, 'circle', P.white, 0.17, 0.3, 0.17, 0.17, 4);
      cut(g, 'circle', 0xdfe9ff, 0.15, 0.32, 0.05, 0.05, 5, 0, { edge: false });
      for (const [x, y, s] of [[0.42, 0.78, 0.08], [0.36, 0.92, 0.05], [0.47, 1.0, 0.04]]) cut(g, 'circle', 0xbfe6ff, x, y, s, s, 1);
      face(g, -0.04, 0.44, 4, 0.9);
      return g;
    },
    17() { // golden microphone: a tilted paper mic with floating music notes
      const g = new T.Group(); stand(g, 0.3);
      const m = new T.Group(); m.rotation.z = -0.3; m.position.x = -0.05; g.add(m);
      cut(m, 'round', P.purple, 0, 0.36, 0.1, 0.46, 1);
      cut(m, 'rect', P.gold, 0, 0.6, 0.15, 0.06, 2);
      cut(m, 'circle', P.gold, 0, 0.77, 0.34, 0.34, 2);
      cut(m, 'circle', P.dkgold, 0, 0.77, 0.26, 0.26, 3, 0, { edge: false });
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) cut(m, 'circle', P.ltyellow, i * 0.065, 0.77 + j * 0.065, 0.03, 0.03, 4, 0, { edge: false });
      for (const [x, y, c] of [[0.34, 0.92, P.pink], [-0.32, 0.72, P.blue]]) {
        cut(g, 'circle', c, x, y, 0.09, 0.07, 1, 0.3);
        cut(g, 'rect', c, x + 0.04, y + 0.1, 0.02, 0.2, 1);
        cut(g, 'tri', c, x + 0.08, y + 0.17, 0.07, 0.07, 1, -1.9);
      }
      return g;
    },
    18() { // Christmas tree: three two-tone paper triangles in a red pot
      const g = new T.Group(); stand(g, 0.4);
      cut(g, 'trap:0.75', P.red, 0, 0.12, 0.3, 0.14, 2, Math.PI);
      cut(g, 'rect', P.brown, 0, 0.23, 0.12, 0.12, 1);
      [[0.8, 0.45, 0.42], [0.64, 0.4, 0.66], [0.46, 0.34, 0.88]].forEach(([w, h, y], i) => {
        cut(g, 'tri', P.green, 0, y, w, h, 3 + i * 2);
        add(g, G('paper:halftri', () => new T.ExtrudeGeometry(poly([[0, -0.5], [0.5, -0.5], [0, 0.5]]), { depth: 0.006, bevelEnabled: false })), P.dkgreen, [0, y, (4 + i * 2) * LAYER], { line: false, s: [w, h, 1] });
      });
      [[-0.22, 0.3, P.red], [0.2, 0.36, P.yellow], [-0.12, 0.56, P.blue], [0.14, 0.6, P.pink], [0.02, 0.8, P.red], [0.26, 0.24, P.blue]].forEach(([x, y, c]) => cut(g, 'circle', c, x, y, 0.065, 0.065, 9, 0, { edge: false }));
      cut(g, 'star', P.yellow, 0, 1.08, 0.24, 0.24, 9);
      face(g, 0, 0.63, 9, 0.85);
      return g;
    },
    19() { // Waddles: a front-on paper penguin in a red bobble hat
      const g = new T.Group(); stand(g, 0.38);
      for (const s of [-1, 1]) cut(g, 'tear', P.navy, s * 0.26, 0.38, 0.12, 0.3, 1, s * 0.4 + Math.PI);
      cut(g, 'circle', P.navy, 0, 0.4, 0.5, 0.64, 2);
      cut(g, 'circle', P.white, 0, 0.33, 0.36, 0.46, 3, 0, { edge: false });
      for (const s of [-1, 1]) cut(g, 'round', P.orange, s * 0.08, 0.08, 0.14, 0.06, 4);
      cut(g, 'tri', P.orange, 0, 0.5, 0.09, 0.07, 6, Math.PI, { edge: false });
      cut(g, 'circle', P.white, 0, 0.84, 0.1, 0.1, 3);
      cut(g, 'half', P.red, 0, 0.66, 0.4, 0.32, 4);
      cut(g, 'round', P.white, 0, 0.665, 0.44, 0.06, 5);
      face(g, 0, 0.57, 5, 0.9, { white: true, smile: false });
      return g;
    },
    20() { // Crystal: a cut-paper snowflake on a stick
      const g = new T.Group(); stand(g, 0.3, 0.62);
      const f = new T.Group(); f.position.y = 0.66; g.add(f);
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        cut(f, 'rect', 0x9ad1ff, 0, 0, 0.07, 1.0, 1, a);
        cut(f, 'rect', P.white, 0, 0, 0.022, 0.92, 2, a, { edge: false });
      }
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
        const a = (k * Math.PI) / 3, r = 0.36;
        cut(f, 'rect', 0x9ad1ff, -Math.sin(a) * r + Math.cos(a) * s * 0.045, Math.cos(a) * r + Math.sin(a) * s * 0.045, 0.045, 0.15, 1, a - s * 0.8);
      }
      cut(f, 'hex', P.white, 0, 0, 0.28, 0.28, 3);
      face(f, 0, 0, 4, 0.8);
      return g;
    },
    21() { // carousel pony: a side-on pony on a striped pole under a scalloped canopy
      const g = new T.Group();
      cut(g, 'round', P.purple, 0, 0.08, 0.62, 0.08, 2);
      for (let i = 0; i < 11; i++) cut(g, 'rect', i % 2 ? P.white : P.gold, 0, 0.14 + i * 0.1, 0.04, 0.1, 1, 0, { edge: i === 0 || i === 10 });
      for (let i = 0; i < 7; i++) cut(g, 'circle', P.ltpink, -0.3 + i * 0.1, 1.18, 0.1, 0.1, 2);
      cut(g, 'half', P.pink, 0, 1.18, 0.72, 0.34, 3);
      cut(g, 'circle', P.gold, 0, 1.36, 0.07, 0.07, 3);
      const p = new T.Group(); p.scale.set(0.72, 0.72, 1); p.position.set(-0.08, 0.2, 0.05); g.add(p);
      profile(p, { body: 0xffe3f1, back: 0xf7cde2, hoof: P.gold });
      [P.lilac, P.teal, P.lilac, P.teal, P.lilac].forEach((c, i) => cut(p, 'circle', c, 0.2 - i * 0.03, 0.98 - i * 0.075, 0.13, 0.13, 2));
      cut(p, 'round', P.purple, 0, 0.6, 0.24, 0.12, 5);
      cut(p, 'heart', P.pink, -0.22, 0.48, 0.1, 0.1, 5);
      return g;
    },
    22() { // Rudy: a side-on reindeer with branchy antlers and a big red nose
      const g = new T.Group(); stand(g, 0.56);
      profile(g, { body: P.brown, back: 0x86491f, hoof: P.black, snout: P.tan, ear: P.tan });
      cut(g, 'round', P.tan, -0.02, 0.4, 0.4, 0.1, 4, 0, { edge: false });
      cut(g, 'tear', P.white, -0.32, 0.56, 0.08, 0.14, 2, 2.0);
      for (const [x, d] of [[0.27, 0], [0.34, 1]]) {
        strip(g, 0x6b3a17, [x, 0.98], [x - 0.08 + d * 0.12, 1.24], 0.03, 2 + d, { shape: 'rect' });
        strip(g, 0x6b3a17, [x - 0.04 + d * 0.06, 1.1], [x - 0.13 + d * 0.15, 1.15], 0.025, 2 + d, { shape: 'rect' });
      }
      cut(g, 'circle', P.red, 0.53, 0.82, 0.1, 0.1, 6);
      cut(g, 'circle', P.white, 0.51, 0.84, 0.03, 0.03, 7, 0, { edge: false });
      return g;
    },
    23() { // Chip: a round paper cookie with chocolate chips, standing in its block and waving
      const g = new T.Group(); stand(g, 0.4);
      for (const s of [-1, 1]) { strip(g, P.brown, [s * 0.26, 0.6], [s * 0.38, 0.74], 0.05, 1); strip(g, P.brown, [s * 0.1, 0.06], [s * 0.1, 0.36], 0.055, 1); }
      cut(g, 'circle', P.ltbrown, 0, 0.6, 0.58, 0.58, 2);
      cut(g, 'circle', 0xe8b87a, 0, 0.6, 0.48, 0.48, 3, 0, { edge: false });
      for (const [x, y] of [[-0.15, 0.75], [0.14, 0.77], [-0.18, 0.5], [0.17, 0.47], [0, 0.82]]) cut(g, 'circle', P.brown, x, y, 0.06, 0.05, 4, 0, { edge: false });
      face(g, 0, 0.6, 5);
      return g;
    },
    24() { // Santa: a triangle coat, a scalloped beard and a hat that sits right on his head
      const g = new T.Group(); stand(g, 0.4);
      for (const s of [-1, 1]) {
        cut(g, 'round', P.black, s * 0.09, 0.08, 0.15, 0.08, 1);
        strip(g, P.red, [s * 0.14, 0.55], [s * 0.28, 0.36], 0.08, 1);
        cut(g, 'rect', P.white, s * 0.27, 0.37, 0.1, 0.04, 2, s * 0.6, { edge: false });
        cut(g, 'circle', P.green, s * 0.3, 0.32, 0.08, 0.08, 2);
      }
      cut(g, 'trap:0.55', P.red, 0, 0.37, 0.5, 0.52, 2);
      cut(g, 'round', P.white, 0, 0.13, 0.54, 0.07, 3);
      cut(g, 'rect', P.white, 0, 0.38, 0.05, 0.42, 3, 0, { edge: false });
      cut(g, 'rect', P.black, 0, 0.32, 0.44, 0.06, 4, 0, { edge: false });
      cut(g, 'rect', P.gold, 0, 0.32, 0.09, 0.08, 5, 0, { edge: false });
      cut(g, 'rect', P.black, 0, 0.32, 0.045, 0.035, 6, 0, { edge: false });
      cut(g, 'circle', P.skin, 0, 0.76, 0.32, 0.31, 4);
      cut(g, 'scallop', P.white, 0, 0.63, 0.4, 0.34, 5);
      face(g, 0, 0.79, 6, 0.85, { smile: false });
      for (const s of [-1, 1]) cut(g, 'round', P.white, s * 0.05, 0.71, 0.11, 0.05, 7, -s * 0.25, { edge: false });
      cut(g, 'circle', 0xf28f8f, 0, 0.735, 0.055, 0.05, 8, 0, { edge: false });
      cut(g, 'tri', P.red, 0.02, 1.04, 0.34, 0.36, 5, -0.15);
      cut(g, 'round', P.white, 0, 0.9, 0.38, 0.08, 6, -0.05);
      cut(g, 'circle', P.white, 0.047, 1.22, 0.1, 0.1, 6);
      return g;
    },
    25() { // the big present: a purple paper box with a pink bow and a gift tag
      const g = new T.Group(); stand(g, 0.56);
      cut(g, 'rect', P.purple, 0, 0.3, 0.56, 0.42, 2);
      cut(g, 'rect', 0x6440b8, 0, 0.56, 0.62, 0.12, 3);
      cut(g, 'rect', P.pink, 0.16, 0.3, 0.09, 0.42, 3, 0, { edge: false });
      cut(g, 'rect', P.ltpink, 0.16, 0.56, 0.09, 0.12, 4, 0, { edge: false });
      for (const s of [-1, 1]) cut(g, 'round', P.pink, 0.16 + s * 0.09, 0.67, 0.18, 0.1, 3, s * 0.4);
      cut(g, 'circle', P.ltpink, 0.16, 0.65, 0.07, 0.07, 4);
      cut(g, 'round', P.white, -0.2, 0.64, 0.12, 0.08, 4, 0.3);
      cut(g, 'heart', P.red, -0.2, 0.64, 0.05, 0.05, 5, 0.3, { edge: false });
      face(g, -0.08, 0.32, 4, 1.1);
      return g;
    },
  };

  register('paper', BUILD);
})();
