// Una estructura en three-avbd: un cuerpo rígido por pieza y una unión fija por soldadura.
// (Adaptado de Small Magic / Timberfall, ver NOTICE.md.)
//
// Lo fuerte de cada soldadura sale de la estructura misma. Se construye con todas las soldaduras irrompibles y se
// deja asentar (la gravedad entra de a poco en los primeros pasos y después se queda quieta un rato), y se lee cuánto
// carga cada una. Recién entonces se arman: cada soldadura aguanta el margen de su material por lo que carga en pie, y
// nunca menos que el piso del material (materials.ts). Así la misma soldadura que sostiene un piso con holgura cede si
// le toca cargar el doble porque se fue el pilar de al lado: el derrumbe sigue el camino de la carga.
//
// El armado se escribe en los registros de uniones del propio solver (three-avbd/advanced: las palabras de rotura,
// fluencia y doblez), así el estado asentado sigue de largo. Una estructura con soldaduras rompibles desde el
// principio rompe casi todas mientras el solver se acomoda.
//
// Las piezas se describen con z arriba (builder.ts, como el original) y entran al mundo, que es y arriba, giradas.
//   Structure.build(world, builder, tuning)   la pone en el mundo, irrompible
//   s.settle(pasos)                           cada cuadro hasta que devuelva true (armada), en lugar de world.update
//   world.onBreak(j => s.markBroken(j))       lo que se rompe al leer

import type { Body, Joint, World } from 'three-avbd/world.ts';
import { J_BREAK_BEND, J_LAM_LIN, J_YIELD, JOINT_FLOATS } from 'three-avbd/advanced.ts';
import { type Builder, conj, overlapDepth, type Piece, qmul, rotate, sub, type V3, type WeldSpec } from './builder.ts';
import { MATS, type WeldKind, type WeldRule, WELDS } from './materials.ts';

export const GRAVITY = 9.81;
/** Paso de 1/60 s, 12 iteraciones (con 10, una chimenea suelta de 70 hiladas rebotaba en sus soldaduras hasta romperlas). */
export const DT = 1 / 60;
export const ITERATIONS = 12;
/** Grupo de choque propio del piso. */
export const GROUND_GROUP = 4;
/** El "nunca" del solver (un umbral que no se alcanza). */
const BIG = 3e38;
/** Pasos para asentarse antes de armar; la gravedad entra en los primeros RAMP. */
const SETTLE = 90;
const RAMP = 30;
/** Pasos en que se leen las cargas mientras se asienta (se queda la mayor). */
const READS = [60, 75, 90];

/** De z arriba (las piezas) a y arriba (el mundo): -90° en x. (x, y, z) pasa a (x, z, -y). */
const UP: [number, number, number, number] = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];
export const toWorld = (p: ArrayLike<number>): V3 => [p[0], p[2], -p[1]];

export interface Tuning {
  /** Escala el margen y el piso de todas las soldaduras. */
  strength: number;
  /** Escala la densidad y la fricción de todos los materiales. */
  density: number;
  friction: number;
  rules?: Partial<Record<WeldKind, Partial<WeldRule>>>;
}

/** Las anclas de una soldadura en el marco de cada pieza, y el giro que mantiene (iguales con z o y arriba). */
function weldFrame(pieces: Piece[], w: WeldSpec) {
  const A = pieces[w.a];
  const B = pieces[w.b];
  return {
    anchorA: rotate(conj(A.rot), sub(w.at, A.pos)),
    anchorB: rotate(conj(B.rot), sub(w.at, B.pos)),
    rest: qmul(conj(A.rot), B.rot) as [number, number, number, number],
  };
}

/** El buffer de uniones del solver (cambió de lugar entre versiones de three-avbd). */
function jointBuffer(world: World): GPUBuffer {
  const solver = world.solver as unknown as { jointBuffer?: GPUBuffer; storage?: { jointBuffer: GPUBuffer } };
  return solver.storage?.jointBuffer ?? solver.jointBuffer!;
}

export class Structure {
  readonly world: World;
  readonly pieces: Piece[];
  readonly welds: WeldSpec[];
  /** El cuerpo de cada pieza. */
  readonly bodies: (Body | null)[];
  /** La unión de cada soldadura (null cuando se rompió o se cortó). */
  readonly joints: (Joint | null)[];
  /** Resortes sin fuerza entre piezas construidas encimadas (para que nunca choquen entre sí). */
  private readonly springs: Joint[] = [];
  /** Lo que carga cada soldadura en pie (tirón o empuje, y fuerza angular) y su resistencia. */
  readonly loadLin: Float32Array;
  readonly loadAng: Float32Array;
  readonly strength: Float32Array;
  /** Donde cede una soldadura plástica (Infinity para las frágiles). */
  readonly yieldAt: Float32Array;
  /** La masa de cada pieza (t). */
  readonly mass: Float32Array;
  /** Las soldaduras de cada pieza. */
  readonly weldsOf: number[][];
  private readonly weldOf = new Map<Joint, number>();
  /** Soldaduras rotas hasta ahora, y en qué orden se fueron. */
  broken = 0;
  readonly order: number[] = [];
  private settled = 0;
  private waiting: Promise<void> | null = null;
  /** Armada: las soldaduras ya pueden romperse. */
  armed = false;
  private readonly tuning: Tuning;

