/**
 * The DOC TO GO cross-in-a-ring mark, rendered as a slowly turning bronze object.
 * Loaded on demand from Hero.astro, only when the device qualifies (wide screen,
 * WebGL, no reduced-motion preference, no data saver).
 *
 * The static SVG underneath stays visible until the first frame is drawn, and
 * comes back if the WebGL context is lost.
 *
 * Motion model (from the scroll-world conductor pattern):
 * - native scroll is the source of truth: `scrollTarget` is the exact progress
 *   through the hero, so the same scroll position always gives the same pose;
 * - `scrollSmooth` follows it with frame-rate independent damping, dt capped at 1/30 s;
 * - a slow idle sway and a clamped pointer tilt (fine pointers only) sit on top.
 */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

function crossShape(arm: number, len: number, r: number): Shape {
  // A plus sign with rounded outer corners, centred on the origin.
  const a = arm / 2;
  const l = len / 2;
  const s = new Shape();
  s.moveTo(-a + r, l);
  s.lineTo(a - r, l);
  s.quadraticCurveTo(a, l, a, l - r);
  s.lineTo(a, a);
  s.lineTo(l - r, a);
  s.quadraticCurveTo(l, a, l, a - r);
  s.lineTo(l, -a + r);
  s.quadraticCurveTo(l, -a, l - r, -a);
  s.lineTo(a, -a);
  s.lineTo(a, -l + r);
  s.quadraticCurveTo(a, -l, a - r, -l);
  s.lineTo(-a + r, -l);
  s.quadraticCurveTo(-a, -l, -a, -l + r);
  s.lineTo(-a, -a);
  s.lineTo(-l + r, -a);
  s.quadraticCurveTo(-l, -a, -l, -a + r);
  s.lineTo(-l, a - r);
  s.quadraticCurveTo(-l, a, -l + r, a);
  s.lineTo(-a, a);
  s.lineTo(-a, l - r);
  s.quadraticCurveTo(-a, l, -a + r, l);
  return s;
}

/**
 * Bronze with a little life in it: a low-frequency value-noise FBM (4 octaves)
 * in object space breaks up roughness and tints the base colour, so highlights
 * don't read as flat plastic. Patched into MeshStandardMaterial so it keeps
 * three.js PBR lighting and the environment reflections.
 */
function bronzeMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: 0xa77b47, metalness: 0.85, roughness: 0.34, envMapIntensity: 0.9 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vObjPos;
float hash31(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash31(i + vec3(0, 0, 0)), hash31(i + vec3(1, 0, 0)), f.x),
                 mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
                 mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm4(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.4);
    a *= 0.5;
  }
  return v;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float bronzeN = fbm4(vObjPos * 2.6);
diffuseColor.rgb *= mix(0.86, 1.08, bronzeN);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + (bronzeN - 0.5) * 0.22, 0.12, 0.7);`,
      );
  };
  return m;
}

export function mountMark(host: HTMLElement): void {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 8.2);

  const bronze = bronzeMaterial();

  const mark = new Group();
  // Ring with a gap at the upper right, like the logo.
  const ring = new Mesh(new TorusGeometry(1.56, 0.15, 32, 160, Math.PI * 2 * 0.86), bronze);
  ring.rotation.z = Math.PI * 0.3;
  mark.add(ring);
  const dot = new Mesh(new SphereGeometry(0.15, 32, 16), bronze);
  const dotAngle = Math.PI * 0.23;
  dot.position.set(Math.cos(dotAngle) * 1.56, Math.sin(dotAngle) * 1.56, 0);
  mark.add(dot);

  const cross = new Mesh(
    new ExtrudeGeometry(crossShape(0.88, 1.92, 0.12), {
      depth: 0.32,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 4,
      curveSegments: 8,
    }),
    bronze,
  );
  cross.geometry.center();
  mark.add(cross);
  scene.add(mark);

  // Key from upper right, warm; a soft green rim echoes the page's deep green.
  scene.add(new AmbientLight(0xfff3e0, 0.35));
  const key = new DirectionalLight(0xfff1dc, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new DirectionalLight(0x9fc2a8, 1.1);
  rim.position.set(-4, -2, -3);
  scene.add(rim);

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(host);

  // Scroll conductor: exact progress through the hero (0 at top, 1 once the hero has scrolled away).
  const hero = host.closest('section') ?? document.body;
  let scrollTarget = 0;
  let scrollSmooth = 0;
  const readScroll = () => {
    const h = Math.max(1, hero.getBoundingClientRect().height);
    scrollTarget = clamp(window.scrollY / h, 0, 1);
  };
  readScroll();
  scrollSmooth = scrollTarget;
  window.addEventListener('scroll', readScroll, { passive: true });

  // Pointer tilt for fine pointers only, clamped.
  let px = 0;
  let py = 0;
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener(
      'pointermove',
      (e) => {
        px = clamp((e.clientX / window.innerWidth - 0.5) * 0.5, -0.25, 0.25);
        py = clamp((e.clientY / window.innerHeight - 0.5) * 0.35, -0.18, 0.18);
      },
      { passive: true },
    );
  }

  let visible = true;
  let raf = 0;
  let last = 0;
  let first = true;
  let lost = false;
  const t0 = performance.now();
  let rotY = 0;
  let rotX = -0.08;

  const loop = () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !document.hidden && !lost) raf = requestAnimationFrame(frame);
  };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    loop();
  }).observe(host);
  document.addEventListener('visibilitychange', loop);

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    host.classList.remove('is-live'); // the static mark shows again
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false;
    first = true;
    loop();
  });

  function frame(now: number) {
    if (!visible || document.hidden || lost) return;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    const t = (now - t0) / 1000;

    scrollSmooth = damp(scrollSmooth, scrollTarget, 5.2, dt);

    // Scroll turns the mark a quarter turn and tips it back as the hero leaves.
    const targetY = Math.sin(t * 0.35) * 0.4 + px + scrollSmooth * Math.PI * 0.5;
    const targetX = py - 0.08 + scrollSmooth * 0.35;
    rotY = damp(rotY, targetY, 2.4, dt);
    rotX = damp(rotX, targetX, 2.4, dt);
    mark.rotation.set(rotX, rotY, 0);
    mark.position.y = Math.sin(t * 0.6) * 0.05;

    renderer.render(scene, camera);
    if (first) {
      first = false;
      host.classList.add('is-live');
    }
    raf = requestAnimationFrame(frame);
  }
  loop();
}
