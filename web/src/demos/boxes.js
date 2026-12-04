// ?demo=cajas: 500 cajas caen sobre el piso y el pilar. Prueba la física (W4): la GPU las mueve, WebGL las dibuja en
// una sola llamada instanciada leyendo sus poses.
import * as THREE from 'three';

const COUNT = 500;

export function createBoxes(world, scene) {
  // el piso y el pilar de la escena, fijos
  world.addBox({ size: [400, 1, 400], position: [0, -0.5, 0], fixed: true });
  world.addBox({ size: [2, 8, 2], position: [0, 4, 0], fixed: true });

  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), COUNT);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);

  // (siempre las mismas: un generador con semilla, para que las capturas salgan iguales)
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bodies = [], sizes = [], color = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const s = [0.5 + rand() * 0.6, 0.4 + rand() * 0.5, 0.5 + rand() * 0.6];
    const at = [(rand() - 0.5) * 8, 10 + i * 0.12, (rand() - 0.5) * 8];
    bodies.push(world.addBox({ size: s, position: at, rotation: new THREE.Quaternion().random().toArray() }));
    sizes.push(new THREE.Vector3(...s));
    mesh.setColorAt(i, color.setHSL(0.07 + rand() * 0.05, 0.35, 0.35 + rand() * 0.25));
  }

  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion();
  return {
    bodies,
    /** Después de `world.update`: copia las poses de la última lectura a las instancias. */
    draw() {
      // shortcut: body.position/rotation arman un arreglo nuevo cada vez; con miles de piezas sueltas, leer el
      // snapshot entero de una (como el poseInto de Small Magic).
      for (let i = 0; i < COUNT; i++) {
        mesh.setMatrixAt(i, m.compose(p.fromArray(bodies[i].position), q.fromArray(bodies[i].rotation), sizes[i]));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
