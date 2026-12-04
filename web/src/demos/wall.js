// ?demo=muro: un pórtico de piedra y madera, pieza por pieza, soldado y armado por la carga que soporta (W5): dos
// pilares de piedra, un dintel de madera sobre ellos y tres hiladas de piedra trabada sobre el dintel. Medio segundo
// después de armarse, una bala de cañón le pega al pilar derecho: sin ese apoyo el dintel pasa a cargar en voladizo,
// sus soldaduras con el pilar izquierdo ceden y se viene abajo con lo que tenía encima; el pilar izquierdo queda en
// pie. B tira otra desde la cámara. ?fuerza=n escala la resistencia de todas las soldaduras (para afinar).
import * as THREE from 'three';
import { Builder } from '../physics/structure/builder.ts';
import { Structure } from '../physics/structure/structure.ts';
import { createBodyDraw } from '../physics/draw.js';
import { flags } from '../flags.js';

// Con z arriba (builder.ts), centrado en y = AT (en la escena, z = -AT). Los pilares en x = ±PIER_X.
const AT = 8, PIER_X = 1.8, PIER = 0.6, PIER_COURSES = 6, H = 0.4;
const SPAN = 2.4, BEAM_H = 0.4, WALL_COURSES = 3, L = 0.8, THICK = 0.5;
/** La resistencia de las soldaduras (Structure Tuning.strength). */
const STRENGTH = 1;
const BALL = { radius: 0.5, density: 7.8, speed: 35 };

export function createWall(world, scene, camera) {
  const b = new Builder(11);
  // el piso (fijo y de más de 20 m: autoWeld le suelda lo que se apoya), arriba en z = 0 como el piso de la escena
  b.span('ground', [-20, -20, -1], [20, 20, 0], { fixed: true, role: 'ground' });
  for (const side of [-1, 1]) {
    for (let c = 0; c < PIER_COURSES; c++) {
      b.span('stone', [side * PIER_X - PIER / 2, AT - PIER / 2, c * H], [side * PIER_X + PIER / 2, AT + PIER / 2, (c + 1) * H], { role: side < 0 ? 'pier left' : 'pier right' });
    }
  }
  // el dintel: una viga de madera en 4 tramos soldados punta con punta (se dobla y se quiebra a lo largo)
  const top = PIER_COURSES * H;
  b.member('timber', [-SPAN + 0.3, AT, top + BEAM_H / 2], [SPAN - 0.3, AT, top + BEAM_H / 2], THICK, BEAM_H, 4, { role: 'lintel' });
  // lo que carga: piedra trabada (cada hilada corrida media piedra)
  for (let c = 0; c < WALL_COURSES; c++) {
    const x0 = -SPAN + 0.3, x1 = SPAN - 0.3, z = top + BEAM_H + c * H;
    const marks = [x0];
    for (let x = x0 + (c % 2 ? L / 2 : L); x < x1 - 0.2; x += L) marks.push(x);
    marks.push(x1);
    for (let k = 0; k + 1 < marks.length; k++) b.span('stone', [marks[k], AT - THICK / 2, z], [marks[k + 1], AT + THICK / 2, z + H], { role: 'load' });
  }
  b.autoWeld();

  const s = Structure.build(world, b, { strength: Number(flags.get('fuerza')) || STRENGTH, density: 1, friction: 1 });
  world.onBreak((j) => s.markBroken(j));

  const stones = createBodyDraw(scene, new THREE.BoxGeometry(1, 1, 1), b.pieces.length);
  const color = new THREE.Color();
  b.pieces.forEach((p, i) => {
    if (p.fixed) return;
    stones.add(s.bodies[i], p.size, p.mat === 'timber' ? color.setHSL(0.07, 0.4, 0.22 + p.seed * 0.06) : color.setHSL(0.08, 0.12, 0.42 + p.seed * 0.14));
  });
  const balls = createBodyDraw(scene, new THREE.SphereGeometry(1, 16, 12), 64, new THREE.MeshLambertMaterial({ color: 0x2b2826 }));

  const fire = (from, to) => {
    const dir = new THREE.Vector3().subVectors(to, from).normalize().multiplyScalar(BALL.speed);
    const ball = world.addSphere({ radius: BALL.radius, density: BALL.density, position: from.toArray(), velocity: dir.toArray() });
    if (ball) balls.add(ball, [BALL.radius, BALL.radius, BALL.radius]);
  };
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyB' || !s.armed) return;
    fire(camera.position.clone(), camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3())));
  });

  let armedFor = 0;
  return {
    structure: s,
    update(dt) {
      if (!s.settle(6)) return;                 // asentándose: settle avanza el mundo, irrompible
      if (armedFor < 0.5 && (armedFor += dt) >= 0.5) {
        // al pilar derecho, a un metro del piso (en la escena: x, y arriba, z = -AT)
        fire(new THREE.Vector3(6, 1, 4), new THREE.Vector3(PIER_X, 1, -AT));
      }
      world.update(dt);
    },
    draw() { stones.draw(); balls.draw(); },
  };
}
