// Un monigote con animación procedural (sin clips): cada cuadro se calculan sus articulaciones a partir de cómo se
// mueve el cuerpo, y se dibuja con palos y bolitas (dos InstancedMesh: dos llamadas de dibujo).
//   - Pasos de verdad: cada pie se clava en el piso mientras apoya y en el aire va de donde despegó a donde va a
//     pisar, calculado para que el cuerpo pase por encima a mitad del apoyo. Así no patina nunca, a cualquier
//     velocidad. Caminar y correr son el mismo ciclo: con la velocidad crece el paso, se acorta el apoyo (de 62 % del
//     ciclo a 35 %, con un rato en el aire) y el cuerpo pasa de subir sobre el pie a bajar sobre él.
//   - Quieto: si un pie quedó lejos de su lugar, da un paso corto hasta él (de a uno).
//   - Piernas y brazos: IK de dos huesos, rodillas hacia adelante. Los brazos van contra las piernas (los saca de
//     dónde están los pies) y se doblan más corriendo.
//   - Saltar y caer: en el aire las piernas se recogen subiendo y se estiran bajando, los brazos se abren; al tocar
//     el piso un resorte agacha el cuerpo según lo fuerte de la caída.
//   - Agachado: la cadera baja y el torso se inclina; las piernas siguen dando pasos de verdad, más cortos.
//   - Voltereta: el cuerpo se hace un ovillo (una pose fija, alrededor de un centro a la altura de la espalda) que
//     gira una vuelta entera hacia adelante mientras avanza; entra y sale mezclándose con la pose de andar.
//   - Dash: el cuerpo se tira adelante y los brazos van atrás.
//   - Deslizarse, nadar y colgarse: poses armadas a mano respecto del cuerpo (nadando, con brazadas y patadas que
//     se mueven con el tiempo), mezcladas con un resorte con la pose de andar.
// Lo que cambia (velocidad, inclinación, brazos, agachada) pasa por resortes: no hay mezclas que se corten.
//   const man = createStickman({ height });  scene.add(man.object);
//   cada cuadro: man.update(dt, { position, velocity, onFloor, crouch, roll, dash, pose, face })   (position: el punto
//   del piso bajo el cuerpo; crouch: si va agachado; roll: cuánto lleva de la voltereta, 0 a 1, o null; dash: 1 a 0;
//   pose: 'slide', 'swim', 'hang' o null; face: hacia dónde mira si no anda, p. ej. colgado de cara a la pared)
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const smooth = (x) => x * x * (3 - 2 * x);
/** Acerca `v` a `to` con un resorte exponencial de `rate` por segundo. */
const approach = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

