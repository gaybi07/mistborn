// El cuerpo del jugador: una cápsula cinemática (sin física de cuerpos) que camina, corre, salta y cae contra el suelo
// (heightAt del terreno) y contra lo que no se atraviesa (mallas fijas, juntas en un BVH de three-mesh-bvh). Los números
// son los de scripts/player/player.gd: arranque caminando que pasa a correr, aceleración en el suelo y en el aire,
// saltos con altura y distancia según la velocidad, y pendientes de más de 45° que no sostienen.
//   const ctl = createController({ heightAt, meshes, start });
//   ctl.update(dt, { x, y, jump, walk, crouch, roll }, yaw)   (x: derecha, y: adelante, respecto de la cámara;
//     jump, crouch y roll son pulsaciones: se consumen)
// Agacharse (crouch alterna): la cápsula baja a CROUCH_HEIGHT y anda a CROUCH_SPEED; no se para si no hay lugar.
// Rodar (roll en el piso): ROLL_TIME s a ROLL_SPEED hacia donde pulsas (o adelante), con la cápsula a ROLL_HEIGHT.
// En el aire, roll es un dash: un empujón de DASH_TIME s, uno por salto; y si tocas el piso enseguida, rueda.
// Deslizarse: crouch corriendo a más de SLIDE_MIN_SPEED; se mueve como la voltereta.
// Nadar: donde el agua (waterAt) cubre más de SWIM_DEPTH, flota con los pies SWIM_FLOAT bajo la superficie y anda a
// SWIM_SPEED de correr; saltando sale.
// Bordes: en el aire, yendo contra una pared con un borde a mano (LEDGE_REACH sobre los pies, libre arriba y con lugar
// para pararse), se cuelga con los pies HANG_DROP abajo; adelante o saltar trepa en CLIMB_TIME s, atrás o roll suelta.
//   ctl.position (los pies), ctl.velocity, ctl.onFloor, ctl.groundAt(x, z), ctl.cast(origen, dirección, largo)
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const RADIUS = 0.3, HEIGHT = 1.7;
const GRAVITY = 9.8;
const RUN = 6, WALK = 1.6, WALK_START = 0.6, TROT_RAMP = 0.5, WALK_RESET = 0.3;   // walk_speed y _walk_limit
const GROUND_ACCEL = 45, AIR_ACCEL = 8;
const JUMP_HEIGHT = [1.0, 1.5], JUMP_DIST = [2.0, 3.0];   // parado y corriendo
const FLOOR = Math.cos(THREE.MathUtils.degToRad(45));      // floor_max_angle
const SUBSTEP = 1 / 240;   // (a 15 m/s de caída son 6 cm por paso: no cruza una pared de 30 cm)
const CROUCH_HEIGHT = 1.15, CROUCH_SPEED = 0.2 * RUN;         // CROUCH_SPEED de player.gd
const ROLL_HEIGHT = 0.9, ROLL_SPEED = 7.5, ROLL_TIME = 0.75;   // roll_speed, roll_duration
const DASH_SPEED = 8, DASH_TIME = 0.22, ROLL_BUFFER = 0.35;    // air_dash_speed, DASH_TIME, _roll_buffer
const SLIDE_MIN_SPEED = 4;
const SWIM_DEPTH = 1.3, SWIM_FLOAT = 0.1, SWIM_SPEED = 0.4;
const LEDGE_REACH = [1.6, 2.6], HANG_DROP = 2.0, CLIMB_TIME = 0.65;   // (Godot agarra desde 1 m: colgado, los pies quedaban bajo el piso)
const SNAP = 0.3;          // bajando un escalón o una loma, sigue pegado al suelo si está a menos de esto
const STEP_UP = 0.35;      // sube solo un escalón de hasta esto; más alto hay que saltar

/** Las mallas, juntas en una sola geometría en coordenadas del mundo y con su BVH. Null si no hay ninguna. */
function buildBVH(meshes) {
  if (!meshes.length) return null;
  const parts = meshes.map((m) => {
    m.updateMatrixWorld(true);
    const g = new THREE.BufferGeometry().setAttribute('position', m.geometry.attributes.position.clone());
    g.setIndex(m.geometry.index?.clone() ?? null);
    return g.applyMatrix4(m.matrixWorld).toNonIndexed();
  });
  return new MeshBVH(mergeGeometries(parts));
}

