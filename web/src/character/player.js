// El jugador: el monigote (stickman.js) llevado por la cápsula (controller.js), con la cámara en tercera persona de
// player.gd: sobre el hombro derecho, a 3,8 m, que se acerca si algo se interpone y vuelve despacio.
// Clic en la pantalla para mirar con el mouse (Esc suelta). WASD o flechas: andar (arranca caminando y a los 0,6 s
// corre); Shift: solo caminar; Espacio: saltar; C o Alt: agacharse (alterna; corriendo, se desliza); Q: rodar (en el
// aire, dash). Contra una pared alta en el aire se cuelga del borde: W o Espacio trepa, S o Q suelta. En el río nada.
//   const player = createPlayer({ scene, camera, canvas, heightAt, meshes, start, yaw });  cada cuadro: player.update(dt)
//   player.drive = { x, y, jump, walk, crouch, roll }   maneja sin teclado (los chequeos); null vuelve al teclado
import * as THREE from 'three';
import { createStickman } from './stickman.js';
import { createController, HEIGHT } from './controller.js';
import { groundHeight, WATER_LEVEL } from '../world/ground.js';

const LOOK = 0.0025;   // mouse_sensitivity
const PITCH = [THREE.MathUtils.degToRad(-89), THREE.MathUtils.degToRad(60)];
const EYE = 1.6, SHOULDER = 0.55, ARM = 3.8, MARGIN = 0.3, RETURN = 2.5;   // yaw_pivot, CAMERA_SHOULDER, spring_arm, CAMERA_RETURN
const FOV = 75;
/** Las articulaciones que miden los chequeos, con los nombres de los huesos de siempre (como demos/monigote.js). */
const PROBE = { Head: 'head', LeftHand: 'handL', RightHand: 'handR', LeftFoot: 'ankleL', RightFoot: 'ankleR', Hips: 'pelvis' };

export function createPlayer({ scene, camera, canvas, heightAt, meshes = [], start, yaw = 0 }) {
  // (el agua del río: su nivel es el del suelo sin cauce más WATER_LEVEL, como en water.js)
  const waterAt = (x, z) => groundHeight(x, z, false) + WATER_LEVEL;
  const ctl = createController({ heightAt, waterAt, meshes, start });
  const man = createStickman({ height: HEIGHT, groundAt: ctl.groundAt });
  scene.add(man.object);
  camera.fov = FOV;
  camera.updateProjectionMatrix();

  const look = new THREE.Euler(-0.25, yaw, 0, 'YXZ');
  const keys = new Set(), keyInput = { x: 0, y: 0, jump: false, walk: false, crouch: false, roll: false };
  canvas.addEventListener('click', () => canvas.requestPointerLock?.());
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvas) return;
    look.y -= e.movementX * LOOK;
    look.x = THREE.MathUtils.clamp(look.x - e.movementY * LOOK, PITCH[0], PITCH[1]);
  });
  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code.startsWith('Alt')) e.preventDefault();   // (si no, Alt lleva al menú del navegador)
    if (e.repeat) return;
    if (e.code === 'Space') keyInput.jump = true;
    if (e.code === 'KeyC' || e.code.startsWith('Alt')) keyInput.crouch = true;
    if (e.code === 'KeyQ') keyInput.roll = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  const held = (...codes) => codes.some((c) => keys.has(c));

  const pivot = new THREE.Vector3(), back = new THREE.Vector3(), q = new THREE.Quaternion(), probe = new THREE.Vector3();
  let arm = ARM, time = 0;
  // dónde se dibuja: la cápsula sube un escalón de golpe; el cuerpo lo sigue con un resorte (en el aire, enseguida)
  const shown = ctl.position.clone();

  /** Cuánto se puede alejar la cámara del pivote hacia `dir` sin meterse en una malla ni bajo el suelo. */
  function room(dir) {
    let free = ARM;
    const hit = ctl.cast(pivot, dir, ARM + MARGIN);
    if (hit) free = Math.max(0, hit.distance - MARGIN);
    for (let d = 0.25; d <= free; d += 0.25) {
      probe.copy(pivot).addScaledVector(dir, d);
      if (probe.y < heightAt(probe.x, probe.z) + MARGIN) { free = Math.max(0, d - 0.25); break; }
    }
    return free;
  }

  const player = {
    ctl, man, drive: null,
    get position() { return ctl.position; },
    update(dt) {
      let input = player.drive;
      if (!input) {
        input = keyInput;
        input.x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
        input.y = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown');
        input.walk = held('ShiftLeft', 'ShiftRight');
      }
      time += dt;
      ctl.update(dt, input, look.y);
      const pose = ctl.hanging || (ctl.climb != null && ctl.climb < 0.5) ? 'hang' : ctl.swimming ? 'swim' : ctl.sliding ? 'slide' : null;
      shown.x = ctl.position.x; shown.z = ctl.position.z;
      shown.y += (ctl.position.y - shown.y) * (1 - Math.exp(-(ctl.onFloor ? 18 : 60) * dt));
      if (Math.abs(ctl.position.y - shown.y) > 0.5) shown.y = ctl.position.y;   // (lo movieron de lugar)
      man.update(dt, { position: shown, velocity: ctl.velocity, onFloor: ctl.onFloor || ctl.climb != null,
        crouch: ctl.crouched, roll: ctl.sliding ? null : ctl.roll, dash: ctl.dash, pose, face: ctl.wall });
      player.view(camera, dt);
    },
    /** Para medir (tools/move-check.mjs): tiempo, estado y dónde está cada articulación. */
    probe() {
      return { t: time, state: man.state, body: shown.toArray(),
        bones: Object.fromEntries(Object.entries(PROBE).map(([k, j]) => [k, man.joints[j].toArray()])) };
    },
    /** La cámara: el pivote a la altura de los ojos, corrido al hombro derecho, y la cámara atrás según la mirada. */
    view(cam, dt = 0) {
      q.setFromEuler(look);
      pivot.copy(ctl.position).y += EYE;
      pivot.add(back.set(SHOULDER, 0, 0).applyQuaternion(q));
      back.set(0, 0, 1).applyQuaternion(q);
      const free = room(back);
      arm = free < arm ? free : Math.min(free, arm + RETURN * dt);
      cam.position.copy(pivot).addScaledVector(back, arm);
      cam.quaternion.copy(q);
    },
  };
  return player;
}
