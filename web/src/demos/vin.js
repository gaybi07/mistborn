// ?demo=vin: Vin (W11: tools/assets.mjs) con su rig (W12: character/rig.js) haciendo un recorrido fijo para ver y medir
// las mezclas: quieta, camina, corre, salta corriendo, corre, camina, se para y salta parada. Avanza de verdad por el
// piso (hacia +z) con la aceleración y el salto del jugador de Godot (player.gd), y la cámara la sigue de costado.
// tools/anim-check.mjs lee cada cuadro con probe().
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createRig } from '../character/rig.js';

const ACCEL = 45, GRAVITY = 9.8, JUMP = 5;   // player.gd: ground_accel, gravedad de Godot, jump_velocity
/** [desde (s), velocidad buscada (m/s), salta] */
const SCRIPT = [[0, 0], [2, 1.6], [5, 5], [8, 5, true], [11, 1.6], [14, 0], [16, 0, true], [18.5, 0]];
const LENGTH = 18.5;   // (s) lo que dura el recorrido

export async function createVin(scene) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const base = import.meta.env.BASE_URL;
  const [model, clips] = await Promise.all([loader.loadAsync(`${base}assets/vin.glb`), loader.loadAsync(`${base}assets/clips/vin.glb`)]);
  const rig = createRig(model, clips, { height: 1.55 });
  scene.add(rig.object);

  const body = rig.object.position;
  let t = 0, speed = 0, vy = 0, onFloor = true, step = 0;
  const bones = [];
  rig.object.traverse((o) => { if (o.isBone) bones.push(o); });

  return {
    update(dt) {
      t += dt;
      while (step + 1 < SCRIPT.length && t >= SCRIPT[step + 1][0]) {
        step++;
        if (SCRIPT[step][2] && onFloor) { vy = JUMP; onFloor = false; rig.jump(); }
      }
      speed += THREE.MathUtils.clamp(SCRIPT[step][1] - speed, -ACCEL * dt, ACCEL * dt);
      body.z += speed * dt;
      if (!onFloor) {
        vy -= GRAVITY * dt;
        body.y += vy * dt;
        if (body.y <= 0) { body.y = 0; rig.land(THREE.MathUtils.clamp(-vy / 15, 0.3, 1)); vy = 0; onFloor = true; }
      }
      rig.update(dt, { speed, onFloor });
    },
    draw() {},
    length: LENGTH,
    /** La cámara de esta demo: de costado, siguiéndola (también al saltar) a la altura del pecho. */
    view(camera) { camera.position.set(4, 1.2 + body.y, body.z + 0.4); camera.lookAt(0, 0.9 + body.y, body.z); },
    /** Para medir (tools/anim-check.mjs): tiempo, estado, velocidad y dónde está cada hueso en el mundo. */
    probe() {
      rig.object.updateMatrixWorld(true);
      const p = new THREE.Vector3();
      return { t, state: rig.state, speed, onFloor, ankle: rig.ankle, body: body.toArray(), bones: Object.fromEntries(bones.map((b) => [b.name, b.getWorldPosition(p).toArray()])) };
    },
  };
}
