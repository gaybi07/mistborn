// La tabla de clips de los héroes para la web, sacada de Godot: qué clip usa cada estado, su tramo y su cuadro fijo
// (scripts/character/hero_clips.gd), y las zancadas, los clips que se repiten y los tiempos de mezcla
// y el apoyo de los pies (scripts/character/model_rig.gd). Así un cambio en Godot llega solo: la corre tools/assets.mjs (y con él la build).
// Uso: node tools/clip-table.mjs   (escribe src/character/hero-clips.json)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GD = new URL('../../scripts/character/', import.meta.url);
const OUT = new URL('../src/character/hero-clips.json', import.meta.url);
/** Los tiempos de model_rig.gd que usa la web. */
const NUMBERS = ['LOCO_BLEND', 'FADE_ATTACK', 'FADE_ONESHOT', 'FADE_EXIT', 'LAND_FADE', 'JUMP_CUT', 'LAND_CUT',
  'MAX_ONESHOT_SPEED', 'SPRINT_SPEED', 'GROUND_FLOAT', 'FLOAT_FROM', 'MOVE_LOW_RISE', 'FOOT_REACH'];

/** Un `const NOMBRE := {...}` o `[...]` de GDScript como valor de JS (estas tablas son JSON con comentarios). */
function constant(src, name) {
  const at = src.search(new RegExp(`^const ${name}\\s*:=\\s*[[{]`, 'm'));
  if (at < 0) throw new Error(`no está const ${name}`);
  let depth = 0, inString = false, body = '';
  for (let i = src.indexOf(':=', at) + 2; i < src.length; i++) {
    const c = src[i];
    if (!inString && c === '#') { i = src.indexOf('\n', i) - 1; continue; }   // comentario hasta el fin de la línea
    if (c === '"') inString = !inString;
    if (!inString && (c === '{' || c === '[')) depth++;
    body += c;
    if (!inString && (c === '}' || c === ']') && --depth === 0) break;
  }
  return JSON.parse(body.replace(/,(\s*[}\]])/g, '$1'));   // sin la coma final
}

const number = (src, name) => {
  const m = src.match(new RegExp(`^const ${name}\\s*:=\\s*([\\d.]+)`, 'm'));
  if (!m) throw new Error(`no está const ${name}`);
  return Number(m[1]);
};

export function clipTable() {
  const hero = readFileSync(new URL('hero_clips.gd', GD), 'utf8'), rig = readFileSync(new URL('model_rig.gd', GD), 'utf8');
  // estado -> clip: el primer candidato de cada lista (en Godot, el primero que el modelo tiene)
  const first = (dict) => Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, v[0]]));
  const table = {
    states: { ...first(constant(hero, 'STATES')), ...first(constant(hero, 'STANCES')), ...first(constant(hero, 'FISTS')),
      ...first(constant(hero, 'TOP_SPEED')), ...first(constant(hero, 'HITS')) },
    cuts: { ...constant(hero, 'CUTS'), ...constant(hero, 'HIT_CUTS') },
    holds: constant(hero, 'HOLDS'),
    looping: constant(rig, 'LOOPING'),
    locomotion: constant(rig, 'LOCOMOTION'),
    ikOff: constant(rig, 'IK_OFF'),
    ikMoving: constant(rig, 'IK_MOVING'),
    strideSpeed: constant(rig, 'STRIDE_SPEED'),
    animStride: constant(rig, 'ANIM_STRIDE'),
    ...Object.fromEntries(NUMBERS.map((n) => [n, number(rig, n)])),
  };
  writeFileSync(OUT, `${JSON.stringify(table, null, 1)}\n`);
  return table;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t = clipTable();
  console.log(`${fileURLToPath(OUT)}: ${Object.keys(t.states).length} estados, ${Object.keys(t.cuts).length} tramos`);
}
