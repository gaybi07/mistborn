// Dibuja cuerpos de la física: todos los de una forma en una sola llamada instanciada, con el tamaño y el color de
// cada uno, desde las poses de la última lectura.
//   const boxes = createBodyDraw(scene, new THREE.BoxGeometry(1, 1, 1), 2000);
//   boxes.add(body, [w, h, d], color);   ...   boxes.draw();  (cada cuadro, después de world.update)
import * as THREE from 'three';

export function createBodyDraw(scene, geometry, max, material = new THREE.MeshLambertMaterial()) {
  const mesh = new THREE.InstancedMesh(geometry, material, max);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false; // (las piezas vuelan: la caja de la malla entera no sirve)
  mesh.count = 0;
  scene.add(mesh);

  const bodies = [], sizes = [];
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), c = new THREE.Color();
  return {
    mesh,
    bodies,
    /** Un cuerpo más; `size` escala la geometría (para una caja de 1×1×1, sus medidas). */
    add(body, size, color) {
      const i = bodies.length;
      if (i >= max) throw new Error(`createBodyDraw: más de ${max} cuerpos`);
      bodies.push(body);
      sizes.push(new THREE.Vector3(...size));
      mesh.setColorAt(i, c.set(color));
      mesh.count = bodies.length;
      mesh.instanceColor.needsUpdate = true;
      return i;
    },
    draw() {
      // shortcut: body.position/rotation arman un arreglo nuevo cada vez; con miles de piezas sueltas, leer el
      // snapshot entero de una (como el poseInto de Small Magic).
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (!b.alive) { mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
        mesh.setMatrixAt(i, m.compose(p.fromArray(b.position), q.fromArray(b.rotation), sizes[i]));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