export function createController({ heightAt, waterAt = () => null, meshes = [], start = new THREE.Vector3() }) {
  const bvh = buildBVH(meshes);
  const position = start.clone(), velocity = new THREE.Vector3();
  const seg = new THREE.Line3(), box = new THREE.Box3(), triPt = new THREE.Vector3(), capPt = new THREE.Vector3();
  const push = new THREE.Vector3(), before = new THREE.Vector3(), dir = new THREE.Vector3(), n = new THREE.Vector3();
  const ray = new THREE.Ray(), pre = new THREE.Vector3(), resolved = new THREE.Vector3();
  let lowContact = Infinity;   // la altura del punto más bajo que tocó la última separación
  const lowAt = new THREE.Vector3();   // y dónde está
  let airT = 1;   // (s) desde que tocó piso por última vez
  let onFloor = false, walkT = 0, stillT = 0, hcap = WALK;
  let tall = HEIGHT, crouched = false, rollT = 0, rollCd = 0, rollBuffer = 0, dashT = 0, airUsed = false;
  const facing = new THREE.Vector3(0, 0, -1), rollDir = new THREE.Vector3(), dashDir = new THREE.Vector3();
  let sliding = false, swimming = false, hanging = false, climbT = -1, ledgeCd = 0;
  const ledge = { top: new THREE.Vector3(), normal: new THREE.Vector3() }, climbFrom = new THREE.Vector3();

  /** Normal del terreno en (x, z), por diferencias. */
  function terrainNormal(x, z, out) {
    const e = 0.25;
    return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
  }

  /** Lo primero que toca un rayo contra las mallas: { distance, point, normal } o null. */
  function cast(origin, direction, far = Infinity) {
    if (!bvh) return null;
    ray.set(origin, direction);
    const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, far);
    if (!hit) return null;
    hit.normal = hit.face.normal.clone();
    if (hit.normal.dot(direction) > 0) hit.normal.negate();
    return hit;
  }

  /** Separa la cápsula de las mallas; devuelve cuánto la movió (en `push`). */
  function resolveMeshes() {
    push.set(0, 0, 0);
    lowContact = Infinity;
    if (!bvh) return push;
    seg.start.copy(position).y += RADIUS;
    seg.end.copy(position).y += tall - RADIUS;
    before.copy(seg.start);
    bvh.shapecast({
      intersectsBounds: (b) => {
        box.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end);
        box.min.addScalar(-RADIUS); box.max.addScalar(RADIUS);
        return b.intersectsBox(box);
      },
      intersectsTriangle: (tri) => {
        const d = tri.closestPointToSegment(seg, triPt, capPt);
        if (d >= RADIUS) return;
        if (triPt.y < lowContact) { lowContact = triPt.y; lowAt.copy(triPt); }
        // (si el eje de la cápsula corta el triángulo no hay hacia dónde: sale por la normal, del lado de donde venía)
        if (d < 1e-6) tri.getNormal(dir); else dir.subVectors(capPt, triPt).normalize();
        seg.start.addScaledVector(dir, RADIUS - d);
        seg.end.addScaledVector(dir, RADIUS - d);
      },
    });
    push.subVectors(seg.start, before);
    position.add(push);
    return push;
  }

  /** Lo que tocó lo frena: contra un piso (normal hacia arriba) queda apoyado; contra una pared pierde lo que iba hacia ella. */
  function touch(normal) {
    if (normal.y > FLOOR) { onFloor = true; if (velocity.y < 0) velocity.y = 0; return; }
    const into = velocity.dot(normal);
    if (into < 0) velocity.addScaledVector(normal, -into);
  }

  function step(h) {
    if (!swimming || velocity.y > 2) velocity.y -= GRAVITY * h;
    position.addScaledVector(velocity, h);
    airT = onFloor ? 0 : airT + h;
    // (recién apoyado: contra el borde de un escalón queda colgado unos mm sobre el piso, sin tocarlo)
    const wasFloor = airT < 0.1 && velocity.y <= 0;
    onFloor = false;
    pre.copy(position);
    const p = resolveMeshes();
    if (p.lengthSq() > 1e-12) {
      n.copy(p).normalize();
      if (!(wasFloor && n.y <= FLOOR && lowContact < pre.y + STEP_UP && climb())) touch(n);
    }
    const ground = heightAt(position.x, position.z);
    if (position.y < ground) {
      position.y = ground;
      touch(terrainNormal(position.x, position.z, n));
    }
    // Pegado al suelo bajando: si recién estaba apoyado y no sube, busca piso un poco más abajo.
    if (wasFloor && !onFloor) {
      const below = groundAt(position.x, position.z);
      if (position.y - below < SNAP && terrainOrMeshFloor(below)) {
        resolved.copy(position);
        position.y = below;
        onFloor = true;
        velocity.y = 0;
        // (en una rampa la punta de la cápsula queda un poco adentro y sale; si la empuja de costado es que estaba
        // apoyada en el borde de un escalón recién subido, que el piso bajo el centro no ve: se queda ahí)
        const r = resolveMeshes();
        if (r.x * r.x + r.z * r.z > 1e-6) position.copy(resolved);
      }
    }
  }

  /** Chocó algo bajo apoyado en el piso: lo prueba subido STEP_UP y, si arriba está libre, se para encima. */
  function climb() {
    resolved.copy(position);
    position.copy(pre).y += STEP_UP;
    const q = resolveMeshes();
    if (q.x * q.x + q.z * q.z < 1e-8) {
      // (el piso del escalón, apenas pasando el borde que tocó: el centro todavía no está encima)
      const ax = lowAt.x - pre.x, az = lowAt.z - pre.z, al = Math.hypot(ax, az) || 1;
      const top = groundAt(lowAt.x + ax / al * 0.02, lowAt.z + az / al * 0.02);
      if (top > pre.y - 0.05 && top <= pre.y + STEP_UP) {
        position.y = top;
        // (bajado a ese piso puede rozar el borde de otro escalón: si lo empuja de costado, no subió)
        const r = resolveMeshes();
        if (r.x * r.x + r.z * r.z < 1e-6) { onFloor = true; velocity.y = 0; return true; }
      }
    }
    position.copy(resolved);
    return false;
  }

  /** El piso hallado por groundAt, ¿se puede pisar (no es una pared de más de 45°)? */
  function terrainOrMeshFloor(y) {
    const hit = cast(n.set(position.x, position.y + 0.5, position.z), dir.set(0, -1, 0), 0.5 + SNAP + 0.01);
    if (hit && Math.abs(hit.point.y - y) < 1e-3) return hit.normal.y > FLOOR;
    return terrainNormal(position.x, position.z, n).y > FLOOR;
  }

  /** La altura del piso en (x, z) bajo el jugador: el terreno o lo que haya encima (para los pies del monigote). */
  function groundAt(x, z) {
    const g = heightAt(x, z);
    const hit = cast(capPt.set(x, position.y + 0.6, z), triPt.set(0, -1, 0), position.y + 0.6 - g);
    return hit ? Math.max(g, hit.point.y) : g;
  }

  /** ¿Cabe parado (o de `h` m de alto) donde está? */
  function fits(h) {
    const was = tall;
    tall = h;
    const deep = api.inside();
    tall = was;
    return deep < 0.01;
  }

  /** La altura de la cápsula según lo que hace; si al volver a pararse no hay lugar, queda agachado. */
  function setTall() {
    const want = rollT > 0 ? ROLL_HEIGHT : crouched ? CROUCH_HEIGHT : HEIGHT;
    if (want > tall && !fits(want)) { crouched = true; tall = Math.max(tall, fits(CROUCH_HEIGHT) ? CROUCH_HEIGHT : tall); return; }
    tall = want;
  }

  /** ¿Hay un borde para colgarse adelante (`dir`)? Lo deja en `ledge`. */
  const lv = new THREE.Vector3(), lo = new THREE.Vector3(), ld = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), upv = new THREE.Vector3(0, 1, 0);
  function findLedge(dir) {
    const wall = cast(lo.copy(position).setY(position.y + 1.2), dir, RADIUS + 0.2);
    if (!wall || Math.abs(wall.normal.y) > 0.3) return false;
    const nh = lv.copy(wall.normal).setY(0).normalize();
    lo.copy(wall.point).addScaledVector(nh, -0.35).setY(position.y + LEDGE_REACH[1] + 0.4);
    const top = cast(lo, down, LEDGE_REACH[1] + 0.4 - LEDGE_REACH[0]);
    if (!top || top.normal.y < 0.6) return false;
    if (cast(lo.copy(top.point).setY(top.point.y + 0.1), upv, 1.8)) return false;   // libre arriba
    ledge.top.copy(top.point);
    ledge.normal.copy(nh);
    // que quepa parado arriba
    const was = lo.copy(position);
    position.copy(top.point).addScaledVector(nh, -0.45).setY(top.point.y + 0.02);
    const ok = fits(HEIGHT);
    position.copy(was);
    if (!ok) return false;
    ledge.wall = wall.point.clone();
    return true;
  }

  function grab() {
    hanging = true; climbT = -1;
    position.copy(ledge.wall).addScaledVector(ledge.normal, RADIUS + 0.07).setY(ledge.top.y - HANG_DROP);
    velocity.set(0, 0, 0);
    dashT = 0; rollT = 0; crouched = false;
  }

  function startRoll(move) {
    rollDir.copy(move.lengthSq() > 0.01 ? move : facing).setY(0).normalize();
    rollT = ROLL_TIME;
    rollCd = ROLL_TIME + 0.15;
    crouched = false;
  }

  /** player.gd _walk_limit: arranca caminando (WALK) y a los WALK_START s pasa a correr en TROT_RAMP s. */
  function walkLimit(dt, moving, walk) {
    if (moving && onFloor) { stillT = 0; walkT += dt; } else if (onFloor && (stillT += dt) > WALK_RESET) walkT = 0;
    if (walk) return WALK;
    const k = THREE.MathUtils.smoothstep(walkT, WALK_START, WALK_START + TROT_RAMP);
    return THREE.MathUtils.lerp(WALK, RUN, k);
  }

  /** player.gd _ground_jump: más alto y más lejos cuanto más rápido iba; conserva la velocidad que traía. */
  function jump(move) {
    const flat = Math.hypot(velocity.x, velocity.z);
    const run = Math.min(flat / RUN, 1);
    const vy = Math.sqrt(2 * GRAVITY * THREE.MathUtils.lerp(JUMP_HEIGHT[0], JUMP_HEIGHT[1], run));
    const hs = THREE.MathUtils.lerp(JUMP_DIST[0], JUMP_DIST[1], run) * GRAVITY / (2 * vy);
    const speed = Math.max(hs, flat);
    if (move.lengthSq() > 0.01) { velocity.x = move.x * speed; velocity.z = move.z * speed; }
    velocity.y = vy;
    hcap = speed;
    onFloor = false;
  }

  const move = new THREE.Vector3(), target = new THREE.Vector3();
  const api = {
    position, velocity, groundAt, cast,
    get onFloor() { return onFloor; },
    get crouched() { return crouched; },
    /** Cuánto lleva de la voltereta (0 a 1), o null si no rueda. */
    get roll() { return rollT > 0 ? 1 - rollT / ROLL_TIME : null; },
    /** El dash: 1 al empezar, baja a 0. */
    get dash() { return dashT > 0 ? dashT / DASH_TIME : 0; },
    get height() { return tall; },
    get sliding() { return rollT > 0 && sliding; },
    get swimming() { return swimming; },
    /** Colgado o trepando (con cuánto lleva de la trepada, 0 a 1). */
    get hanging() { return hanging; },
    get climb() { return climbT >= 0 ? climbT : null; },
    /** Hacia dónde mira colgado: la pared. */
    get wall() { return hanging || climbT >= 0 ? lv.copy(ledge.normal).negate() : null; },
    update(dt, input, yaw) {
      // (adelante de la cámara es -z girado por yaw)
      move.set(input.x * Math.cos(yaw) - input.y * Math.sin(yaw), 0, -input.x * Math.sin(yaw) - input.y * Math.cos(yaw));
      if (move.lengthSq() > 1) move.normalize();
      let limit = walkLimit(dt, move.lengthSq() > 0.01, input.walk);
      rollCd -= dt; rollBuffer -= dt; ledgeCd -= dt;
      // colgado y trepando: no hay física, solo el borde
      if (hanging) {
        if (input.jump || input.y > 0.5) { hanging = false; climbT = 0; climbFrom.copy(position); }
        else if (input.y < -0.5 || input.roll) { hanging = false; velocity.copy(ledge.normal).multiplyScalar(2); ledgeCd = 0.5; }
        input.jump = input.crouch = input.roll = false;
        return;
      }
      if (climbT >= 0) {
        // primero arriba pegado a la pared, después hacia adentro sobre el borde
        climbT = Math.min(climbT + dt / CLIMB_TIME, 1);
        const u = THREE.MathUtils.smoothstep(climbT / 0.6, 0, 1), f = THREE.MathUtils.smoothstep((climbT - 0.5) / 0.5, 0, 1);
        lo.copy(climbFrom).setY(ledge.top.y + 0.05);
        position.lerpVectors(climbFrom, lo, u);
        lo.copy(ledge.top).addScaledVector(ledge.normal, -0.6).setY(ledge.top.y + 0.05);
        position.lerp(lo, f);
        velocity.set(0, 0, 0);
        if (climbT >= 1) { climbT = -1; ledgeCd = 0.3; onFloor = true; airT = 0; }
        input.jump = input.crouch = input.roll = false;
        return;
      }
      const top = waterAt(position.x, position.z);
      const wasSwimming = swimming;
      swimming = top != null && top - heightAt(position.x, position.z) > SWIM_DEPTH && position.y < top - 0.05;
      if (swimming) {
        if (!wasSwimming) velocity.y *= 0.2;   // el agua frena la caída
        crouched = false; rollT = 0; dashT = 0;
        limit *= SWIM_SPEED;
        if (velocity.y <= 2) {
          // flota: un resorte hacia la superficie
          const want = (top - SWIM_FLOAT - position.y) * 3, a = 15 * dt;
          velocity.y += THREE.MathUtils.clamp(want - velocity.y, -a, a);
        }
      }
      if (input.crouch && rollT <= 0 && onFloor && Math.hypot(velocity.x, velocity.z) > SLIDE_MIN_SPEED) {
        startRoll(move); sliding = true; input.crouch = false;
      }
      if (input.crouch && rollT <= 0) crouched = !crouched;
      if (crouched) limit = Math.min(limit, CROUCH_SPEED);
      if (input.roll && rollCd <= 0 && !swimming) {
        if (onFloor) { startRoll(move); sliding = false; }
        else {
          rollBuffer = ROLL_BUFFER;
          if (!airUsed) { airUsed = true; dashDir.copy(move.lengthSq() > 0.01 ? move : facing).normalize(); dashT = DASH_TIME; rollCd = 0.3; }
        }
      }
      if (onFloor) { airUsed = false; if (rollBuffer > 0 && rollT <= 0) { rollBuffer = 0; startRoll(move); sliding = false; } }
      if (dashT > 0) {
        // player.gd: acelera fuerte al principio y se suaviza; la gravedad pesa un tercio y no deja caer
        const k = dashT / DASH_TIME;
        dashT -= dt;
        velocity.x += dashDir.x * DASH_SPEED * 2 * k * dt / DASH_TIME;
        velocity.z += dashDir.z * DASH_SPEED * 2 * k * dt / DASH_TIME;
        velocity.y = THREE.MathUtils.lerp(velocity.y, Math.max(velocity.y, 1), Math.min(10 * dt, 1)) + GRAVITY * 0.65 * dt;
        hcap = Math.max(hcap, Math.hypot(velocity.x, velocity.z));
      }
      if (rollT > 0) {
        rollT -= dt;
        if (onFloor) { velocity.x = rollDir.x * ROLL_SPEED; velocity.z = rollDir.z * ROLL_SPEED; }
        hcap = Math.max(hcap, ROLL_SPEED);
        if (input.jump && onFloor) { rollT = 0; jump(move); }
      } else if (onFloor || swimming) {
        target.copy(move).multiplyScalar(limit);
        const dx = target.x - velocity.x, dz = target.z - velocity.z, d = Math.hypot(dx, dz), a = GROUND_ACCEL * dt;
        if (d <= a) { velocity.x = target.x; velocity.z = target.z; } else { velocity.x += dx / d * a; velocity.z += dz / d * a; }
        hcap = Math.max(WALK, Math.hypot(velocity.x, velocity.z));
        if (input.jump) { if (crouched && fits(HEIGHT)) crouched = false; jump(move); swimming = false; }
      } else {
        velocity.x += move.x * AIR_ACCEL * dt;
        velocity.z += move.z * AIR_ACCEL * dt;
        const s = Math.hypot(velocity.x, velocity.z);
        if (s > hcap) { velocity.x *= hcap / s; velocity.z *= hcap / s; }
      }
      input.jump = input.crouch = input.roll = false;
      setTall();
      const k = Math.max(1, Math.ceil(dt / SUBSTEP));
      for (let i = 0; i < k; i++) step(dt / k);
      const fl = Math.hypot(velocity.x, velocity.z);
      if (fl > 0.3) facing.set(velocity.x / fl, 0, velocity.z / fl);
      // en el aire contra una pared, hacia donde pulsas: ¿hay un borde?
      if (!onFloor && !swimming && ledgeCd <= 0 && move.lengthSq() > 0.25 && findLedge(ld.copy(move).normalize())) grab();
    },
    /** ¿La cápsula está metida en alguna malla? (para el chequeo: la profundidad máxima en m) */
    inside() {
      let worst = 0;
      if (!bvh) return 0;
      seg.start.copy(position).y += RADIUS;
      seg.end.copy(position).y += tall - RADIUS;
      bvh.shapecast({
        intersectsBounds: (b) => {
          box.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end);
          box.min.addScalar(-RADIUS); box.max.addScalar(RADIUS);
          return b.intersectsBox(box);
        },
        intersectsTriangle: (tri) => { worst = Math.max(worst, RADIUS - tri.closestPointToSegment(seg, triPt, capPt)); },
      });
      return worst;
    },
  };
  facing.set(0, 0, -1);
  return api;
}
