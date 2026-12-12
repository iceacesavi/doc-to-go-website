/**
 * The DOC TO GO cross-in-a-ring mark, rendered as a slowly turning bronze object.
 * Loaded on demand from Hero.astro, only when the device qualifies.
 * The static SVG underneath stays visible until the first frame is drawn.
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
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three';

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

export function mountMark(host: HTMLElement): void {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 8.2);

  const bronze = new MeshStandardMaterial({ color: 0xa77b47, metalness: 0.75, roughness: 0.32 });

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

  scene.add(new AmbientLight(0xfff3e0, 0.9));
  const key = new DirectionalLight(0xfff1dc, 2.6);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new DirectionalLight(0x9fc2a8, 1.4); // a touch of the site's green in the shadows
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

  // Gentle tilt toward the pointer.
  let tx = 0;
  let ty = 0;
  window.addEventListener(
    'pointermove',
    (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 0.5;
      ty = (e.clientY / window.innerHeight - 0.5) * 0.35;
    },
    { passive: true },
  );

  let visible = true;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) loop();
  }).observe(host);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loop();
  });

  let raf = 0;
  let first = true;
  const t0 = performance.now();
  function loop() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function frame(now: number) {
    if (!visible || document.hidden) return;
    const t = (now - t0) / 1000;
    mark.rotation.y += (Math.sin(t * 0.35) * 0.45 + tx - mark.rotation.y) * 0.04;
    mark.rotation.x += (ty - 0.08 - mark.rotation.x) * 0.04;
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
