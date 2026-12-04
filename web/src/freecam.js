// Cámara libre, para recorrer el mundo mientras no hay jugador: clic en la pantalla para mirar con el mouse (Esc
// suelta), WASD o flechas para moverse hacia donde se mira, Espacio o E sube, Q o Ctrl baja, Shift va cuatro veces más
// rápido. No se mete bajo el suelo. Cada cuadro: update(dt).
import * as THREE from 'three';

const SPEED = 15, FAST = 4, LOOK = 0.0025, ABOVE = 1.5;

export function createFreeCam(camera, canvas, groundAt = () => -Infinity) {
  const euler = new THREE.Euler(0, 0, 0, 'YXZ').setFromQuaternion(camera.quaternion);
  const keys = new Set(), move = new THREE.Vector3();
  canvas.addEventListener('click', () => canvas.requestPointerLock?.());
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvas) return;
    euler.y -= e.movementX * LOOK;
    euler.x = Math.min(Math.max(euler.x - e.movementY * LOOK, -1.5), 1.5);
    camera.quaternion.setFromEuler(euler);
  });
  addEventListener('keydown', (e) => keys.add(e.code));
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const held = (...codes) => codes.some((c) => keys.has(c));
  return {
    update(dt) {
      move.set(
        held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
        held('Space', 'KeyE') - held('KeyQ', 'ControlLeft'),
        held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp'),
      );
      if (move.lengthSq()) {
        const up = move.y;
        move.y = 0;
        move.applyQuaternion(camera.quaternion);
        move.y += up;
        camera.position.addScaledVector(move.normalize(), SPEED * (held('ShiftLeft', 'ShiftRight') ? FAST : 1) * dt);
      }
      camera.position.y = Math.max(camera.position.y, groundAt(camera.position.x, camera.position.z) + ABOVE);
    },
  };
}
