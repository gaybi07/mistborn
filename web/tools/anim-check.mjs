// Mide las animaciones de Vin en el recorrido de ?demo=vin (quieta, camina, corre, salta, frena, salta parada), con los
// mismos criterios que tools/anim_check de Godot:
//   - saltos de pose (saltos.py): a 30 cuadros por segundo, ningún hueso de los que se ven (cabeza, manos, pies,
//     cadera) a más de 1,2 m/s y a más de 2,2 veces la mediana de los 3 cuadros de cada lado: una mezcla cortada;
//   - pies (feet_check.gd): la suela del pie más bajo a ±2 cm del piso (mediana) y, andando, el pie apoyado (suela a
//     menos de 4 cm) patina menos de 0,3 m/s (mediana; Vin avanza de verdad, así que el apoyado debería estar quieto).
// Lo que Godot tampoco cumple (feet_check.gd con Vin, 4/12/2026) vale si queda como en Godot: quieta la suela da -2,1 cm
// (es el tobillo: cuenta como apoyado) y corriendo el clip Running patina 0,93 m/s con la suela a +2,3 cm.
// Además arma una hoja de cuadros de las transiciones (out/anim/vin.png) para mirarlas.
// Uso: node tools/anim-check.mjs   (escribe out/anim/vin.json y vin.png)
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { openLab, outDir } from './lab.mjs';

const FPS = 60, BONES = ['Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Hips'];
/** Tramos parejos del recorrido (s) para los pies: [nombre, desde, hasta]. */
const STEADY = [['quieta', 0.5, 2], ['caminar', 3.2, 5], ['correr', 6, 8], ['correr de nuevo', 9.6, 11], ['caminar de nuevo', 12, 14], ['quieta de nuevo', 15, 16]];
/** Filas de la hoja: [nombre, desde, hasta]; 8 cuadros cada una. */
const SHEET = [['quieta a caminar', 1.9, 2.6], ['caminar a correr', 4.9, 5.6], ['salto corriendo', 7.95, 9.3], ['correr a caminar', 10.95, 11.6], ['caminar a quieta', 13.9, 14.6], ['salto parada', 15.95, 17.7]];
const PER_ROW = 8, TILE = [200, 300];
/** feet_check.gd en Godot: estado -> [suela (m), patina (m/s)]. */
const GODOT = { idle: [-0.021, null], walk: [-0.001, 0.02], run: [0.023, 0.93] };

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] ?? 0; };

export async function animCheck() {
  const lab = await openLab({ width: 640, height: 480 }), dir = outDir('anim');
  let ok = true;
  try {
    const page = await lab.open('?q=high&demo=vin&capture&debug');
    const length = await page.evaluate(() => window.game.demo.length);
    // todos los cuadros, y de paso las fotos de la hoja
    const want = SHEET.flatMap(([, a, b]) => Array.from({ length: PER_ROW }, (_, i) => Math.round((a + ((b - a) * i) / (PER_ROW - 1)) * FPS)));
    const frames = [], shots = new Map();
    for (let f = 1; f <= length * FPS; f++) {
      frames.push(await page.evaluate(async () => { await window.lab.step(1 / 60, 1); return window.game.demo.probe(); }));
      if (want.includes(f) && !shots.has(f)) shots.set(f, await page.screenshot({ clip: { x: 320 - TILE[0] / 2, y: 90, width: TILE[0], height: TILE[1] } }));
    }

    // saltos de pose, a 30 cuadros por segundo y respecto del cuerpo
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

    // pies
    const feet = STEADY.map(([name, a, b]) => {
      const part = frames.filter((fr) => fr.t >= a && fr.t < b);
      const soles = [], slides = [];
      part.forEach((fr, i) => {
        const low = fr.bones.LeftFoot[1] < fr.bones.RightFoot[1] ? 'LeftFoot' : 'RightFoot', h = fr.bones[low][1] - fr.ankle;
        soles.push(h);
        if (i && h < 0.04 && fr.speed > 0) {
          const p = fr.bones[low], q = part[i - 1].bones[low];
          slides.push(Math.hypot(p[0] - q[0], p[2] - q[2]) * FPS);
        }
      });
      return { name, state: part.at(-1).state, speed: +part.at(-1).speed.toFixed(1), sole: +median(soles).toFixed(3),
        slide: slides.length ? +median(slides).toFixed(2) : null };
    });

    const transitions = frames.filter((fr, i) => !i || fr.state !== frames[i - 1].state).map((fr) => `${fr.t.toFixed(2)} ${fr.state}`);
    console.log(`transiciones: ${transitions.join(', ')}`);
    for (const j of jumps) console.log(`SALTO ${j.t} s (${j.state}): ${j.bone} a ${j.speed} m/s, vecinos ~${j.near}`);
    console.log(`saltos de pose: ${jumps.length}`);
    for (const f of feet) {
      const [sole, slide] = GODOT[f.state] ?? [0, 0];
      const soleOk = Math.abs(f.sole) <= 0.02 || Math.abs(f.sole - sole) <= 0.01;
      const slideOk = f.slide == null || f.slide < 0.3 || f.slide <= slide + 0.1;
      const good = soleOk && slideOk, asGodot = good && (Math.abs(f.sole) > 0.02 || (f.slide ?? 0) >= 0.3);
      console.log(`${good ? (asGodot ? 'ok (como en Godot)' : 'ok   ') : 'MAL  '} ${f.name} (${f.state}, ${f.speed} m/s): suela ${(f.sole * 100).toFixed(1)} cm`
        + `${f.slide == null ? '' : `, el pie apoyado patina ${f.slide} m/s`}`);
      ok &&= good;
    }
    ok &&= jumps.length === 0;
    writeFileSync(fileURLToPath(new URL('vin.json', dir)), JSON.stringify({ transitions, jumps, feet }, null, 2));

    // la hoja: una fila por transición
    const tiles = [];
    SHEET.forEach((_, r) => want.slice(r * PER_ROW, (r + 1) * PER_ROW).forEach((f, c) => {
      tiles.push({ input: shots.get(f), left: c * TILE[0], top: r * TILE[1] });
    }));
    await sharp({ create: { width: TILE[0] * PER_ROW, height: TILE[1] * SHEET.length, channels: 3, background: '#000' } })
      .composite(tiles).png().toFile(fileURLToPath(new URL('vin.png', dir)));
    console.log(`hoja: out/anim/vin.png (filas: ${SHEET.map((s) => s[0]).join(', ')})`);
  } finally { await lab.close(); }
  for (const e of lab.errors) console.log(`ERROR en la página: ${e}`);
  return ok && lab.errors.length === 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await animCheck()) ? 0 : 1);
