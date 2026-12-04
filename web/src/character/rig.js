// Lo que anima a un héroe de Meshy, como ModelRig en Godot (scripts/character/model_rig.gd), con su tabla de clips
// generada de hero_clips.gd (tools/clip-table.mjs). Por ahora: quieto, caminar, correr, esprintar, saltar, el aire y
// aterrizar, con las mismas mezclas:
//   - entre los de andar (LOCOMOTION), LOCO_BLEND, y el clip nuevo arranca en el mismo punto del paso;
//   - entrar a un golpe de una vez rápido (saltar FADE_ATTACK, aterrizar LAND_FADE); salir despacio (FADE_EXIT), salvo
//     del aire, que es 0,25 como en Godot.
// Los pies: como la parte plana de ModelRig._update_foot_ik, el cuerpo baja lo que flota el pie más bajo (andando,
// lo más bajo que pisa en la zancada). Sin rayos contra el suelo ni IK de piernas todavía.
// Cada estado tiene su propia acción aunque comparta clip (saltar, aire y aterrizar son los tres Regular_Jump): así la
// mezcla entre ellos existe y no salta de cuadro (lo que en Godot obligaba a mezclar la pose a mano).
//   const rig = createRig(modelo, clips, { height });  ...  rig.update(dt, { speed, onFloor })  rig.jump()  rig.land(fuerza)
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import T from './hero-clips.json';

const AIR_AFTER = 0.15;   // en el aire más de esto (s): la pose del aire (ModelRig._choose_state)
const JUMP_TIME = 0.35;   // lo que dura el salto común (play_jump)

/**
 * @param model  el gltf del personaje (tools/assets.mjs: sin clips)
 * @param clips  el gltf de sus clips
 * @param height alto del personaje en metros (Art: Vin 1,55); también agranda la zancada (stride_scale = alto / 1,8)
 */
