// Un patio de prueba para el controlador (W13), hasta que haya ciudad: una pared, columnas, una escalera, una rampa,
// cajas para saltar, un muro alto con un hueco, una viga baja y una
// plataforma para colgarse. Todo apoyado en el terreno y hundido un poco para cubrir la pendiente.
// Devuelve las mallas, para que el jugador no las atraviese.
import * as THREE from 'three';
import { createPaint, MAT } from '../paint.js';

const SINK = 0.6;   // (m bajo el suelo, así no quedan huecos donde el terreno baja)

export function createYard(scene, heightAt, [cx, cz]) {
  const meshes = [];
  const material = createPaint({ vertexColors: true });

  /** Una caja de w×h×d con la base a `y` m sobre el suelo en (x, z) del patio, girada `ry` y `rx`. */
  function box(w, h, d, mat, x, z, { y = 0, ry = 0, rx = 0, color = 0xffffff, sink = SINK } = {}) {
    const g = new THREE.BoxGeometry(w, h + sink, d);
    const n = g.attributes.position.count;
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(new Float32Array(n).fill(mat), 1));
    const c = new THREE.Color(color);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    const m = new THREE.Mesh(g, material);
    const gx = cx + x, gz = cz + z;
    m.position.set(gx, heightAt(gx, gz) + y + (h - sink) / 2, gz);
    m.rotation.set(rx, ry, 0, 'YXZ');
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    meshes.push(m);
    return m;
  }

  box(6, 2.5, 0.4, MAT.STONE, -5, 0);                                  // una pared
  for (let i = 0; i < 3; i++) box(0.8, 3, 0.8, MAT.STONE, -1 + i * 2, -3);   // columnas
  for (let i = 0; i < 5; i++) box(3, 0.2 * (i + 1), 0.5, MAT.COBBLE, 5, 1 - i * 0.5);   // escalera de 20 cm
  box(3, 1, 3, MAT.WOOD, 5, -2.75);                                     // el descanso arriba de la escalera
  const ramp = box(2.5, 0.2, 6, MAT.WOOD, 9, -1, { rx: 0.35 });       // rampa de 20°
  ramp.position.y += 1;
  box(1, 0.4, 1, MAT.WOOD, -2, 3, { color: 0xc8b49a });                // cajas: 40 cm (se salta)...
  box(1, 1, 1, MAT.WOOD, -4, 3.5, { color: 0xc8b49a });                // ...y 1 m (corriendo)
  box(1, 1, 1, MAT.WOOD, -4, 4.5, { ry: 0.4, color: 0xb8a48a });
  box(4, 3, 0.5, MAT.STONE, -6, -6, { ry: 0.3 });                     // muro alto, con un hueco de 1,2 m...
  box(4, 3, 0.5, MAT.STONE, -0.8, -7.6, { ry: 0.3 });                 // ...entre las dos mitades
  box(3.4, 0.4, 0.4, MAT.WOOD, -9, 2, { y: 1.25, sink: 0 });       // una viga a 1,25 m: se pasa agachado o rodando
  box(0.3, 1.25, 0.4, MAT.WOOD, -10.85, 2);
  box(0.3, 1.25, 0.4, MAT.WOOD, -7.15, 2);
  box(3, 2.2, 3, MAT.STONE, -9, -5);                                   // una plataforma de 2,2 m: para colgarse y trepar
  return meshes;
}
