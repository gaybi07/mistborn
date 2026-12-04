// ?demo=monigote: el monigote (character/stickman.js) haciendo un recorrido fijo para ver y medir cómo se mueve: quieto,
// camina, corre, salta corriendo, corre, camina, se para y salta parado; después se agacha y anda agachado, se para,
// corre, rueda, salta y hace un dash en el aire. Avanza de verdad por el piso (hacia +z) con la
// aceleración y el salto del jugador de Godot (player.gd), y la cámara lo sigue de costado.
// tools/anim-check.mjs lee cada cuadro con probe().
import * as THREE from 'three';
import { createStickman } from '../character/stickman.js';

const ACCEL = 45, GRAVITY = 9.8, JUMP = 5;   // player.gd: ground_accel, gravedad de Godot, jump_velocity
/** [desde (s), velocidad buscada (m/s), salta, otra acción] */
const SCRIPT = [[0, 0], [2, 1.6], [5, 5], [8, 5, true], [11, 1.6], [14, 0], [16, 0, true], [18.5, 0, false, 'agacharse'],
  [19.5, 1.2], [22.5, 0], [23.5, 0, false, 'pararse'], [24.5, 5], [26.5, 5, false, 'rodar'], [28.5, 5, true],
  [28.8, 5, false, 'dash'], [30.5, 0], [32, 0]];
const LENGTH = 32;   // (s) lo que dura el recorrido
const ROLL_SPEED = 7.5, ROLL_TIME = 0.75, DASH_SPEED = 8, DASH_TIME = 0.22;   // los de controller.js
/** Las articulaciones que mide anim-check, con los nombres de los huesos de siempre. */
const PROBE = { Head: 'head', LeftHand: 'handL', RightHand: 'handR', LeftFoot: 'ankleL', RightFoot: 'ankleR', Hips: 'pelvis',
  LeftToe: 'toeL', RightToe: 'toeR' };

export function createMonigote(scene) {
  const man = createStickman({ height: 1.7 });
  scene.add(man.object);
  const body = new THREE.Vector3(), velocity = new THREE.Vector3();
  let t = 0, speed = 0, onFloor = true, step = 0, crouch = false, rollT = 0, dashT = 0;

  return {
    man,
    length: LENGTH,
    update(dt) {
      t += dt;
      while (step + 1 < SCRIPT.length && t >= SCRIPT[step + 1][0]) {
        step++;
        if (SCRIPT[step][2] && onFloor) { velocity.y = JUMP; onFloor = false; }
        const act = SCRIPT[step][3];
        if (act === 'agacharse' || act === 'pararse') crouch = act === 'agacharse';
        if (act === 'rodar') rollT = ROLL_TIME;
        if (act === 'dash') dashT = DASH_TIME;
      }
      if (rollT > 0) { rollT -= dt; speed = ROLL_SPEED; }
      else speed += THREE.MathUtils.clamp(SCRIPT[step][1] - speed, -ACCEL * dt, ACCEL * dt);
      if (dashT > 0) {
        const k = dashT / DASH_TIME;
        dashT -= dt;
        speed += DASH_SPEED * 2 * k * dt / DASH_TIME;
        velocity.y = THREE.MathUtils.lerp(velocity.y, Math.max(velocity.y, 1), Math.min(10 * dt, 1)) + GRAVITY * 0.65 * dt;
      }
      velocity.z = speed;
      body.z += speed * dt;
      if (!onFloor) {
        velocity.y -= GRAVITY * dt;
        body.y += velocity.y * dt;
        if (body.y <= 0) { body.y = 0; onFloor = true; }
      }
      man.update(dt, { position: body, velocity, onFloor, crouch, roll: rollT > 0 ? 1 - rollT / ROLL_TIME : null,
        dash: dashT > 0 ? dashT / DASH_TIME : 0 });
      if (onFloor) velocity.y = 0;
    },
    draw() {},
    /** La cámara de esta demo: de costado, siguiéndolo (también al saltar) a la altura del pecho. */
    view(camera) { camera.position.set(4, 1.2 + body.y, body.z + 0.4); camera.lookAt(0, 0.9 + body.y, body.z); },
    /** Para medir (tools/anim-check.mjs): tiempo, estado, velocidad y dónde está cada articulación en el mundo. */
    probe() {
      return { t, state: man.state, speed, onFloor, low: crouch || rollT > 0, ankle: man.ankle, toe: man.toe, body: body.toArray(),
        bones: Object.fromEntries(Object.entries(PROBE).map(([k, j]) => [k, man.joints[j].toArray()])) };
    },
  };
}