export function createRig(model, clips, { height }) {
  const body = clone(model.scene);   // dentro de `object`: lo que baja para apoyar los pies
  const box = new THREE.Box3().setFromObject(model.scene);
  body.scale.setScalar(height / (box.max.y - box.min.y));
  const object = new THREE.Group().add(body);
  body.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  const strideScale = height / 1.8;
  // el tobillo sobre la suela, en la pose de reposo (ModelRig._ankle): para saber si el pie apoya
  object.updateMatrixWorld(true);
  const feet = ['LeftFoot', 'RightFoot'].map((n) => body.getObjectByName(n));
  const ankle = feet[0].getWorldPosition(new THREE.Vector3()).y - new THREE.Box3().setFromObject(object).min.y;
  const mixer = new THREE.AnimationMixer(body);

  /** Una acción por estado (con su propio clon del clip, ver arriba). */
  const actions = {};
  const action = (state) => {
    if (actions[state]) return actions[state];
    const source = THREE.AnimationClip.findByName(clips.animations, T.states[state]);
    if (!source) throw new Error(`falta el clip ${T.states[state]} (${state})`);
    const a = mixer.clipAction(Object.assign(source.clone(), { name: state }));
    a.setLoop(T.looping.includes(state) ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = true;
    return (actions[state] = a);
  };

  let state = '', current = null, oneshotSpeed = 1, jumpLeft = 0, landLeft = 0, airTime = 0, phaseOf = 0;
  let floatBy = 0, moveLow = 0, drop = 0;
  const at = new THREE.Vector3();

  // La mezcla, a mano: fadeIn/fadeOut de three arrancan siempre de peso 1, y dos mezclas seguidas (aire, aterrizar,
  // correr) dejaban pesos que no suman 1: lo que falta lo pone la pose de reposo y el cuerpo saltaba hacia ella.
  // Acá los que salen bajan desde el peso que tenían y el que entra sube: siempre suman 1.
  let leaving = new Map(), fadeT = 0, fadeLen = 0;

  /** Pasa a `next` mezclando `blend` s. `from`: fracción del clip donde arranca. */
  function play(next, blend, from = 0) {
    const a = action(next);
    const out = new Map();
    for (const [b, w0] of leaving) if (b !== a) out.set(b, w0 * fadeWeight(1 - fadeT / (fadeLen || 1)));
    if (current && current !== a) out.set(current, current.getEffectiveWeight());
    leaving = out; fadeT = 0; fadeLen = blend;
    a.reset();
    a.time = from * a.getClip().duration;
    a.setEffectiveTimeScale(1).setEffectiveWeight(leaving.size ? 0 : 1);
    a.play();
    current = a;
    state = next;
  }
  // en S y no recta: al terminar la mezcla el movimiento se apaga de a poco (recta, entrar a una pose fija como la del
  // aire paraba la mano de 3,5 m/s a 0 en un cuadro)
  const fadeWeight = (k) => THREE.MathUtils.smoothstep(k, 0, 1);

  /** Avanza la mezcla: los que salen bajan juntos, el nuevo sube lo que ellos dejan. */
  function fade(dt) {
    if (!leaving.size) return;
    fadeT += dt;
    const k = fadeWeight(1 - fadeT / (fadeLen || 1e-6));
    let rest = 0;
    for (const [b, w0] of leaving) { b.setEffectiveWeight(w0 * k); rest += w0 * k; }
    current.setEffectiveWeight(1 - rest);
    if (k > 0) return;
    for (const b of leaving.keys()) b.stop();
    leaving.clear();
  }

  /** Un clip de una vez, con su tramo (CUTS) a la velocidad que entre en `duration` (_play_once): lo que dura. */
  function playOnce(next, duration, fade) {
    const [from, to] = T.cuts[next] ?? [0, 1];
    play(next, fade, from);
    const used = current.getClip().duration * (to - from);
    oneshotSpeed = THREE.MathUtils.clamp(used / duration, 1, T.MAX_ONESHOT_SPEED);
    return used / oneshotSpeed;
  }

  function choose({ speed, onFloor }) {
    if (jumpLeft > 0) return 'jump';
    if (!onFloor && airTime > AIR_AFTER) return 'air';
    if (landLeft > 0 && onFloor && speed < 3) return 'land';
    if (speed > T.SPRINT_SPEED && T.states.sprint && clips.animations.some((c) => c.name === T.states.sprint)) return 'sprint';
    if (speed > 3.2) return 'run';
    if (speed > 0.3) return 'walk';
    return 'idle';
  }

  /** El cuerpo baja lo que flota el pie más bajo (en el aire, vuelve despacio a su altura). */
  function settle(dt, onFloor) {
    if (!onFloor || T.ikOff.includes(state)) {
      floatBy = 0;
      drop = Math.max(drop - dt, Math.min(drop + dt, 0));   // move_toward(drop, 0, dt)
    } else {
      object.updateMatrixWorld(true);
      const low = Math.min(...feet.map((f) => f.getWorldPosition(at).y)) - drop - object.position.y - ankle;
      let target;
      if (T.ikMoving.includes(state)) {
        // andando siempre hay un pie arriba: manda lo más bajo que pisa en la zancada
        moveLow = low < moveLow ? low : moveLow + dt * T.MOVE_LOW_RISE;
        target = THREE.MathUtils.clamp(moveLow, 0, T.GROUND_FLOAT);
      } else target = low > T.FLOAT_FROM && low < T.GROUND_FLOAT ? low : 0;
      floatBy = THREE.MathUtils.lerp(floatBy, target, Math.min(dt * (T.ikMoving.includes(state) ? 8 : 3), 1));
      drop = THREE.MathUtils.lerp(drop, THREE.MathUtils.clamp(-floatBy, -T.FOOT_REACH, T.FOOT_REACH), Math.min(dt * 12, 1));
    }
    body.position.y = drop;
  }

  return {
    object,
    ankle,
    get state() { return state; },
    /** Salto común: la entrada del clip, rápida; al rato pasa a la pose del aire. */
    jump() {
      landLeft = 0;
      jumpLeft = playOnce('jump', JUMP_TIME, T.FADE_ATTACK) * T.JUMP_CUT;
    },
    /** Tocó el piso (`strength` 0,3–1: lo fuerte de la caída). */
    land(strength = 1) {
      jumpLeft = 0;
      landLeft = playOnce('land', THREE.MathUtils.lerp(0.52, 0.9, strength), T.LAND_FADE) * T.LAND_CUT;
    },
    /** Cada cuadro: `speed` m/s por el piso, `onFloor`. */
    update(dt, move) {
      jumpLeft -= dt; landLeft -= dt;
      airTime = move.onFloor ? 0 : airTime + dt;
      const next = choose(move);
      if (next !== state) {
        const loco = T.locomotion.includes(next) && T.locomotion.includes(state);
        if (loco) {
          // mismo punto del paso (solo entre los que pisan: quieto no tiene paso)
          const step = T.strideSpeed[state] && T.strideSpeed[next];
          play(next, T.LOCO_BLEND, step ? phaseOf : 0);
        } else if (next !== 'jump' && next !== 'land') {
          play(next, next === 'air' || next === 'land' || state === 'air' || state === 'jump' ? 0.25 : T.FADE_EXIT);
        }
        if (T.holds[next] != null) current.time = current.getClip().duration * T.holds[next];
      }
      // velocidad del clip: los de andar, a la zancada; los de una vez, la suya; los de cuadro fijo, quietos
      let k = 1;
      if (T.holds[state] != null) k = 0;
      else if (T.strideSpeed[state]) {
        const stride = T.animStride[T.states[state]] ?? T.strideSpeed[state];
        k = THREE.MathUtils.clamp(move.speed / (stride * strideScale), 0.6, 2.2);
      } else if (state === 'jump' || state === 'land') k = oneshotSpeed;
      current.setEffectiveTimeScale(k);
      fade(dt);
      mixer.update(dt);
      phaseOf = (current.time / current.getClip().duration) % 1;
      settle(dt, move.onFloor);
    },
  };
}
