// Ana ekrandaki 3D sahne: modern apartman, döndürme ve gece/gündüz.
(() => {
  const hero = document.querySelector('.hero'), canvas = document.querySelector('#scene');
  if (!window.THREE || !canvas) return;
  const T = THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); }
  catch { return; } // WebGL yoksa düz arka plan kalır
  hero.classList.add('has3d');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 1, 600);

  // sabit tohumlu rastgele: her açılışta aynı bina
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const tex = (w, h, paint, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
  };
  const grain = (base, amp, n = 9000) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${rnd() * amp})` : `rgba(255,255,255,${rnd() * amp})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  };
  const std = o => new T.MeshStandardMaterial(o);
  const col = (c, rough = .85, metal = 0) => std({ color: new T.Color(c).convertSRGBToLinear(), roughness: rough, metalness: metal });

  const stone = std({ roughness: .9, map: tex(512, 512, (g, w, h) => {
    grain('#d8d0c2', .12)(g, w, h); g.strokeStyle = 'rgba(90,80,65,.35)'; g.lineWidth = 2;
    for (let y = 0, r = 0; y <= h; y += 64, r++) { g.strokeRect(0, y, w, 0.1); for (let x = (r % 2) * 64; x < w; x += 128) g.strokeRect(x, y, .1, 64); }
  }, .5, 2) });
  const wood = std({ roughness: .65, map: tex(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 16) { g.fillStyle = `hsl(25,${38 + rnd() * 10}%,${28 + rnd() * 12}%)`; g.fillRect(x, 0, 15, h); g.fillStyle = '#2a1a10'; g.fillRect(x + 15, 0, 1, h); }
  }, 1, 4) });
  const white = col('#e9e7e2', .8), dark = col('#2b2e33', .5, .4), metal = col('#9aa0a6', .3, .9), slab = col('#c9c6bf', .9);
  const pane = std({ color: 0x8fa9bd, metalness: .9, roughness: .06, envMapIntensity: 1.4 });
  const rail = std({ color: 0xbfd8e0, metalness: .5, roughness: .05, transparent: true, opacity: .32 });

  // odalar: perdeli farklı iç mekânlar, gece ışık verir
  const rooms = [0, 1, 2, 3, 4].map(i => {
    const map = tex(128, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a5a6a'); gr.addColorStop(1, '#1d252e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b9b2a4'; if (i % 2) g.fillRect(0, 0, 28 + i * 6, h); else g.fillRect(w - 24 - i * 5, 0, 60, h);
      g.fillStyle = '#5b4a3c'; g.fillRect(30, 92, 56, 36); g.fillStyle = '#ffe9b8'; g.fillRect(58, 16, 14, 8);
    });
    return std({ map, roughness: .08, metalness: .55, emissive: 0xffbd6b, emissiveMap: map, emissiveIntensity: 0 });
  });
  const lit = rooms.map((_, i) => [2.4, 0, 1.7, .25, 3][i]);

  const model = new T.Group(); scene.add(model);
  const boxGeo = new T.BoxGeometry(1, 1, 1);
  const box = (w, h, d, m, x, y, z, p = model) => {
    const o = new T.Mesh(boxGeo, m); o.scale.set(w, h, d); o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true; p.add(o); return o;
  };

  // zemin: çim, kaldırım, yol
  const disc = (r, m, y) => { const o = new T.Mesh(new T.CircleGeometry(r, 96), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; scene.add(o); };
  disc(220, std({ map: tex(256, 256, grain('#596b45', .25), 90, 90), roughness: 1 }), -.05);
  box(36, .2, 26, std({ map: tex(256, 256, (g, w, h) => { grain('#aaa69d', .12)(g, w, h); g.strokeStyle = '#77736b'; for (let k = 0; k <= w; k += 64) { g.strokeRect(k, 0, .1, h); g.strokeRect(0, k, w, .1); } }, 9, 7), roughness: .95 }), 0, 0, 1);
  box(120, .1, 8, std({ map: tex(256, 256, grain('#34363a', .18), 30, 2), roughness: .9 }), 0, .02, 18.5);
  for (let x = -56; x < 58; x += 5) box(2.4, .02, .18, white, x, .09, 18.5);

  // bina
  const FH = 3.2, floors = 7, W = 18, D = 10, base = 4;
  const building = new T.Group(); model.add(building);
  const bb = (...a) => box(...a, building);
  const win = (x, y, z, w, h, side = false) => {
    const m = rooms[Math.floor(rnd() * 5)];
    const g = new T.Group(); g.position.set(x, y, z); if (side) g.rotation.y = Math.sign(x) * Math.PI / 2; building.add(g);
    box(w, h, .06, m, 0, 0, .02, g);
    for (const s of [-1, 0, 1]) box(.07, h, .1, dark, s * w / 2, 0, .05, g);
    for (const s of [-1, 1]) box(w, .07, .1, dark, 0, s * h / 2, .05, g);
  };
  // giriş katı: vitrinler, kapı, saçak
  bb(W - .6, base, D - .6, dark, 0, base / 2, 0);
  for (const x of [-6.6, -3.6, 3.6, 6.6]) win(x, 1.8, D / 2 - .25, 2.7, 3);
  win(0, 1.6, D / 2 - .25, 2.4, 3);
  bb(4.6, .18, 2.4, metal, 0, 3.45, D / 2 + .7);
  for (const x of [-2.1, 2.1]) bb(.12, 3.4, .12, metal, x, 1.7, D / 2 + 1.75);
  for (const x of [-9, -5.1, 5.1, 9]) bb(.7, base, .7, stone, x * .97, base / 2, D / 2 - .1);
  bb(W + .4, .45, D + .4, slab, 0, base + .1, 0);

  for (let f = 0; f < floors; f++) {
    const y = base + .3 + f * FH, mid = y + FH / 2;
    bb(W - .2, FH, D - .2, white, 0, mid, -.1);
    bb(3.4, FH, .4, wood, 0, mid, D / 2);
    win(0, mid, D / 2 + .22, 1.1, 2.4);
    for (const s of [-1, 1]) {
      bb(1.3, FH, .5, stone, s * 8.4, mid, D / 2);
      win(s * 6.4, y + 1.35, D / 2 + .02, 2.3, 2.5);
      win(s * 3.35, y + 1.35, D / 2 + .02, 2.9, 2.5);
      // balkon
      bb(6.4, .22, 1.9, slab, s * 4.85, y + .02, D / 2 + .9);
      bb(6.3, 1, .04, rail, s * 4.85, y + .63, D / 2 + 1.8).castShadow = false;
      bb(6.4, .07, .08, metal, s * 4.85, y + 1.16, D / 2 + 1.8);
      for (const e of [-1, 1]) bb(.04, 1, 1.8, rail, s * 4.85 + e * 3.17, y + .63, D / 2 + .9).castShadow = false;
      if (rnd() < .6) { const px = s * (2.3 + rnd() * 4.5); bb(.5, .45, .5, dark, px, y + .35, D / 2 + 1.35); bb(.55, .5, .55, col('#47663a'), px, y + .8, D / 2 + 1.35); }
      // yan cepheler
      bb(.3, FH, 3, stone, s * (W / 2 - .05), mid, -.1);
      for (const z of [-3.2, 3]) win(s * (W / 2 - .09), y + 1.45, z, 1.8, 2, true);
    }
    for (const x of [-6, -2, 2, 6]) { const m = rooms[Math.floor(rnd() * 5)]; bb(2, 1.9, .06, m, x, mid, -D / 2 - .08); }
  }
  const top = base + .3 + floors * FH;
  bb(W + .5, .35, D + 1.6, slab, 0, top + .1, .5);
  bb(11, 2.7, 6, stone, -1.5, top + 1.6, -1.3);
  for (const x of [-4.6, -1.5, 1.6]) win(x, top + 1.5, 1.75, 2.6, 2.2);
  bb(12, .25, 7.4, dark, -1.5, top + 3.05, -.8);
  bb(W, 1, .05, rail, 0, top + .8, D / 2 + 1).castShadow = false;
  bb(W, .08, .1, metal, 0, top + 1.32, D / 2 + 1);
  for (const x of [5, 6.6]) bb(1.3, .9, 1.3, metal, x, top + .7, -2);

  // komşu binalar
  const facade = (hue, l) => std({ roughness: .8, map: tex(256, 256, (g, w, h) => {
    grain(`hsl(${hue},14%,${l}%)`, .08)(g, w, h);
    for (let y = 14; y < h; y += 42) for (let x = 14; x < w; x += 48) { g.fillStyle = `hsl(210,25%,${22 + rnd() * 30}%)`; g.fillRect(x, y, 30, 26); }
  }) });
  for (const [x, z, w, h, d, hue, l] of [[-24, -8, 10, 19, 9, 30, 68], [23, -10, 11, 24, 9, 210, 62], [-13, -24, 12, 27, 8, 15, 58], [10, -27, 14, 17, 8, 45, 72], [36, -20, 9, 15, 8, 0, 66], [-38, -18, 11, 14, 9, 200, 70]]) {
    box(w, h, d, facade(hue, l), x, h / 2, z); box(w + .4, .5, d + .4, slab, x, h, z);
  }

  // ağaçlar: binlerce yaprak
  const leafGeo = new T.PlaneGeometry(.34, .22);
  const leaves = new T.InstancedMesh(leafGeo, std({ roughness: .9, side: T.DoubleSide }), 14 * 700);
  leaves.castShadow = true; model.add(leaves);
  const d3 = new T.Object3D(), green = new T.Color(); let n = 0;
  for (const [x, z, s] of [[-13, 11, 1], [-7.5, 12, .85], [7.5, 12, .85], [13, 11, 1.05], [-14, 1, 1.15], [14.5, 0, 1.1], [-15, -8, .9], [15, -9, 1], [-21, 12, 1], [22, 12, .95], [-29, 11, 1], [30, 12, 1], [-19, 3, .8], [19, 4, .85]]) {
    const trunk = new T.Mesh(new T.CylinderGeometry(.14 * s, .24 * s, 3.4 * s, 8), col('#5a4332'));
    trunk.position.set(x, 1.7 * s, z); trunk.castShadow = true; model.add(trunk);
    for (let i = 0; i < 700; i++) {
      const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.cbrt(rnd()) * 2.1 * s, q = Math.sqrt(1 - u * u);
      d3.position.set(x + r * q * Math.cos(a), 4.3 * s + r * u * 1.15, z + r * q * Math.sin(a));
      d3.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); d3.updateMatrix(); leaves.setMatrixAt(n, d3.matrix);
      leaves.setColorAt(n++, green.setHSL(.24 + rnd() * .07, .45, .1 + rnd() * .14));
    }
  }
  // çit bitkileri, lambalar, araçlar
  for (const s of [-1, 1]) box(8, .7, .9, col('#3d5a32', 1), s * 7.6, .4, 8.4);
  const bulb = std({ color: 0xffffff, emissive: 0xffc97a, emissiveIntensity: 0 });
  for (const x of [-10, -3.5, 3.5, 10]) { box(.12, 3.4, .12, dark, x, 1.7, 13.3); box(.45, .2, .45, bulb, x, 3.45, 13.3); }
  const tire = col('#141414', .9), wheel = new T.CylinderGeometry(.42, .42, .28, 20);
  const extrude = (pts, depth, m, g, z) => {
    const s = new T.Shape(pts.map(p => new T.Vector2(...p)));
    const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 3 }), m);
    o.position.z = z - depth / 2; o.castShadow = true; g.add(o);
  };
  for (const [x, z, c] of [[-8, 17, '#8d1f24'], [5, 17, '#dfe2e5'], [13, 20.2, '#1f3c5c']]) {
    const g = new T.Group(); g.position.set(x, .1, z); model.add(g);
    const paint = std({ color: new T.Color(c).convertSRGBToLinear(), metalness: .6, roughness: .25 });
    extrude([[-2.2, .4], [2.2, .4], [2.25, .9], [1.4, 1.05], [-2.15, 1.05]], 1.7, paint, g, 0);
    extrude([[-1.6, 1.05], [1.1, 1.05], [.35, 1.65], [-1.05, 1.65]], 1.55, pane, g, 0);
    box(1.35, .08, 1.6, paint, -.35, 1.72, 0, g);
    for (const wx of [-1.4, 1.45]) for (const wz of [-.85, .85]) { const w = new T.Mesh(wheel, tire); w.rotation.x = Math.PI / 2; w.position.set(wx, .42, wz); g.add(w); }
  }

  // gökyüzü ve yansımalar
  const sky = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { night: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float night;varying vec3 p;
      void main(){float h=clamp(normalize(p).y*2.4,0.,1.);
      vec3 day=mix(vec3(.93,.78,.62),vec3(.22,.45,.75),pow(h,.6));
      vec3 dark=mix(vec3(.13,.13,.27),vec3(.008,.014,.045),h);
      gl_FragColor=vec4(mix(day,dark,night),1.);}`
  });
  scene.add(new T.Mesh(new T.SphereGeometry(400, 32, 16), sky));
  const pm = new T.PMREMGenerator(renderer), envScene = new T.Scene();
  envScene.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), sky));
  let env;
  const bake = k => { sky.uniforms.night.value = k; env?.dispose(); env = pm.fromScene(envScene); scene.environment = env.texture; };
  bake(0);
  scene.fog = new T.Fog(0xd9c2a8, 90, 260);

  const hemi = new T.HemisphereLight(0xbfd6ff, 0x55503f, .35);
  const sun = new T.DirectionalLight(0xffddb0, 2);
  sun.position.set(30, 38, 34); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -30, near: 1, far: 140 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
  const lamps = [-6, 6].map(x => { const l = new T.PointLight(0xffc27a, 0, 18, 2); l.position.set(x, 3, 9); scene.add(l); return l; });
  scene.add(hemi, sun);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let night = false, mix = 0, baked = 0, last = 0;
  const btn = document.querySelector('#daynight');
  btn.hidden = false;
  btn.onclick = () => {
    night = !night;
    hero.classList.toggle('night', night);
    btn.textContent = night ? '☀️ Gündüz' : '🌙 Gece';
    if (still) { mix = +night; draw(0); }
  };

  // sürükleyerek döndürme (dikey kaydırma serbest kalır)
  let angle = .55, speed = 0, dragX = null, dist = 80, shift = 0;
  canvas.onpointerdown = e => { dragX = e.clientX; speed = 0; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => {
    if (dragX === null) return;
    speed = (e.clientX - dragX) * .005; angle -= speed; dragX = e.clientX;
    if (still) draw(0);
  };
  canvas.onpointerup = canvas.onpointercancel = () => { dragX = null; };

  const fogDay = new T.Color(0xd9c2a8), fogNight = new T.Color(0x1d1d38);
  function draw(sec) {
    // kamera giriş cephesinin önünde salınır
    const sway = still || dragX !== null ? 0 : Math.sin(sec * .12) * .22;
    if (dragX === null) speed *= .93; else speed = 0;
    angle -= speed;
    const a = angle + sway, intro = still ? 0 : Math.max(0, 1 - sec / 2.5) ** 3;
    const d = dist * (1 + intro * .5);
    camera.position.set(Math.sin(a) * d, 17 + intro * 25, Math.cos(a) * d);
    camera.lookAt(0, 12, 0);
    const dt = Math.min(Math.max(sec - last, 0), 1); last = sec;
    if (!still) mix += (night - mix) * (1 - Math.exp(-dt * 2.5));
    if (Math.abs(mix - baked) > .24 || (mix !== baked && Math.abs(night - mix) < .01)) { if (Math.abs(night - mix) < .01) mix = +night; bake(baked = mix); }
    sky.uniforms.night.value = mix;
    sun.intensity = 2 - 1.85 * mix; sun.color.set(0xffddb0).lerp(new T.Color(0x8aa4ff), mix);
    hemi.intensity = .35 - .2 * mix;
    scene.fog.color.copy(fogDay).lerp(fogNight, mix);
    rooms.forEach((m, i) => { m.emissiveIntensity = mix * lit[i]; });
    bulb.emissiveIntensity = mix * 3;
    lamps.forEach(l => { l.intensity = mix * 2.5; });
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w > 860;
    dist = wide ? Math.max(88, 135 / camera.aspect) : Math.max(70, 62 / camera.aspect);
    // geniş ekranda binayı sağa kaydır, yazıya yer kalsın
    shift = wide ? w * .2 : 0;
    camera.setViewOffset(w, h, -shift, 0, w, h);
    draw(still ? 0 : clock());
  }
  const t0 = performance.now(), clock = () => (performance.now() - t0) / 1000;
  new ResizeObserver(resize).observe(canvas);

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  if (!still) renderer.setAnimationLoop(() => { if (visible) draw(clock()); });
})();