  private constructor(world: World, b: Builder, bodies: (Body | null)[], joints: Joint[], tuning: Tuning) {
    this.world = world;
    this.pieces = b.pieces;
    this.welds = b.welds;
    this.bodies = bodies;
    this.joints = joints;
    this.tuning = tuning;
    this.loadLin = new Float32Array(b.welds.length);
    this.loadAng = new Float32Array(b.welds.length);
    this.strength = new Float32Array(b.welds.length);
    this.yieldAt = new Float32Array(b.welds.length);
    this.mass = new Float32Array(b.pieces.map((p) => p.size[0] * p.size[1] * p.size[2] * (p.density ?? MATS[p.mat].density) * tuning.density));
    this.weldsOf = b.pieces.map(() => []);
    b.welds.forEach((w, i) => {
      this.weldsOf[w.a].push(i);
      this.weldsOf[w.b].push(i);
    });
    joints.forEach((j, i) => this.weldOf.set(j, i));
  }

  /** Pone una estructura en el mundo, con todas las soldaduras irrompibles; después, `settle` cada cuadro. */
  static build(world: World, b: Builder, tuning: Tuning): Structure {
    world.gravity = [0, 0, 0];
    const bodies = b.pieces.map((p) => {
      const m = MATS[p.mat];
      return world.addBox({
        size: p.size,
        position: toWorld(p.pos),
        rotation: qmul(UP, p.rot),
        density: (p.density ?? (m.density || 1)) * tuning.density,
        friction: Math.min(1.5, m.friction * tuning.friction),
        fixed: p.fixed,
        group: p.mat === 'ground' ? 1 | GROUND_GROUP : 1,
      });
    });
    const joints = b.welds.map((w) => world.addJoint(bodies[w.a]!, bodies[w.b]!, weldFrame(b.pieces, w)));
    const s = new Structure(world, b, bodies, joints, tuning);
    // Piezas encimadas donde se unen (el pie de un cabio en la cumbrera, riostras cruzadas) saltarían apenas se
    // fuera su soldadura: un resorte sin fuerza hace que nunca choquen entre sí.
    for (const w of b.welds) {
      const A = b.pieces[w.a];
      const B = b.pieces[w.b];
      if (A.fixed || B.fixed || (!A.manual && !B.manual)) continue;
      if (overlapDepth(A, B) > 0.006) s.springs.push(world.addSpring(bodies[w.a]!, bodies[w.b]!, { stiffness: 1e-6, rest: 0 }));
    }
    return s;
  }

  /** Cuánto se asentó (0..1). */
  get progress(): number {
    return this.armed ? 1 : Math.min(0.99, this.settled / SETTLE);
  }

  /** Corre hasta `steps` pasos (la gravedad entrando), leyendo las cargas; asentada, arma. True cuando está armada. */
  settle(steps: number): boolean {
    if (this.armed) return true;
    if (this.waiting) return false;
    for (let k = 0; k < steps && this.settled < SETTLE; k++) {
      this.settled++;
      this.world.gravity = [0, -GRAVITY * Math.min(1, this.settled / RAMP), 0];
      this.world.step();
      if (READS.includes(this.settled)) {
        this.waiting = this.world.readJoints().then(() => {
          this.joints.forEach((j, i) => {
            if (!j) return;
            const f = j.force;
            this.loadLin[i] = Math.max(this.loadLin[i], f.linear);
            this.loadAng[i] = Math.max(this.loadAng[i], f.angular);
          });
          this.waiting = this.settled >= SETTLE ? this.arm().then(() => void (this.armed = true)) : null;
        });
        return false;
      }
    }
    return false;
  }

