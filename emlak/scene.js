// Ana ekrandaki 3D sahne: döndürülebilir ev, bahçe, gece/gündüz.
(() => {
  const hero = document.querySelector('.hero'), canvas = document.querySelector('#scene');
  if (!window.THREE || !canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { return; } // WebGL yoksa düz arka plan kalır
  hero.classList.add('has3d');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 200);
  const world = new THREE.Group();
  scene.add(world);

  const mats = {};
  const mat = c => mats[c] ??= new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), roughness: .8 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1c3552, roughness: .2, metalness: .3, emissive: 0xffb347, emissiveIntensity: 0 });
  const add = (geo, m, x, y, z, parent = world) => {
    const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);

  // ada
  add(new THREE.CylinderGeometry(6.2, 6.2, .5, 48), '#6fa362', 0, -.25, 0);
  add(new THREE.CylinderGeometry(6.2, 4.2, 1.8, 48), '#8a6448', 0, -1.4, 0);

  // ev: yükselerek gelen parçalar
  const parts = [];
  const part = () => { const g = new THREE.Group(); world.add(g); parts.push(g); return g; };
  const walls = part();
  box(4, 2.4, 3, '#f4efe6', -.4, 1.2, -.4, walls);
  box(2.2, 1.6, 2.4, '#d9cbb2', 2.6, .8, -.1, walls);
  box(2.4, .18, 2.6, '#1b2f4a', 2.65, 1.69, -.1, walls);

  const roof = part();
  const tri = new THREE.Shape([new THREE.Vector2(-1.85, 0), new THREE.Vector2(1.85, 0), new THREE.Vector2(0, 1.5)]);
  add(new THREE.ExtrudeGeometry(tri, { depth: 4.4, bevelEnabled: false }), '#a8503f', -2.6, 2.4, -.4, roof).rotation.y = Math.PI / 2;
  box(.45, 1.2, .45, '#8a4133', -1.5, 3.4, -1.1, roof);

  const details = part();
  box(.8, 1.4, .1, '#3d6fa5', -.4, .7, 1.14, details);
  add(new THREE.SphereGeometry(.06), '#c9a45c', -.15, .7, 1.22, details);
  for (const [x, y, z, w] of [[-1.7, 1.35, 1.12, .85], [.9, 1.35, 1.12, .85], [2.6, .85, 1.12, 1.4]]) {
    box(w + .14, 1.04, .06, '#ffffff', x, y, z - .02, details);
    box(w, .9, .08, glass, x, y, z, details);
    box(.05, .9, .1, '#ffffff', x, y, z, details);
  }
  for (const x of [-1.3, .5]) box(.08, .7, .9, glass, -2.42, 1.4, x - .4, details);
  box(1.4, .12, .6, '#c9c2b4', -.4, .06, 1.45, details);

  // bahçe
  for (let i = 0; i < 6; i++) box(.7, .05, .4, '#e6dfd0', -.4 + (i % 2) * .12, .03, 2.1 + i * .65);
  box(2.2, .1, 1.5, '#e6dfd0', 3, .05, 2.4);
  box(1.9, .1, 1.2, new THREE.MeshStandardMaterial({ color: 0x2fa8d8, roughness: .15 }), 3, .09, 2.4);
  const trees = [];
  for (const [x, z, s] of [[-4.2, 1.2, 1.2], [-3.7, -2.6, 1], [4.6, -1.8, .9], [1.2, -4.2, 1.1], [-4.5, 3, .7]]) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); world.add(t); trees.push(t);
    add(new THREE.CylinderGeometry(.12, .18, 1, 8), '#6b4a32', 0, .5, 0, t);
    add(new THREE.IcosahedronGeometry(.75), '#3f7d4a', 0, 1.45, 0, t);
    add(new THREE.IcosahedronGeometry(.5), '#549a58', .2, 2.05, .1, t);
  }
  for (let x = -5; x <= 5; x += .45) {
    if (Math.abs(x + .4) < .9) continue;
    const z = Math.sqrt(33 - x * x);
    box(.1, .55, .1, '#ffffff', x, .27, z);
  }
  // "satılık" tabelası
  box(.09, 1.1, .09, '#6b4a32', -2.3, .55, 3.2);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#c9a45c'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#0e1b2c'; g.font = '800 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('SATILIK', 128, 66);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  box(1.2, .6, .08, new THREE.MeshBasicMaterial({ map: tex }), -2.3, 1.25, 3.2);

  const clouds = [[-5, 5.6, -3], [5, 6.2, -2], [1, 5, -6]].map(([x, y, z]) => {
    const k = new THREE.Group(); k.position.set(x, y, z); world.add(k);
    for (const [dx, r] of [[-.6, .45], [0, .65], [.65, .4]]) add(new THREE.SphereGeometry(r, 16, 12), '#ffffff', dx, 0, 0, k).castShadow = false;
    return k;
  });

  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x4a5a3a, .75);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.1);
  sun.position.set(6, 10, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  sun.shadow.bias = -.0005;
  const lamp = new THREE.PointLight(0xffb347, 0, 9);
  lamp.position.set(-.4, 1.8, 2);
  scene.add(hemi, sun, lamp);

  let night = false, mix = 0;
  const btn = document.querySelector('#daynight');
  btn.hidden = false;
  btn.onclick = () => {
    night = !night;
    hero.classList.toggle('night', night);
    btn.textContent = night ? '☀️ Gündüz' : '🌙 Gece';
    if (still) { mix = +night; draw(0); }
  };

  // sürükleyerek döndürme (dikey kaydırma serbest kalır)
  let angle = -.45, speed = 0, dragX = null, px = 0;
  canvas.onpointerdown = e => { dragX = e.clientX; speed = 0; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => {
    if (dragX === null) return;
    speed = (e.clientX - dragX) * .006; angle += speed; dragX = e.clientX;
    if (still) draw(0);
  };
  canvas.onpointerup = canvas.onpointercancel = () => { dragX = null; };
  hero.addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; });

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => { t = Math.min(Math.max(t, 0), 1); return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; };

  function draw(sec) {
    if (!still && dragX === null) { speed *= .94; angle += speed + .0018; }
    world.rotation.y = angle;
    world.position.y = still ? 0 : Math.sin(sec * .9) * .12;
    parts.forEach((p, i) => { p.position.y = still ? 0 : (1 - ease((sec - .2 - i * .45) / 1.1)) * 7; p.visible = still || sec > .2 + i * .45; });
    trees.forEach((t, i) => { if (!still) t.rotation.z = Math.sin(sec * 1.4 + i) * .03; });
    clouds.forEach((k, i) => { if (!still) k.position.x += Math.sin(sec * .3 + i * 2) * .004; });
    if (!still) mix += (night - mix) * .05;
    hemi.intensity = .75 - .55 * mix;
    sun.intensity = 1.1 - .9 * mix;
    sun.color.set(0xfff0d0).lerp(new THREE.Color(0x7f9cff), mix);
    glass.emissiveIntensity = mix * .9;
    lamp.intensity = mix * 1.6;
    camera.position.x += ((still ? 0 : px * 2.5) - camera.position.x) * .05;
    camera.lookAt(0, 1.2, 0);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // dar ekranda ada sığacak kadar uzaklaş
    const d = Math.max(23, 24 / camera.aspect);
    camera.position.set(camera.position.x, d * .36, d);
    camera.updateProjectionMatrix();
    draw(still ? 0 : clock());
  }
  const t0 = performance.now(), clock = () => (performance.now() - t0) / 1000;
  new ResizeObserver(resize).observe(canvas);

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  if (!still) renderer.setAnimationLoop(() => { if (visible) draw(clock()); });
})();
