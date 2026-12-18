/**
 * The hero's WebGL world: graded forest backdrop, glass heart, particle cloud
 * that gathers into the heart, and dust. Owns its own render loop; the intro
 * timeline only writes to `state`.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildHeart } from './heart';

const C = {
  navy: new THREE.Color('#0E1630'),
  midnight: new THREE.Color('#141C3A'),
  lilac: new THREE.Color('#B9A8F5'),
  magenta: new THREE.Color('#E0409A'),
  cobalt: new THREE.Color('#3A5BFF'),
  mist: new THREE.Color('#F2F1F7'),
};


export interface HeroState {
  gather: number; // 0 cloud .. 1 heart
  particles: number; // particle opacity
  solid: number; // glass heart opacity
  reveal: number; // forest backdrop opacity
}

export interface HeroScene {
  state: HeroState;
  /** Screen positions (hero-relative px) of the two callout anchors, updated every frame. */
  anchors: { upper: { x: number; y: number; visible: boolean }; lower: { x: number; y: number; visible: boolean } };
  ready: Promise<void>;
  onFrame(cb: () => void): void;
  renderOnce(): void;
  dispose(): void;
}

export function createHeroScene(opts: {
  canvas: HTMLCanvasElement;
  host: HTMLElement;
  photo: { large: string; small: string };
  reducedMotion: boolean;
  /** Optional licensed heart GLB that replaces the procedural model (see README). */
  modelUrl?: string;
}): HeroScene {
  const { canvas, host, reducedMotion } = opts;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = () => host.clientWidth < 900;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.transmissionResolutionScale = coarse ? 0.5 : 0.75;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0, 10);

  const key = new THREE.DirectionalLight(C.lilac, 1.4);
  key.position.set(-4, 5, 6);
  const rim = new THREE.DirectionalLight(C.magenta, 1.2);
  rim.position.set(5, 2, -4);
  scene.add(key, rim, new THREE.AmbientLight(C.midnight, 0.6));

  const state: HeroState = { gather: 0, particles: 1, solid: 0, reveal: 0 };

  /* ---------- Backdrop: the forest photo, graded to dusk in the shader ---------- */
  const bgUniforms = {
    uTex: { value: null as THREE.Texture | null },
    uImgAspect: { value: 1.5 },
    uAspect: { value: 1 },
    uZoom: { value: 1 },
    uDark: { value: 0 },
    uReveal: { value: 0 },
    uSplit: { value: 1 }, // 1 = text on the left (desktop), 0 = centred (phones)
    uNavy: { value: C.navy },
    uMidnight: { value: C.midnight },
    uLilac: { value: C.lilac },
    uPink: { value: new THREE.Color('#E59AC4') },
  };
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: bgUniforms,
      // Opaque on purpose: the glass heart can only refract opaque objects.
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTex; uniform float uImgAspect, uAspect, uZoom, uDark, uReveal, uSplit;
        uniform vec3 uNavy, uLilac, uPink, uMidnight;
        varying vec2 vUv;
        void main() {
          // object-fit: cover, then the slow Ken Burns zoom around a point right of centre
          vec2 uv = vUv;
          vec2 s = uAspect > uImgAspect ? vec2(1.0, uImgAspect / uAspect) : vec2(uAspect / uImgAspect, 1.0);
          uv = (uv - 0.5) * s + 0.5;
          uv = (uv - vec2(0.6, 0.45)) / uZoom + vec2(0.6, 0.45);
          vec3 c = texture2D(uTex, uv).rgb;            // sRGB values
          float l = dot(c, vec3(0.299, 0.587, 0.114));

          // Dusk grade: shadows to navy, mids to violet, the fog to a soft pink-violet glow.
          vec3 g = mix(uNavy * 0.7, vec3(0.30, 0.26, 0.52), smoothstep(0.05, 0.55, l));
          g = mix(g, mix(uLilac, uPink, 0.55) * 0.95, smoothstep(0.55, 0.98, l));
          g = mix(g, c * vec3(0.55, 0.6, 0.85), 0.18);   // keep a little of the real foliage
          // Glow sits low on the horizon; the upper sky falls away to midnight.
          float horizon = exp(-pow((vUv.y - 0.5) / 0.16, 2.0));
          g += uPink * horizon * 0.08;
          g *= mix(1.0, 0.42, smoothstep(0.62, 1.0, vUv.y));
          g *= mix(1.0, 0.55, smoothstep(0.35, 0.0, vUv.y));
          // Navy overlay: darker on the left where the text sits; centred scrim on phones.
          float left = 1.0 - smoothstep(0.05, 0.72, vUv.x);
          float centre = 0.55;
          g = mix(g, uNavy * 0.9, mix(centre, left * 0.82, uSplit));
          g = mix(g, uLilac * 0.35, 0.07);               // slight violet tint
          g *= 1.0 - uDark * 0.65;                       // darkens as you scroll
          // Before the reveal: the intro's midnight gradient with a faint blue glow top-left.
          vec2 q = vUv * vec2(uAspect, 1.0);
          vec3 pre = mix(uMidnight, uNavy, smoothstep(0.0, 0.9, length(vUv - vec2(0.5, 0.6))));
          pre += vec3(0.07, 0.1, 0.32) * 0.5 * (1.0 - smoothstep(0.0, 0.75, length(q - vec2(0.12 * uAspect, 0.92))));
          g = mix(pre, g, uReveal);
          gl_FragColor = vec4(g, 1.0); // already display-referred
        }
      `,
    }),
  );
  bg.position.z = -6;
  bg.renderOrder = -10;
  scene.add(bg);

  const texLoader = new THREE.TextureLoader();
  const photoReady = new Promise<void>((resolve) => {
    texLoader.load(
      coarse || host.clientWidth < 1400 ? opts.photo.small : opts.photo.large,
      (t) => {
        t.colorSpace = THREE.NoColorSpace; // graded by hand in the shader
        t.minFilter = THREE.LinearFilter;
        t.generateMipmaps = false;
        bgUniforms.uTex.value = t;
        bgUniforms.uImgAspect.value = t.image.width / t.image.height;
        resolve();
      },
      undefined,
      () => resolve(),
    );
  });

  /* ---------- Heart ---------- */
  const root = new THREE.Group(); // layout + scroll parallax
  const tilt = new THREE.Group(); // rotation + pointer tilt
  const beat = new THREE.Group(); // lub-dub scale
  root.add(tilt);
  tilt.add(beat);
  scene.add(root);

  const parts = buildHeart(coarse ? 'low' : 'high');
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xf4f1ff,
    metalness: 0,
    roughness: 0.15,
    transmission: 0.9,
    thickness: 1.6,
    ior: 1.42,
    iridescence: 1,
    iridescenceIOR: 1.3,
    iridescenceThicknessMinimum: 120,
    iridescenceThicknessMaximum: 420,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    specularIntensity: 1,
    attenuationColor: new THREE.Color('#a99be8'),
    attenuationDistance: 2.6,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 0,
  });
  const core = (color: THREE.Color, emissive: number) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: emissive, roughness: 0.45, transparent: true, opacity: 0 });
  // The cores must be opaque to show through the glass; they're only blended while fading in, and on phones.
  let coresOpaque = false;
  function setCoresOpaque(on: boolean) {
    if (on === coresOpaque) return;
    coresOpaque = on;
    for (const m of coreMats) { m.transparent = !on; m.needsUpdate = true; }
  }
  const coreMats = [core(C.cobalt, 0.6), core(C.magenta, 0.95), core(C.magenta, 1.1), core(C.cobalt, 0.9)];

  let shellMesh = new THREE.Mesh(parts.shell, glass);
  const inner = new THREE.Group();
  inner.add(
    new THREE.Mesh(parts.cobalt, coreMats[0]),
    new THREE.Mesh(parts.magenta, coreMats[1]),
    new THREE.Mesh(parts.arteries, coreMats[2]),
    new THREE.Mesh(parts.veins, coreMats[3]),
  );
  beat.add(inner, shellMesh);
  let heartSize = parts.size.clone();
  const anchorLocal = { upper: parts.anchors.upper.clone(), lower: parts.anchors.lower.clone() };

  /* ---------- Particles: a loose cloud that gathers onto the heart's surface ---------- */
  const COUNT = coarse ? 3500 : 9000;
  const pGeo = new THREE.BufferGeometry();
  const target = new Float32Array(COUNT * 3);
  const start = new Float32Array(COUNT * 3);
  const rnd = new Float32Array(COUNT * 4);

  function sampleTargets(geometry: THREE.BufferGeometry) {
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build();
    const p = new THREE.Vector3();
    for (let i = 0; i < COUNT; i++) {
      sampler.sample(p);
      target.set([p.x, p.y, p.z], i * 3);
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(target, 3));
    (pGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    pGeo.computeBoundingSphere();
  }
  for (let i = 0; i < COUNT; i++) {
    // Loose cloud, wider than the heart, thinning at the edges.
    const r = 2.4 * Math.cbrt(Math.random()) + 0.3;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    start.set([r * Math.sin(ph) * Math.cos(th) * 1.15, r * Math.cos(ph) * 1.05, r * Math.sin(ph) * Math.sin(th) * 0.7], i * 3);
    rnd.set([0.4 + Math.random() * 0.9, Math.random(), Math.random(), Math.random()], i * 4);
  }
  pGeo.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
  pGeo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  sampleTargets(parts.shell);

  const pUniforms = {
    uTime: { value: 0 },
    uGather: { value: 0 },
    uAlpha: { value: 1 },
    uMouse: { value: new THREE.Vector3(99, 99, 99) },
    uSize: { value: coarse ? 6 : 5 },
    uPR: { value: 1 },
    uA: { value: C.mist },
    uB: { value: C.lilac },
  };
  const particleMat = new THREE.ShaderMaterial({
    uniforms: pUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uGather, uSize, uPR, uAlpha; uniform vec3 uMouse;
      attribute vec3 aStart; attribute vec4 aRnd;
      varying float vAlpha; varying float vMix;
      void main() {
        // Each particle sets off a little later than the last, so the heart condenses rather than snaps.
        float p = smoothstep(aRnd.y * 0.45, aRnd.y * 0.45 + 0.55, uGather);
        p = p * p * (3.0 - 2.0 * p);
        float ph = aRnd.z * 6.2831;
        vec3 drift = vec3(sin(uTime * 0.31 + ph), cos(uTime * 0.23 + ph * 1.3), sin(uTime * 0.19 + ph * 0.7));
        vec3 pos = mix(aStart, position, p) + drift * mix(0.16, 0.012, p);
        // Gentle repulsion from the cursor; it relaxes back once the cursor moves on.
        vec3 d = pos - uMouse;
        float dist = length(d);
        pos += (d / max(dist, 1e-3)) * (1.0 - smoothstep(0.0, 0.75, dist)) * 0.38;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * aRnd.x * uPR * (10.0 / -mv.z);
        vAlpha = uAlpha * (0.35 + 0.6 * aRnd.x) * (0.78 + 0.22 * sin(uTime * 0.8 + ph));
        vMix = aRnd.w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uA, uB; varying float vAlpha; varying float vMix;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(uA, uB, vMix), a * a * vAlpha);
      }
    `,
  });
  const points = new THREE.Points(pGeo, particleMat);
  points.frustumCulled = false;
  beat.add(points);

  /* ---------- Dust that stays around the heart ---------- */
  const DUST = coarse ? 120 : 260;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DUST * 3);
  const dRnd = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    const r = 1.6 + Math.random() * 1.6;
    const th = Math.random() * Math.PI * 2;
    dPos.set([Math.cos(th) * r, (Math.random() - 0.5) * 4.2, Math.sin(th) * r * 0.8], i * 3);
    dRnd.set([0.5 + Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('aStart', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('aRnd', new THREE.BufferAttribute(dRnd, 4));
  const dustUniforms = { ...pUniforms, uGather: { value: 1 }, uAlpha: { value: 0 }, uSize: { value: coarse ? 6.5 : 5.5 }, uMouse: { value: new THREE.Vector3(99, 99, 99) } };
  const dust = new THREE.Points(
    dGeo,
    new THREE.ShaderMaterial({
      uniforms: dustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: particleMat.vertexShader.replace('mix(0.16, 0.012, p)', '0.22'),
      fragmentShader: particleMat.fragmentShader,
    }),
  );
  dust.frustumCulled = false;
  tilt.add(dust);

  /* ---------- Optional licensed GLB: swaps the shell geometry and particle targets ---------- */
  const glbReady = (opts.modelUrl ? new GLTFLoader().loadAsync(opts.modelUrl) : Promise.resolve(null))
    .then((gltf) => {
      if (!gltf) return;
      const geos: THREE.BufferGeometry[] = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
          for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
          geos.push(g.index ? g.toNonIndexed() : g);
        }
      });
      const merged = mergeGeometries(geos);
      if (!merged) return;
      merged.computeBoundingBox();
      const box = merged.boundingBox!;
      const size = box.getSize(new THREE.Vector3());
      const s = parts.size.y / size.y; // match the procedural heart's height
      const c = box.getCenter(new THREE.Vector3());
      merged.translate(-c.x, -c.y, -c.z).scale(s, s, s);
      if (!merged.attributes.normal) merged.computeVertexNormals();
      beat.remove(shellMesh);
      shellMesh = new THREE.Mesh(merged, glass);
      beat.add(shellMesh);
      inner.scale.setScalar(0.92);
      heartSize = size.multiplyScalar(s);
      sampleTargets(merged);
      layout();
    })
    .catch(() => {});

  /* ---------- Layout ---------- */
  let W = 1, H = 1, viewH = 1, viewW = 1, baseY = 0, pxToWorld = 1, mobile = false;
  function layout() {
    W = host.clientWidth;
    H = host.clientHeight;
    mobile = small();
    const pr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    pUniforms.uPR.value = pr;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    viewH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    viewW = viewH * camera.aspect;
    pxToWorld = viewH / H;

    // Backdrop fills the frustum at its depth.
    const d = camera.position.z - bg.position.z;
    const bh = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.02;
    bg.scale.set(bh * camera.aspect, bh, 1);
    bgUniforms.uAspect.value = camera.aspect;
    bgUniforms.uSplit.value = mobile ? 0 : 1;

    if (mobile) {
      // Behind the text, centred, faded back.
      const s = Math.min((0.95 * viewW) / heartSize.x, (0.62 * viewH) / heartSize.y);
      root.scale.setScalar(s);
      root.position.x = 0;
      baseY = -viewH * 0.06;
    } else {
      // Right side, about 45% of the width, bleeding off the bottom edge.
      const s = Math.min((0.43 * viewW) / heartSize.x, (0.96 * viewH) / heartSize.y);
      root.scale.setScalar(s);
      root.position.x = viewW * 0.25;
      baseY = -viewH / 2 + heartSize.y * s * 0.38;
    }
    root.position.y = baseY;
    if (reducedMotion) renderOnce();
  }

  /* ---------- Pointer ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false, ndc: new THREE.Vector2() };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  function onPointer(e: PointerEvent) {
    const r = host.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    pointer.inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    pointer.tx = x * 2 - 1;
    pointer.ty = -(y * 2 - 1);
  }
  function onLeave() { pointer.inside = false; }
  if (!reducedMotion && !coarse) {
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);
  }

  /* ---------- Loop ---------- */
  const anchors = { upper: { x: 0, y: 0, visible: true }, lower: { x: 0, y: 0, visible: true } };
  const frameCbs: (() => void)[] = [];
  let lastNow = performance.now();
  const v = new THREE.Vector3();
  const smoothMouse = new THREE.Vector3(99, 99, 99);
  let t = 0, running = false, raf = 0, visible = true;
  const t0 = performance.now();

  function project(local: THREE.Vector3, out: { x: number; y: number; visible: boolean }) {
    v.copy(local).applyMatrix4(beat.matrixWorld);
    // Facing the camera? Compare the point's offset from the heart centre with the view direction.
    const c = new THREE.Vector3().setFromMatrixPosition(beat.matrixWorld);
    out.visible = v.z - c.z > -0.15 * root.scale.x;
    v.project(camera);
    out.x = (v.x * 0.5 + 0.5) * W;
    out.y = (-v.y * 0.5 + 0.5) * H;
  }

  function update(dt: number) {
    t += dt;
    const scroll = Math.max(0, Math.min(window.scrollY, H * 1.2));

    // Heart scrolls up slower than the page: push it down by part of the scroll distance.
    root.position.y = baseY - scroll * 0.42 * pxToWorld;
    bgUniforms.uDark.value = Math.min(1, scroll / (H * 0.9));
    bgUniforms.uReveal.value = state.reveal;
    bgUniforms.uZoom.value = reducedMotion ? 1 : 1 + 0.05 * (0.5 - 0.5 * Math.cos(((performance.now() - t0) / 20000) * Math.PI));

    if (!reducedMotion) {
      // Slow turn on Y, plus a small tilt towards the pointer.
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.2);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.2);
      tilt.rotation.y = -0.35 + Math.sin(t * 0.13) * 0.42 + pointer.x * 0.16;
      tilt.rotation.x = 0.04 - pointer.y * 0.1;
      // Lub-dub at 60 bpm: a firm first pulse, a softer second one.
      const c = t % 1;
      const lub = Math.exp(-Math.pow((c - 0.08) / 0.055, 2));
      const dub = 0.62 * Math.exp(-Math.pow((c - 0.3) / 0.065, 2));
      beat.scale.setScalar(1 + 0.03 * Math.max(lub, dub) * state.solid);
    } else {
      tilt.rotation.set(0.04, -0.2, 0);
    }

    // Cursor position on the heart's plane, in the particles' local space.
    root.updateMatrixWorld(true);
    if (pointer.inside) {
      pointer.ndc.set(pointer.tx, pointer.ty);
      ray.setFromCamera(pointer.ndc, camera);
      plane.constant = -root.position.z;
      if (ray.ray.intersectPlane(plane, hit)) {
        beat.worldToLocal(hit);
        if (smoothMouse.x > 50) smoothMouse.copy(hit);
        smoothMouse.lerp(hit, Math.min(1, dt * 6));
      }
    } else {
      smoothMouse.lerp(new THREE.Vector3(smoothMouse.x, smoothMouse.y, 40), Math.min(1, dt * 1.5));
    }
    pUniforms.uMouse.value.copy(smoothMouse);

    pUniforms.uTime.value = reducedMotion ? 0 : t;
    pUniforms.uGather.value = state.gather;
    pUniforms.uAlpha.value = state.particles;
    dustUniforms.uTime.value = pUniforms.uTime.value;
    dustUniforms.uAlpha.value = state.solid * (mobile ? 0.5 : 0.85);
    points.visible = state.particles > 0.001;

    const heartAlpha = state.solid * (mobile ? 0.4 : 1);
    glass.opacity = heartAlpha;
    for (const m of coreMats) m.opacity = heartAlpha;
    setCoresOpaque(!mobile && state.solid > 0.999);
    shellMesh.visible = inner.visible = heartAlpha > 0.001;

    project(anchorLocal.upper, anchors.upper);
    project(anchorLocal.lower, anchors.lower);
  }

  function renderOnce() {
    update(0);
    renderer.render(scene, camera);
    for (const cb of frameCbs) cb();
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min((now - lastNow) / 1000, 1 / 30);
    lastNow = now;
    update(dt);
    renderer.render(scene, camera);
    for (const cb of frameCbs) cb();
  }
  function setRunning(on: boolean) {
    if (reducedMotion || on === running) return;
    running = on;
    if (on) { lastNow = performance.now(); loop(); } else cancelAnimationFrame(raf);
  }

  const ro = new ResizeObserver(() => layout());
  ro.observe(host);
  layout();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); });
  io.observe(host);
  const onVis = () => setRunning(visible && !document.hidden);
  document.addEventListener('visibilitychange', onVis);
  if (reducedMotion) window.addEventListener('scroll', () => renderOnce(), { passive: true });

  // Compile shaders before the intro starts so the first frames don't hitch.
  const ready = Promise.all([photoReady, Promise.race([glbReady, new Promise((r) => setTimeout(r, 1500))])]).then(() => {
    renderer.compile(scene, camera);
  });

  return {
    state,
    anchors,
    ready,
    onFrame: (cb) => frameCbs.push(cb),
    renderOnce,
    dispose() {
      setRunning(false);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onPointer);
      renderer.dispose();
      envTex.dispose();
      pmrem.dispose();
    },
  };
}
