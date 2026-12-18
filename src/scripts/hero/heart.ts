/**
 * Procedural anatomical heart, used until a licensed GLB is supplied.
 *
 * Units: the heart is about 3 units tall. +x is the viewer's right (the
 * patient's left), +y is up, +z faces the viewer. Everything is returned
 * already centred on its bounding box so the caller can scale it freely.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TILT = 0.45; // ventricles lean so the apex points down and to the viewer's right
const GROOVE_U = Math.PI / 2 - 0.25; // front interventricular groove, in azimuth

/** A point on the ventricle surface, before the tilt. u: azimuth, v: polar (0 = top). */
function ventriclePoint(u: number, v: number, inset = 0): THREE.Vector3 {
  const sv = Math.sin(v);
  const cv = Math.cos(v);
  let x = sv * Math.cos(u);
  let y = cv;
  let z = sv * Math.sin(u);

  // Taper the lower half to a rounded apex, flatten the top into the base.
  const t = Math.max(0, -cv);
  const taper = 1 - 0.52 * Math.pow(t, 1.7);
  x *= taper;
  z *= taper * 0.86;
  y = y > 0 ? y * 0.62 : y * 1.32;

  // Right ventricle bulges forward on the viewer's left.
  const rv = Math.exp(-Math.pow((u - (Math.PI / 2 + 0.55)) / 0.7, 2)) * Math.exp(-Math.pow((v - 1.5) / 0.7, 2));
  // Shallow groove between the ventricles.
  const groove = Math.exp(-Math.pow((u - GROOVE_U) / 0.13, 2)) * Math.min(1, v / 0.6);
  const r = 1.08 * (1 + 0.1 * rv - 0.045 * groove) - inset;
  const p = new THREE.Vector3(x * r, y * 1.08 - inset * Math.sign(y) * 0.2, z * r);
  return p.applyAxisAngle(new THREE.Vector3(0, 0, 1), TILT);
}

function ventricleGeometry(inset = 0, seg = 140): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    // SphereGeometry: u runs 0..1 over phi, v runs 1..0 from top to bottom.
    const u = uv.getX(i) * Math.PI * 2;
    const v = (1 - uv.getY(i)) * Math.PI;
    // Match three's phi direction (x = -cos(phi)), so u lines up with ventriclePoint.
    const p = ventriclePoint(Math.PI - u, v, inset);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  return g;
}

function blob(center: [number, number, number], r: number, s: [number, number, number], seg = 48) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
  g.scale(...s);
  g.translate(...center);
  return g;
}

function tube(points: [number, number, number][], radius: number, seg = 96, radial = 28, taper = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, seg, radius, radial, false);
  if (taper) {
    // Narrow the far end a little so branches read as vessels, not pipes.
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= seg; i++) {
      const c = curve.getPointAt(i / seg);
      const k = 1 - taper * (i / seg);
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j;
        const p = new THREE.Vector3().fromBufferAttribute(pos, idx).sub(c).multiplyScalar(k).add(c);
        pos.setXYZ(idx, p.x, p.y, p.z);
      }
    }
    g.computeVertexNormals();
  }
  return g;
}

/* Great vessels, shared by the glass shell and the coloured cores inside it. */
const AORTA: [number, number, number][] = [
  [0.02, 0.45, 0.18], [-0.04, 1.2, 0.2], [0.02, 1.78, 0.06], [0.36, 2.02, -0.24], [0.72, 1.82, -0.52], [0.84, 1.2, -0.62], [0.84, 0.4, -0.66],
];
const PULMONARY: [number, number, number][] = [
  [0.38, 0.5, 0.52], [0.44, 0.98, 0.5], [0.56, 1.28, 0.28], [0.86, 1.36, -0.02], [1.14, 1.3, -0.16],
];
const PULM_RIGHT: [number, number, number][] = [
  [0.58, 1.26, 0.22], [0.2, 1.38, -0.3], [-0.5, 1.34, -0.36],
];
const SVC: [number, number, number][] = [[-0.72, 0.9, 0.02], [-0.74, 1.4, 0.0], [-0.72, 1.78, -0.04]];
const BRANCHES: [number, number, number][][] = [
  [[0.02, 1.8, 0.06], [-0.06, 2.2, 0.08], [-0.12, 2.5, 0.1]],
  [[0.28, 1.98, -0.18], [0.3, 2.3, -0.22], [0.32, 2.56, -0.24]],
  [[0.54, 1.96, -0.4], [0.62, 2.24, -0.46], [0.7, 2.5, -0.5]],
];

export interface HeartParts {
  /** The glass shell: one merged geometry, also used to sample the particle targets. */
  shell: THREE.BufferGeometry;
  /** Cobalt core of the ventricles and atria. */
  cobalt: THREE.BufferGeometry;
  /** Magenta core of the aorta and pulmonary trunk. */
  magenta: THREE.BufferGeometry;
  /** Surface vessels: arteries (magenta) and veins (cobalt). */
  arteries: THREE.BufferGeometry;
  veins: THREE.BufferGeometry;
  /** Anchor points for the floating callouts, in the same space. */
  anchors: { upper: THREE.Vector3; lower: THREE.Vector3 };
  size: THREE.Vector3;
}

