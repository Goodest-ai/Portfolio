import * as THREE from 'three';

/* Turned and cut shapes for the desk props. Profiles are [radius, height] pairs, bottom to top. */
const v2 = (points: number[][]) => points.map(([x, y]) => new THREE.Vector2(x, y));

/** A lathe from a profile, with a smooth outline: each corner is rounded by a small arc. */
export function turned(points: number[][], segments = 72) {
  const curve = new THREE.SplineCurve(v2(points));
  return new THREE.LatheGeometry(curve.getPoints(points.length * 10), segments);
}

/* A fountain pen, tip at y = -.64 and cap end at .56, as the old cylinder pen was. */
export const penBody = () => turned([
  [0, -.64], [.004, -.632], [.011, -.6], [.017, -.56], [.021, -.52], [.022, -.48], [.0235, -.4],
  [.027, -.39], [.029, -.3], [.03, .1], [.0295, .2], [.0285, .26],
], 40);
export const penCap = () => turned([
  [.0315, .25], [.0325, .27], [.032, .45], [.03, .52], [.024, .552], [.012, .562], [0, .564],
], 40);
export const penBand = () => new THREE.TorusGeometry(.0322, .0028, 8, 40);
export const penNib = () => turned([[0, -.645], [.0045, -.63], [.009, -.6], [.0125, -.56], [.0145, -.54]], 24);

/* A cup with real walls: out and up the side, over a rounded lip, and back down inside. */
export const cupBody = () => turned([
  [0, 0], [.2, 0], [.235, .012], [.245, .04], [.27, .16], [.305, .36], [.318, .42], [.322, .435],
  [.316, .445], [.302, .43], [.29, .37], [.256, .17], [.226, .05], [0, .04],
], 72);
export const saucer = () => turned([
  [0, 0], [.2, 0], [.22, .008], [.3, .016], [.42, .03], [.47, .045], [.478, .056], [.47, .06],
  [.42, .05], [.3, .036], [.22, .03], [0, .03],
], 72);
/* Two-thirds of a ring, so the handle meets the wall instead of passing through it. */
export const cupHandle = () => new THREE.TorusGeometry(.12, .028, 14, 36, Math.PI * 1.25);

/* The lamp's weighted foot: a stepped, polished disc. */
export const lampFoot = () => turned([
  [0, 0], [.47, 0], [.485, .012], [.485, .03], [.46, .05], [.4, .07], [.3, .09], [.16, .1], [.1, .13], [.08, .18], [0, .18],
], 96);

/** A rounded rectangle, centred. */
function rounded(w: number, h: number, r: number) {
  const shape = new THREE.Shape(), x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * A playing card lying flat, with rounded corners. Material 0 is the edge, 1 the face up
 * (the back of the card) and 2 the face down (its front). UVs match a BoxGeometry's top and
 * bottom, so the existing card textures land the same way round.
 */
export function cardGeometry(w = .74, d = 1.04, thick = .007, r = .05) {
  const geometry = new THREE.ExtrudeGeometry(rounded(w, d, r), { depth: thick, bevelEnabled: false, curveSegments: 10 });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -thick / 2, 0);
  const lids = geometry.groups[0].count, half = lids / 2, total = geometry.attributes.position.count;
  const position = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < lids; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const down = i < half;
    uv.setXY(i, (x + w / 2) / w, down ? (z + d / 2) / d : (d / 2 - z) / d);
  }
  uv.needsUpdate = true;
  geometry.clearGroups();
  geometry.addGroup(0, half, 2);
  geometry.addGroup(half, half, 1);
  geometry.addGroup(lids, total - lids, 0);
  return geometry;
}
