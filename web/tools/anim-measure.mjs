// Las medidas de animación que comparten anim-check (la demo del monigote) y move-check (el jugador).
// Saltos de pose (saltos.py de tools/anim_check en Godot): a 30 cuadros por segundo y respecto del cuerpo, ningún hueso
// de los que se ven (cabeza, manos, pies, cadera) a más de 1,2 m/s y a más de 2,2 veces la mediana de los 3 cuadros de
// cada lado: una mezcla cortada o una pose que salta.
// Cada cuadro: { t, state, body: [x, y, z], bones: { Head: [x, y, z], ... } } a 60 por segundo.
export const BONES = ['Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Hips'];

export const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };

/** Los saltos de pose de una tira de cuadros: [{ t, state, bone, speed, near }]. */
export function poseJumps(frames) {
  const at30 = frames.filter((_, i) => i % 2 === 1);
  const rel = (fr, b) => fr.bones[b].map((v, k) => v - fr.body[k]);
  const speeds = at30.map((fr, i) => {
    if (!i) return { max: 0, bone: '' };
    let max = 0, bone = '';
    for (const b of BONES) {
      const p = rel(fr, b), q = rel(at30[i - 1], b), v = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 30;
      if (v > max) { max = v; bone = b; }
    }
    return { max, bone };
  });
  const jumps = [];
  speeds.forEach((s, i) => {
    const near = [...speeds.slice(Math.max(1, i - 3), i), ...speeds.slice(i + 1, i + 4)].map((x) => x.max);
    const med = median(near);
    if (i > 3 && s.max > 1.2 && s.max > 2.2 * med) jumps.push({ t: +at30[i].t.toFixed(2), state: at30[i].state, bone: s.bone, speed: +s.max.toFixed(1), near: +med.toFixed(1) });
  });

  return jumps;
}
