/* Neko's Advent — the materials and helpers shared by the Felt, Paper and Clay toy looks.
   Each look has its own 25 toy designs in toy-felt.js, toy-paper.js and toy-clay.js. They build
   with the Classic shape kit, then Toys.style.register() swaps in that look's materials.
   Picked in the Toy Box with the 🎨 button. */
(function () {
  'use strict';
  if (!(window.Toys && window.Toys.ok)) return;
  const { T } = window.Toys.kit;
  const WHITE = new T.Color(0xffffff);

  // ================================================================= textures (drawn once, no image files)
  function canvasTex(draw, repeat, color) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    draw(c.getContext('2d'), 256);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat);
    if (color) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const fibres = (x, n, dark, len) => {
    for (let i = 0; i < n; i++) {
      const px = Math.random() * 256, py = Math.random() * 256, a = Math.random() * Math.PI, l = len * (0.4 + Math.random());
      x.strokeStyle = Math.random() < 0.5 ? `rgba(0,0,0,${dark * Math.random()})` : `rgba(255,255,255,${dark * Math.random()})`;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
  };
  const feltDraw = (x, s) => { x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, s, s); x.lineWidth = 1; fibres(x, 9000, 0.22, 5); };
  const paperDraw = (x, s) => {
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(120,100,70,${Math.random() * 0.06})`; x.fillRect(Math.random() * s, Math.random() * s, 1.5, 1.5); }
    x.lineWidth = 0.7; fibres(x, 500, 0.08, 9);
  };
  const clayDraw = (x, s) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const px = Math.random() * s, py = Math.random() * s, r = 8 + Math.random() * 30, g = x.createRadialGradient(px, py, 0, px, py, r);
      const v = Math.random() < 0.5 ? 0 : 255; g.addColorStop(0, `rgba(${v},${v},${v},0.18)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    x.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { // thumbprints
      const px = Math.random() * s, py = Math.random() * s, a = Math.random() * Math.PI * 2;
      for (let k = 1; k < 7; k++) { x.strokeStyle = `rgba(0,0,0,${0.12 - k * 0.012})`; x.beginPath(); x.ellipse(px, py, k * 3.2, k * 2.2, a, 0, Math.PI * 1.3); x.stroke(); }
    }
  };
  let tex;
  const textures = () => tex || (tex = {
    feltMap: canvasTex(feltDraw, 3, true), feltBump: canvasTex(feltDraw, 3),
    paper: canvasTex(paperDraw, 2, true), clayBump: canvasTex(clayDraw, 2),
  });

  // outline drawn as a slightly bigger back-facing shell, in any color
  function shell(color, k, o = {}) {
    const c = new T.Color(color).convertLinearToSRGB(), a = o.alpha ?? 1;
    return new T.ShaderMaterial({
      uniforms: { k: { value: k }, c: { value: c }, a: { value: a }, shift: { value: new T.Vector3(...(o.shift || [0, 0, 0])) } },
      side: T.BackSide, transparent: a < 1, depthWrite: a >= 1,
      vertexShader: 'uniform float k; uniform vec3 shift; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vec3 n = normalize(mat3(modelMatrix) * normal); w.xyz += n * k + shift; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 c; uniform float a; void main(){ gl_FragColor = vec4(c, a); }',
    });
  }

  // ================================================================= the looks
  const tint = (src, ds, dl) => { const c = src.color.clone(), h = {}; c.getHSL(h); return c.setHSL(h.h, Math.min(1, h.s * ds), Math.min(0.92, h.l * dl)); };
  const isDark = (m) => m.color.r + m.color.g + m.color.b < 0.3;

  const LOOKS = {
    felt: {
      label: 'Felt',
      mat(src) {
        if (src.isMeshBasicMaterial) return src;
        const c = src.color.clone(), t = textures();
        return new T.MeshPhysicalMaterial({ color: c, roughness: 1, metalness: 0, sheen: 1, sheenRoughness: 0.45, sheenColor: c.clone().lerp(WHITE, 0.55), map: t.feltMap, bumpMap: t.feltBump, bumpScale: 2.5 });
      },
      line(src) { const c = this._lines || (this._lines = new Map()); if (!c.has(src)) c.set(src, shell(tint(src, 0.9, 0.55), 0.008)); return c.get(src); },
    },
    paper: {
      label: 'Paper',
      mat(src) {
        if (src.isMeshBasicMaterial) return src;
        return new T.MeshLambertMaterial({ color: src.color.clone().lerp(WHITE, 0.06), map: textures().paper });
      },
    },
    clay: {
      label: 'Clay',
      mat(src) {
        if (src.isMeshBasicMaterial) return isDark(src) ? new T.MeshStandardMaterial({ color: src.color, roughness: 0.12 }) : src; // shiny bead eyes
        return new T.MeshStandardMaterial({ color: tint(src, 1.05, 1.0), roughness: 0.38, metalness: 0, bumpMap: textures().clayBump, bumpScale: 3 });
      },
      geo: lumpy,
    },
  };

  // Clay parts get gently lumpy. The offset depends only on a vertex's position, so the seams
  // of a shape (where two vertices share a spot) move together and never crack open.
  const lumps = new Map();
  function lumpy(g) {
    if (lumps.has(g)) return lumps.get(g);
    const c = g.clone(), p = c.attributes.position;
    g.computeBoundingSphere();
    const amp = Math.min(0.014, g.boundingSphere.radius * 0.06), f = 11;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      p.setXYZ(i,
        x + amp * Math.sin(f * y + 2.1 * Math.sin(f * 0.7 * z)),
        y + amp * Math.sin(f * z + 1.7 * Math.sin(f * 0.8 * x)),
        z + amp * Math.sin(f * x + 1.9 * Math.sin(f * 0.6 * y)));
    }
    lumps.set(g, c); return c;
  }

  function restyle(toy, look) {
    const parts = [], lines = [], cache = look._mats || (look._mats = new Map());
    toy.traverse((o) => { if (o.isMesh && !o.userData.own) (o.material.isShaderMaterial ? lines : parts).push(o); });
    for (const m of parts) {
      const src = m.material;
      m.userData.src = src;
      if (!cache.has(src)) cache.set(src, look.mat(src));
      m.material = cache.get(src);
      if (look.geo && !src.isMeshBasicMaterial) m.geometry = look.geo(m.geometry);
    }
    for (const l of lines) {
      const p = l.parent, mat = look.line && look.line(p.userData.src);
      if (!mat) { p.remove(l); continue; }
      l.material = mat;
    }
    return toy;
  }

  // ================================================================= helpers for the look files
  const Z = new T.Vector3(0, 0, 1);
  // A point on an ellipsoid (center c, radii r) at latitude a and longitude b (b = 0 faces +z),
  // pushed out along the surface normal by lift. Returns the point and the normal.
  function surf(c, r, a, b, lift = 0) {
    const ca = Math.cos(a), sa = Math.sin(a), sb = Math.sin(b), cb = Math.cos(b);
    const n = new T.Vector3((ca * sb) / r[0], sa / r[1], (ca * cb) / r[2]).normalize();
    const p = new T.Vector3(c[0] + r[0] * ca * sb, c[1] + r[1] * sa, c[2] + r[2] * ca * cb).addScaledVector(n, lift);
    return { p, n };
  }
  // turn a mesh so its +z axis points along n
  const stick = (m, n) => { m.quaternion.setFromUnitVectors(Z, n); return m; };
  const own = (m) => { m.userData.own = true; m.traverse((o) => { o.userData.own = true; }); return m; };

  function register(key, build) {
    const look = LOOKS[key], b = {};
    for (let d = 1; d <= 25; d++) b[d] = () => restyle(build[d](), look);
    window.Toys.addLook(key, { label: look.label, build: b });
  }

  window.Toys.style = { LOOKS, textures, shell, surf, stick, own, register };
})();
