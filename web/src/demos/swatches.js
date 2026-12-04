// ?demo=materiales: una muestra de cada material pintado (W7), en fila: tierra, empedrado, piedra, madera, teja y roca.
// Todas en una sola malla y una sola llamada de dibujo, como va a ir la ciudad.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createPaint, MAT } from '../paint.js';

export function createSwatches(scene) {
  const parts = [];
  const add = (geometry, mat, [x, y, z], rot = [0, 0, 0]) => {
    const g = geometry.toNonIndexed();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(mat), 1));
    parts.push(g);
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  add(box(3.2, 0.2, 3.2), MAT.DIRT, [-10, 0.1, 0]);
  add(box(3.2, 0.2, 3.2), MAT.COBBLE, [-6, 0.1, 0]);
  add(box(3.2, 2.4, 0.6), MAT.STONE, [-2, 1.2, 0]);
  add(box(2.4, 1.2, 1.4), MAT.WOOD, [2, 0.6, 0]);
  add(box(1.6, 0.06, 2.4), MAT.WOOD, [2, 1.25, 0], [0, 0, 0]);
  add(box(3.2, 0.15, 2.2), MAT.TILE, [6, 1.4, -0.75], [-0.6, 0, 0]);   // un techo a dos aguas
  add(box(3.2, 0.15, 2.2), MAT.TILE, [6, 1.4, 0.75], [0.6, 0, 0]);
  add(new THREE.IcosahedronGeometry(1.5, 1), MAT.ROCK, [10, 0.9, 0]);

  const mesh = new THREE.Mesh(mergeGeometries(parts), createPaint());
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  return { update() {}, draw() {} };
}