  /** Le da a cada soldadura su resistencia, en los registros del solver y en las uniones. */
  private async arm(): Promise<void> {
    const { strength: marginScale, rules: overrides } = this.tuning;
    const floorScale = marginScale;
    const data = await (this.world.solver as unknown as { readJoints(): Promise<Float32Array> }).readJoints();
    this.welds.forEach((w, i) => {
      const j = this.joints[i];
      if (!j) return;
      const rule = { ...WELDS[w.kind], ...overrides?.[w.kind] };
      const pull = rule.pull;
      const load = pull ? Math.max(this.loadLin[i], this.loadAng[i]) : this.loadAng[i];
      // Los pisos van en g de la pieza más liviana: su peso para un tirón, y para un doblez el momento de su peso
      // alrededor de la soldadura, como fuerza angular del solver (sobre el brazo)
      const free = [w.a, w.b].filter((k) => !this.pieces[k].fixed);
      const weight = GRAVITY * Math.min(...free.map((k) => this.mass[k]));
      const moment = Math.min(...free.map((k) => GRAVITY * this.mass[k] * Math.max(0.1, Math.hypot(...sub(w.at, this.pieces[k].pos)))));
      const sa = this.pieces[w.a].size;
      const sb = this.pieces[w.b].size;
      const arm = (sa[0] + sb[0]) ** 2 + (sa[1] + sb[1]) ** 2 + (sa[2] + sb[2]) ** 2;
      const bendFloor = moment / arm;
      const floor = rule.floor * floorScale * (pull ? Math.max(weight, bendFloor) : bendFloor);
      const s = Math.max(floor, rule.margin * marginScale * load);
      this.strength[i] = s;
      const plastic = rule.yieldMargin !== undefined && rule.bend !== undefined;
      // (una plástica cede solo por el doblez, cargue lo que cargue de tirón o empuje)
      const y = plastic ? Math.min(s * 0.9, Math.max((rule.yieldFloor ?? 0) * floorScale * bendFloor, rule.yieldMargin! * this.loadAng[i])) : BIG;
      this.yieldAt[i] = plastic ? y : Infinity;
      const o = j.slot * JOINT_FLOATS;
      data[o + J_LAM_LIN + 3] = pull ? -s : s;
      data[o + J_YIELD] = y;
      data[o + J_BREAK_BEND] = plastic ? rule.bend! : BIG;
      // (lo que miran las lecturas: World.read vigila las uniones rompibles)
      Object.assign(j as unknown as Record<string, unknown>, {
        breakForce: s,
        breakOnPull: pull,
        yieldForce: plastic ? y : Infinity,
        breakBend: plastic ? rule.bend! : Infinity,
      });
    });
    this.world.device.queue.writeBuffer(jointBuffer(this.world), 0, data.buffer, data.byteOffset, data.byteLength);
  }

  /** Saca del mundo todas las piezas, soldaduras y resortes (las uniones en un solo lote). */
  remove(): void {
    const solver = this.world.solver as unknown as { releaseJoints: (slots: ArrayLike<number>) => void };
    const release = solver.releaseJoints;
    const slots: number[] = [];
    solver.releaseJoints = (s) => slots.push(...Array.from(s));
    try {
      for (const j of this.joints) j?.remove();
      for (const j of this.springs) j.remove();
    } finally {
      solver.releaseJoints = release;
    }
    if (slots.length) release.call(solver, slots);
    for (const b of this.bodies) b?.remove();
    this.bodies.fill(null);
    this.joints.fill(null);
  }

  /** Una unión que una lectura vio rota (World.onBreak). Devuelve la soldadura, o -1 si no es de esta estructura. */
  markBroken(j: Joint): number {
    const i = this.weldOf.get(j) ?? -1;
    if (i >= 0 && this.joints[i]) {
      this.joints[i] = null;
      this.broken++;
      this.order.push(i);
      this.wake(this.welds[i].a);
      this.wake(this.welds[i].b);
    }
    return i;
  }

  /** Corta una soldadura ya (una explosión, un empujón de acero). */
  cut(i: number): boolean {
    const j = this.joints[i];
    if (!j) return false;
    j.remove();
    this.joints[i] = null;
    this.broken++;
    this.order.push(i);
    this.wake(this.welds[i].a);
    this.wake(this.welds[i].b);
    return true;
  }

  /**
   * Pone una pieza en movimiento, unos cm/s hacia abajo. El solver arranca un cuerpo más lento que 0,1 m/s desde donde
   * estaba y toma su gravedad de cómo aceleró el paso anterior: una pieza que su soldadura tenía quieta puede seguir
   * quieta en el aire cuando la soldadura se suelta. El empujoncito la hace caer, y de ahí sigue la gravedad.
   */
  wake(piece: number): void {
    const b = this.bodies[piece];
    if (!b || this.pieces[piece].fixed) return;
    b.applyImpulse([0, -this.mass[piece] * 0.15, 0]);
  }

  /** Las soldaduras que todavía tiene una pieza. */
  holding(piece: number): number[] {
    return this.weldsOf[piece].filter((i) => this.joints[i]);
  }

  /** Suelta una pieza de todas sus soldaduras. */
  release(piece: number): number {
    let n = 0;
    for (const i of this.weldsOf[piece]) if (this.cut(i)) n++;
    return n;
  }
}