/** Surface vessel following (u, v) waypoints on the ventricle. */
function surfaceVessel(uv: [number, number][], radius: number, lift: number) {
  const curve = new THREE.CatmullRomCurve3(uv.map(([u, v]) => new THREE.Vector3(u, v, 0)));
  const pts = curve.getPoints(60).map((p) => {
    const a = ventriclePoint(p.x, p.y);
    return [a.x * lift, a.y * lift, a.z * lift] as [number, number, number];
  });
  return tube(pts, radius, 80, 8, 0.6);
}

export function buildHeart(quality: 'high' | 'low' = 'high'): HeartParts {
  const seg = quality === 'high' ? 140 : 90;

  const shell = mergeGeometries([
    ventricleGeometry(0, seg),
    blob([-0.68, 0.72, 0.06], 0.5, [1, 0.86, 0.92]), // right atrium
    blob([0.36, 0.82, -0.46], 0.48, [1.1, 0.8, 0.9]), // left atrium
    blob([0.86, 0.76, 0.26], 0.22, [1.2, 0.7, 0.8], 32), // left auricle
    tube(AORTA, 0.25),
    tube(PULMONARY, 0.21, 80, 26, 0.2),
    tube(PULM_RIGHT, 0.14, 60, 20, 0.15),
    tube(SVC, 0.17, 40, 24),
    ...BRANCHES.map((b) => tube(b, 0.09, 30, 16, 0.2)),
  ])!;

  const cobalt = mergeGeometries([
    ventricleGeometry(0.46, 72),
    blob([-0.66, 0.72, 0.06], 0.24, [1, 0.86, 0.92], 32),
    blob([0.36, 0.8, -0.46], 0.22, [1.1, 0.8, 0.9], 32),
  ])!;

  const magenta = mergeGeometries([
    tube(AORTA, 0.1, 80, 16),
    tube(PULMONARY, 0.075, 60, 14),
    ...BRANCHES.map((b) => tube(b, 0.045, 24, 10)),
  ])!;

  // Coronary arteries: the LAD in the groove, the circumflex and right coronary round the base, plus diagonals.
  const lift = 0.985;
  const arteries = mergeGeometries([
    surfaceVessel([[GROOVE_U + 0.05, 0.5], [GROOVE_U - 0.02, 1.2], [GROOVE_U + 0.06, 1.9], [GROOVE_U - 0.04, 2.55], [GROOVE_U + 0.1, 2.9]], 0.028, lift),
    surfaceVessel([[GROOVE_U, 0.62], [GROOVE_U - 0.6, 0.7], [GROOVE_U - 1.2, 0.8], [GROOVE_U - 1.9, 0.9]], 0.024, lift),
    surfaceVessel([[GROOVE_U + 0.1, 0.6], [GROOVE_U + 0.7, 0.72], [GROOVE_U + 1.4, 0.82], [GROOVE_U + 2.0, 1.0]], 0.024, lift),
    surfaceVessel([[GROOVE_U - 0.05, 1.1], [GROOVE_U - 0.35, 1.6], [GROOVE_U - 0.55, 2.2]], 0.016, lift),
    surfaceVessel([[GROOVE_U, 1.6], [GROOVE_U - 0.3, 2.1], [GROOVE_U - 0.4, 2.6]], 0.014, lift),
  ])!;
  const veins = mergeGeometries([
    surfaceVessel([[GROOVE_U + 0.35, 0.8], [GROOVE_U + 0.42, 1.4], [GROOVE_U + 0.3, 2.0], [GROOVE_U + 0.4, 2.5]], 0.02, lift),
    surfaceVessel([[GROOVE_U - 0.9, 0.9], [GROOVE_U - 1.0, 1.5], [GROOVE_U - 0.85, 2.1]], 0.018, lift),
    surfaceVessel([[GROOVE_U + 0.9, 0.95], [GROOVE_U + 1.05, 1.5], [GROOVE_U + 0.9, 2.0]], 0.016, lift),
  ])!;

  // Centre everything on the shell's bounding box.
  shell.computeBoundingBox();
  const box = shell.boundingBox!;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  for (const g of [shell, cobalt, magenta, arteries, veins]) g.translate(-center.x, -center.y, -center.z);

  const anchors = {
    upper: new THREE.Vector3(0.36, 2.06, -0.1).sub(center), // top of the aortic arch
    lower: ventriclePoint(GROOVE_U - 1.1, 1.75).multiplyScalar(1.0).sub(center), // left ventricle wall
  };

  return { shell, cobalt, magenta, arteries, veins, anchors, size };
}