export function createStickman({ height = 1.7, color = 0xd9d2c5, groundAt = () => 0 } = {}) {
  const h = height;
  // medidas (fracciones del alto, de un cuerpo promedio)
  const THIGH = 0.245 * h, SHIN = 0.245 * h, LEG = THIGH + SHIN, ANKLE = 0.045 * h, FOOT = 0.12 * h;
  const SPINE = 0.27 * h, NECK = 0.05 * h, HEAD = 0.065 * h, HIP_W = 0.055 * h, SHOULDER_W = 0.11 * h;
  const UPPER = 0.17 * h, FORE = 0.16 * h, STANCE_W = 0.06 * h;

  // articulaciones (en el mundo)
  const J = {};
  for (const n of ['pelvis', 'chest', 'neck', 'head', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'toeL', 'toeR',
    'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'handL', 'handR']) J[n] = new THREE.Vector3();
  const SEGMENTS = [['pelvis', 'chest', 0.032], ['chest', 'neck', 0.02], ['hipL', 'hipR', 0.024], ['shoulderL', 'shoulderR', 0.024],
    ['hipL', 'kneeL', 0.024], ['kneeL', 'ankleL', 0.022], ['ankleL', 'toeL', 0.018], ['hipR', 'kneeR', 0.024], ['kneeR', 'ankleR', 0.022],
    ['ankleR', 'toeR', 0.018], ['shoulderL', 'elbowL', 0.02], ['elbowL', 'handL', 0.018], ['shoulderR', 'elbowR', 0.02], ['elbowR', 'handR', 0.018]];
  const BALLS = [['head', HEAD / h], ['handL', 0.024], ['handR', 0.024], ['kneeL', 0.026], ['kneeR', 0.026], ['elbowL', 0.022],
    ['elbowR', 0.022], ['shoulderL', 0.026], ['shoulderR', 0.026], ['hipL', 0.028], ['hipR', 0.028], ['ankleL', 0.022],
    ['ankleR', 0.022], ['pelvis', 0.036], ['chest', 0.034], ['neck', 0.022]];
  const material = new THREE.MeshLambertMaterial({ color });
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), material, SEGMENTS.length);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), material, BALLS.length);
  const object = new THREE.Group().add(sticks, balls);
  for (const m of [sticks, balls]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }

  // estado
  const body = new THREE.Vector3(), fwd = new THREE.Vector3(0, 0, 1), right = new THREE.Vector3(-1, 0, 0);
  let drop = 0, dropV = 0, airLead = 0, time = 0, heading = 0, speed = 0, phase = 0, wasOnFloor = true, lastVy = 0, prevSpeed = 0;
  let lean = 0, crouch = 0, crouchV = 0, air = 0, run = 0, gait = 0, low = 0, dashing = 0, rolling = null;
  // el ovillo de la voltereta, respecto de su centro: [adelante, arriba] en fracciones del alto (más el costado de cada lado)
  const TUCK = { pelvis: [-0.05, -0.09], chest: [0.08, 0.1], neck: [0.12, 0.13], head: [0.17, 0.1], knee: [0.15, 0.02],
    ankle: [-0.04, -0.17], toe: [0.03, -0.21], elbow: [0.17, -0.03], hand: [0.15, -0.13] };
  const TUCK_R = 0.24;
  // las otras poses, respecto de `position`: [adelante, arriba] de cada articulación (L y R: izquierda y derecha)
  const POSES = {
    slide: () => ({ pelvis: [0, 0.12], chest: [-0.12, 0.36], neck: [-0.14, 0.41], head: [-0.13, 0.49],
      kneeL: [0.24, 0.1], ankleL: [0.48, 0.05], toeL: [0.55, 0.1], kneeR: [0.2, 0.2], ankleR: [0, 0.03], toeR: [-0.06, 0.02],
      elbowL: [-0.22, 0.22], handL: [-0.3, 0.08], elbowR: [-0.02, 0.24], handR: [0.12, 0.3] }),
    swim: (t) => {
      const kick = (k) => 0.04 * Math.sin(t * 9 + k * Math.PI);
      const stroke = (k) => { const a = t * 3.2 + k * Math.PI; return [[0.08 + 0.17 * Math.cos(a), -0.06 + 0.09 * Math.sin(a)], [0.12 + 0.3 * Math.cos(a), -0.08 + 0.16 * Math.sin(a)]]; };
      const [eL, hL] = stroke(0), [eR, hR] = stroke(1);
      return { head: [0.1, 0.05], neck: [0.03, 0], chest: [-0.03, -0.03], pelvis: [-0.3, -0.07],
        kneeL: [-0.54, -0.09 + kick(0)], ankleL: [-0.78, -0.1 + kick(0) * 2], toeL: [-0.85, -0.13 + kick(0) * 2],
        kneeR: [-0.54, -0.09 + kick(1)], ankleR: [-0.78, -0.1 + kick(1) * 2], toeR: [-0.85, -0.13 + kick(1) * 2],
        elbowL: eL, handL: hL, elbowR: eR, handR: hR };
    },
    hang: (t) => ({ pelvis: [0.02, 0.53], chest: [0.06, 0.8], neck: [0.07, 0.85], head: [0.06, 0.92],
      kneeL: [0.07, 0.29], ankleL: [0.03 + 0.01 * Math.sin(t * 2), 0.05], toeL: [0.1, 0.03],
      kneeR: [0.05, 0.29], ankleR: [0.01, 0.06], toeR: [0.08, 0.04],
      elbowL: [0.11, 1.02], handL: [0.16, 1.18], elbowR: [0.11, 1.02], handR: [0.16, 1.18] }),
  };
  const poseW = { slide: 0, swim: 0, hang: 0 };   // (radio del ovillo: el centro va a esta altura y rueda sin patinar)
  const arm = [{ swing: 0, out: 0.12, bend: 0.3 }, { swing: 0, out: 0.12, bend: 0.3 }];
  // pies: dónde está el tobillo proyectado al piso; si apoya; si está en el aire, de dónde salió y cuánto lleva
  const feet = [0, 1].map((i) => ({ side: i ? -1 : 1, pos: new THREE.Vector3(), planted: true, from: new THREE.Vector3(),
    goal: new THREE.Vector3(), rel: new THREE.Vector3(), relGoal: new THREE.Vector3(), s: 0, dur: 0.3, fresh: false, step: false, ankle: new THREE.Vector3(), pitch: 0 }));
  let started = false;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  const side = (i) => feet[i].side;   // +1 izquierda, -1 derecha
  const ahead = (i) => tmp.subVectors(feet[i].pos, body).dot(fwd);   // cuánto está el pie delante del cuerpo

  /** Dónde se para el pie `i` estando quieto. */
  const home = (i, out) => out.copy(body).addScaledVector(right, -side(i) * STANCE_W).addScaledVector(fwd, side(i) * 0.015 * h);

  /** IK de dos huesos: de `a` hacia `target` con largos `l1`, `l2`; el codo/rodilla sale hacia `pole`. */
  const ikD = new THREE.Vector3(), ikN = new THREE.Vector3();
  function twoBone(a, target, l1, l2, pole, mid, end) {
    const d = ikD.subVectors(target, a), len = Math.min(d.length(), (l1 + l2) * 0.999);
    d.setLength(len);
    end.copy(a).add(d);
    const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), y = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    const n = ikN.copy(pole).addScaledVector(d, -pole.dot(d) / (len * len)).normalize();
    mid.copy(a).addScaledVector(d, x / len).addScaledVector(n, y);
  }

  /** Despega desde donde se ve el tobillo (con el talón levantado está más arriba y atrás que `pos`). */
  const liftFrom = (f) => { f.from.copy(f.ankle).addScaledVector(UP, -ANKLE); f.pos.copy(f.from); };

  /** El arco de un pie en el aire: de `from` a `goal`, `s` de 0 a 1, `lift` de alto. */
  function swingTo(f, s, lift) {
    const k = smooth(s);
    f.pos.lerpVectors(f.from, f.goal, k);
    f.pos.y = THREE.MathUtils.lerp(f.from.y, f.goal.y, k) + Math.sin(Math.PI * s) * lift;
  }

  function update(dt, { position, velocity, onFloor, crouch: crouched = false, roll = null, dash = 0, pose = null, face = null }) {
    time += dt;
    body.copy(position);
    const vx = velocity.x, vz = velocity.z, flat = Math.hypot(vx, vz);
    if (!started) {
      started = true;
      for (let i = 0; i < 2; i++) { home(i, feet[i].pos); feet[i].pos.y = groundAt(feet[i].pos.x, feet[i].pos.z); }
    }
    // rumbo y velocidad, suaves
    if (flat > 0.3) {
      const want = Math.atan2(vx, vz);
      // (nadando o deslizándose el cuerpo va acostado: girarlo rápido barre los pies a mucha velocidad)
      const turnRate = pose === 'swim' || pose === 'slide' ? 3 : 10;
      heading += Math.atan2(Math.sin(want - heading), Math.cos(want - heading)) * (1 - Math.exp(-turnRate * dt));
    }
    if (face && flat <= 0.3) {
      const want = Math.atan2(face.x, face.z);
      heading += Math.atan2(Math.sin(want - heading), Math.cos(want - heading)) * (1 - Math.exp(-14 * dt));
    }
    fwd.set(Math.sin(heading), 0, Math.cos(heading));
    right.crossVectors(fwd, UP);
    speed = approach(speed, flat, 12, dt);
    const accel = (speed - prevSpeed) / Math.max(dt, 1e-4);
    prevSpeed = speed;
    run = approach(run, THREE.MathUtils.smoothstep(speed, 2.2, 3.6), 6, dt);
    gait = approach(gait, speed > 0.25 ? 1 : 0, 8, dt);
    air = approach(air, onFloor ? 0 : 1, onFloor ? 14 : 9, dt);
    low = approach(low, crouched ? 1 : 0, 9, dt);
    dashing = approach(dashing, dash > 0 ? 1 : 0, dash > 0 ? 20 : 6, dt);

    // aterrizar: el resorte de la agachada recibe la caída; despegar: se estira un poco
    if (onFloor && !wasOnFloor) {
      crouchV += Math.min(-lastVy, 12) * 0.11;
      // apoya el pie de adelante; andando, el de atrás sigue su paso (apoyar los dos abiertos en zancada dejaba la
      // cadera en el piso)
      const front = ahead(0) >= ahead(1) ? 0 : 1;
      feet.forEach((f, i) => {
        f.step = false;
        if (i === front || speed < 0.25) { f.planted = true; f.pos.y = groundAt(f.pos.x, f.pos.z); return; }
        f.planted = false; f.pos.y -= ANKLE; f.from.copy(f.pos); f.goal.copy(f.pos); f.s = 0; f.dur = 0.18; f.fresh = true;
      });
    }
    if (!onFloor && wasOnFloor) {
      crouchV -= 0.25;
      airLead = ahead(0) >= ahead(1) ? 0 : 1;   // la que va adelante en el aire, fija todo el salto
      // en el aire `pos` es el tobillo: sale de donde se ve (deslizándose o rodando, no de donde iba el paso)
      feet.forEach((f, i) => { f.rel.subVectors(J[i ? 'ankleR' : 'ankleL'], body); f.relGoal.copy(f.rel); });
    }
    wasOnFloor = onFloor;
    lastVy = velocity.y ?? 0;
    const K = 140;
    crouchV += (-K * crouch - 2 * Math.sqrt(K) * crouchV) * dt;
    crouch = THREE.MathUtils.clamp(crouch + crouchV * dt, -0.04 * h, 0.3 * h);

    // el ciclo de los pasos
    // el ciclo va con la velocidad de verdad (la suavizada se atrasa y, al acelerar de golpe, los pies quedaban atrás)
    const step = Math.min(h * (0.22 + 0.13 * flat) * (1 - 0.3 * low), 1.2 * h), stride = 2 * step;
    const duty = THREE.MathUtils.lerp(0.62, 0.3, run);
    const lift = THREE.MathUtils.lerp(0.07, 0.2, run) * h;
    if (onFloor && speed > 0.25) {
      // El ciclo solo decide cuándo despega cada pie (al pasar su fase por 0); el arco lo lleva el reloj de cada pie.
      // Un pie apoyado que quedó muy atrás (al acelerar de golpe, al caer corriendo) despega ya, y el ciclo sigue
      // desde él. Así ni la fase ni la velocidad, que cambian de golpe, hacen saltar a un pie.
      const before = phase, cycle = stride / Math.max(flat, 0.1), swing = 1 - duty;
      phase = (phase + dt / cycle) % 1;
      for (let i = 0; i < 2; i++) {
        const f = feet[i], qq = (phase + i * 0.5) % 1, was = (before + i * 0.5) % 1;
        const behind = -ahead(i) - (duty * stride) / 2;
        // (caminando, solo si el otro apoya; corriendo, los dos en el aire es la fase de vuelo)
        if ((f.planted || f.step) && (qq < was || (behind > 0.04 * h && (feet[1 - i].planted || run > 0.5)))) {
          if (qq >= was) phase = (1 - i * 0.5) % 1;   // despegó antes de tiempo: el ciclo sigue desde este pie
          f.planted = false; f.step = false; liftFrom(f); f.s = 0;
          f.dur = THREE.MathUtils.clamp(swing * cycle, 0.14, 0.45);
          f.goal.copy(f.pos);
          f.fresh = true;
        }
        if (f.planted) continue;
        // donde va a pisar: lo que avanza el cuerpo hasta entonces, más medio apoyo adelante. Lo sigue con un
        // resorte: si la velocidad cambia de golpe, el lugar no salta (y el pie tampoco)
        f.s = Math.min(f.s + dt / f.dur, 1);
        // (corriendo apoya más cerca: bien adelante, la cadera tenía que bajar mucho para llegar)
        tmp.copy(body).addScaledVector(velocity, (1 - f.s) * f.dur).addScaledVector(fwd, (duty * stride) / 2 * (1 - 0.35 * run))
          .addScaledVector(right, -side(i) * STANCE_W * (1 - 0.4 * run));
        tmp.y = groundAt(tmp.x, tmp.z);
        if (f.fresh) { f.goal.copy(tmp); f.fresh = false; } else f.goal.lerp(tmp, 1 - Math.exp(-12 * dt));
        swingTo(f, f.s, lift);
        if (f.s >= 1) { f.planted = true; f.pos.copy(f.goal); }
      }
    } else if (onFloor) {
      // quieto: termina los pasos a medias y acomoda los pies de a uno
      const moving = feet.find((f) => !f.planted);
      for (let i = 0; i < 2; i++) {
        const f = feet[i];
        home(i, f.goal); f.goal.y = groundAt(f.goal.x, f.goal.z);
        if (!f.planted) {
          if (!f.step) { f.step = true; f.s = 0; liftFrom(f); }
          f.s = Math.min(f.s + dt / 0.28, 1);
          swingTo(f, f.s, 0.05 * h);
          if (f.s >= 1) { f.planted = true; f.step = false; f.pos.copy(f.goal); }
        } else if (!moving && f.pos.distanceTo(f.goal) > 0.07 * h) {
          f.planted = false; f.step = true; f.s = 0; liftFrom(f);
        }
      }
      // al volver a andar arranca enseguida el pie que quedó más atrás (su fase está por pasar por 0)
      phase = ahead(0) < ahead(1) ? 0.999 : 0.499;
    } else {
      // en el aire: subiendo se recogen, bajando se estiran hacia el piso
      const rising = THREE.MathUtils.smoothstep(lastVy, -3, 2);
      for (let i = 0; i < 2; i++) {
        const f = feet[i];
        f.planted = false; f.step = false;
        // respecto del cuerpo: si no, cayendo rápido los pies quedan atrás
        // corriendo, en zancada: una pierna adelante y la otra atrás con el talón arriba
        const lead = i === airLead;
        tmp.set(0, (rising * 0.25 + 0.04 + (lead ? 0 : 0.12 * run)) * h, 0).addScaledVector(right, -side(i) * STANCE_W)
          .addScaledVector(fwd, (lead ? 0.1 + 0.16 * run : -0.07 - 0.22 * run) * h * (0.6 + 0.4 * rising));
        // dos resortes en cadena: el pie arranca a moverse de a poco, no de golpe
        f.relGoal.lerp(tmp, 1 - Math.exp(-16 * dt));
        f.rel.lerp(f.relGoal, 1 - Math.exp(-16 * dt));
        f.pos.addVectors(body, f.rel);   // (en el aire `pos` ya es el tobillo)
      }
    }

    // la cadera: sube sobre el pie al caminar, baja sobre él al correr; nunca más alta de lo que alcanzan las piernas
    const mid = Math.cos(4 * Math.PI * (phase - (1 - duty / 2)));
    const bob = gait * (1 - air) * (THREE.MathUtils.lerp(0.012, -0.03, run) * h * mid);
    const pelvisY = body.y + ANKLE + LEG * THREE.MathUtils.lerp(0.965, 0.93, run) * (1 - 0.32 * low) + bob - crouch
      + Math.sin(time * 1.6) * 0.003 * h * (1 - gait);
    J.pelvis.copy(body).addScaledVector(right, gait * (1 - run) * 0.012 * h * Math.sin(2 * Math.PI * phase));
    J.pelvis.y = pelvisY;
    const twist = gait * 0.1 * Math.sin(2 * Math.PI * phase) * (1 - air);
    const hipAxis = tmp2.copy(right).applyAxisAngle(UP, twist);
    for (let i = 0; i < 2; i++) J[i ? 'hipR' : 'hipL'].copy(J.pelvis).addScaledVector(hipAxis, -side(i) * HIP_W);
    let target = 0;
    if (onFloor) {
      let lower = 0;
      for (let i = 0; i < 2; i++) {
        if (!feet[i].planted) continue;
        const hip = J[i ? 'hipR' : 'hipL'], f = feet[i].pos;
        const horiz = Math.hypot(hip.x - f.x, hip.z - f.z), reach = LEG * 0.995;
        const top = f.y + ANKLE + Math.sqrt(Math.max(reach * reach - horiz * horiz, 0));
        lower = Math.max(lower, hip.y - top);
      }
      target = Math.min(lower, 0.1 * h);   // más que esto, que se estire la pierna (el IK no pasa del largo)
    }
    // un resorte crítico (ω = 22): de golpe, la cadera saltaba cuando un pie apoyaba lejos o despegaba; mientras
    // tanto la pierna se estira lo que le falte (el IK no pasa del largo)
    dropV += (484 * (target - drop) - 44 * dropV) * dt;
    drop += dropV * dt;
    J.pelvis.y -= drop; J.hipL.y -= drop; J.hipR.y -= drop;

    // el torso: se inclina con la velocidad, al acelerar y al agacharse
    lean = approach(lean, THREE.MathUtils.clamp(0.04 + 0.035 * speed + THREE.MathUtils.clamp(accel, -6, 6) * 0.02 + crouch / h * 1.2 - air * 0.05 + 0.4 * low + 0.7 * dashing, -0.2, 1.1), 8, dt);
    const spine = tmp.copy(UP).applyAxisAngle(right, -lean);
    J.chest.copy(J.pelvis).addScaledVector(spine, SPINE);
    J.neck.copy(J.chest).addScaledVector(spine.lerp(UP, 0.5).normalize(), NECK);
    J.head.copy(J.neck).addScaledVector(UP, HEAD * 1.1).addScaledVector(fwd, 0.01 * h);

    // piernas: IK hasta el tobillo. Apoyado, el pie gira sobre la punta: cuanto más atrás queda, más levanta el talón
    // (así la pierna llega sin que la cadera baje tanto). En el aire apunta un poco abajo.
    for (let i = 0; i < 2; i++) {
      const f = feet[i], s = i ? 'R' : 'L', hip = J[`hip${s}`];
      const behind = -tmp.subVectors(f.pos, hip).dot(fwd);
      f.pitch = approach(f.pitch, f.planted ? THREE.MathUtils.clamp((behind - 0.1 * h) / (0.2 * h), 0, 1) * 0.8 : 0.35 + 0.4 * air, 16, dt);
      const c = Math.cos(f.pitch), sn = Math.sin(f.pitch);
      if (f.planted) {
        const toe = J[`toe${s}`].copy(f.pos).addScaledVector(fwd, FOOT);
        f.ankle.copy(toe).addScaledVector(fwd, -FOOT * c).addScaledVector(UP, ANKLE + FOOT * sn);
        toe.y += 0.018 * h;
      } else {
        f.ankle.copy(f.pos);
        if (onFloor) f.ankle.y += ANKLE;
      }
      const pole = tmp.copy(fwd).addScaledVector(UP, 0.1);
      twoBone(hip, f.ankle, THIGH, SHIN, pole, J[`knee${s}`], J[`ankle${s}`]);
      if (!f.planted) J[`toe${s}`].copy(J[`ankle${s}`]).addScaledVector(fwd, FOOT * c).addScaledVector(UP, -FOOT * sn);
    }

    // brazos: contra la pierna del otro lado, más doblados corriendo; en el aire, abiertos
    const shoulderAxis = tmp2.copy(right).applyAxisAngle(UP, -twist * 1.3);
    for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L', a = arm[i], other = feet[1 - i];
      const legAhead = THREE.MathUtils.clamp(tmp.subVectors(other.pos, body).dot(fwd) / Math.max(step * 0.5, 0.2 * h), -1, 1);
      const swingAmp = THREE.MathUtils.lerp(0.35, 0.9, run) * gait;
      a.swing = approach(a.swing, (legAhead * swingAmp * (1 - air) + air * 0.5 + 0.4 * low) * (1 - dashing) - 1.1 * dashing, 14, dt);
      a.out = approach(a.out, 0.1 + air * 0.9 + crouch / h * 1.5, 10, dt);
      a.bend = approach(a.bend, THREE.MathUtils.lerp(0.25 + 0.25 * gait, 1.55, run * gait) * (1 - air) + air * 0.7, 10, dt);
      const sh = J[`shoulder${s}`].copy(J.chest).addScaledVector(shoulderAxis, -side(i) * SHOULDER_W).addScaledVector(UP, -0.025 * h);
      // brazo: hacia abajo, girado adelante `swing` y afuera `out`; antebrazo doblado hacia adelante `bend`
      const outAxis = tmp.copy(fwd).multiplyScalar(-side(i));
      const dirU = new THREE.Vector3(0, -1, 0).applyAxisAngle(outAxis, -a.out).applyAxisAngle(right, a.swing);
      J[`elbow${s}`].copy(sh).addScaledVector(dirU, UPPER);
      const dirF = dirU.clone().applyAxisAngle(right, a.bend);
      J[`hand${s}`].copy(J[`elbow${s}`]).addScaledVector(dirF, FORE);
    }

    tuck(roll, dt);
    for (const name in poseW) {
      // (poses lejos de la de andar: entrar más rápido que esto hacía saltar manos y pies)
      poseW[name] = approach(poseW[name], pose === name ? 1 : 0, pose === name ? 6 : 5, dt);
      if (poseW[name] > 0.001) posed(POSES[name](time), smooth(poseW[name]));
    }
    draw();
  }

  /** La voltereta: el ovillo girando alrededor de su centro, mezclado con la pose de andar al entrar y al salir. */
  const tc = new THREE.Vector3(), tv = new THREE.Vector3();
  let tuckW = 0, turn = 0;
  function tuck(roll, dt) {
    // cortada a mitad (saltó, se colgó), la voltereta se suelta con un resorte desde donde iba, sin seguir girando
    if (roll != null) {
      const w = smooth(THREE.MathUtils.clamp(roll / 0.2, 0, 1)) * (1 - smooth(THREE.MathUtils.clamp((roll - 0.75) / 0.25, 0, 1)));
      tuckW = Math.abs(w - tuckW) > 0.3 ? approach(tuckW, w, 14, dt) : w;
      turn = smooth(THREE.MathUtils.clamp((roll - 0.1) / 0.75, 0, 1)) * Math.PI * 2;
    } else tuckW = approach(tuckW, 0, 9, dt);
    rolling = roll ?? (tuckW > 0.5 ? 1 : null);
    if (tuckW < 0.001) return;
    const w = tuckW;
    tc.copy(body).addScaledVector(UP, TUCK_R * h);
    const put = (name, [f, u], sideW = 0) => {
      tv.copy(fwd).multiplyScalar(f * h).addScaledVector(UP, u * h).applyAxisAngle(right, -turn).addScaledVector(right, sideW).add(tc);
      J[name].lerp(tv, w);
    };
    put('pelvis', TUCK.pelvis); put('chest', TUCK.chest); put('neck', TUCK.neck); put('head', TUCK.head);
    for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L', sd = -side(i);
      put(`hip${s}`, TUCK.pelvis, sd * HIP_W);
      put(`knee${s}`, TUCK.knee, sd * 0.06 * h);
      put(`ankle${s}`, TUCK.ankle, sd * 0.05 * h);
      put(`toe${s}`, TUCK.toe, sd * 0.05 * h);
      put(`shoulder${s}`, TUCK.chest, sd * SHOULDER_W);
      put(`elbow${s}`, TUCK.elbow, sd * 0.13 * h);
      put(`hand${s}`, TUCK.hand, sd * 0.08 * h);
    }
  }

  /** Lleva las articulaciones hacia una pose de POSES (`w` de 0 a 1); las de L/R que faltan salen de su par. */
  function posed(pose, w) {
    const put = (name, [f, u], sideW = 0) => {
      tv.copy(body).addScaledVector(fwd, f * h).addScaledVector(UP, u * h).addScaledVector(right, sideW);
      J[name].lerp(tv, w);
    };
    for (const name of ['pelvis', 'chest', 'neck', 'head']) put(name, pose[name]);
    for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L', sd = -side(i);
      put(`hip${s}`, pose.pelvis, sd * HIP_W);
      put(`shoulder${s}`, pose.chest, sd * SHOULDER_W);
      for (const [j, wide] of [['knee', 0.06], ['ankle', 0.055], ['toe', 0.055], ['elbow', 0.13], ['hand', 0.1]]) put(`${j}${s}`, pose[`${j}${s}`], sd * wide * h);
    }
  }

  function draw() {
    SEGMENTS.forEach(([a, b, r], k) => {
      tmp.subVectors(J[b], J[a]);
      const len = tmp.length();
      q.setFromUnitVectors(UP, tmp.divideScalar(len || 1));
      m4.compose(tmp2.addVectors(J[a], J[b]).multiplyScalar(0.5), q, new THREE.Vector3(r * h, len, r * h));
      sticks.setMatrixAt(k, m4);
    });
    BALLS.forEach(([n, r], k) => {
      m4.compose(J[n], q.identity(), new THREE.Vector3(r * h, r * h, r * h));
      balls.setMatrixAt(k, m4);
    });
    sticks.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = true;
  }

  return {
    object,
    joints: J,
    feet,   // (para medir)
    get phase() { return phase; },
    ankle: ANKLE,
    toe: 0.018 * h,   // la punta (su articulación) sobre el piso
    update,
    /** En qué anda (para medir): quieto, caminar, correr o aire. */
    get state() {
      const p = Object.keys(poseW).find((k) => poseW[k] > 0.5);
      if (p) return { slide: 'deslizarse', swim: 'nadar', hang: 'colgado' }[p];
      return rolling != null ? 'rodar' : dashing > 0.5 ? 'dash' : air > 0.5 ? 'aire' : low > 0.5 ? 'agachado'
        : speed < 0.25 ? 'quieto' : run > 0.5 ? 'correr' : 'caminar';
    },
  };
}
