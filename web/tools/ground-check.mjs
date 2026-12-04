// La altura del suelo portada (src/world/ground.js) contra la de Godot en 400 puntos (tools/fixtures/ground.json, sacado
// de CityPlan.ground + river_bed sin el foso de ceniza). Uso: node tools/ground-check.mjs
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { groundHeight } from '../src/world/ground.js';

export async function groundCheck() {
  const ref = JSON.parse(readFileSync(new URL('./fixtures/ground.json', import.meta.url), 'utf8'));
  let worst = 0, at = null;
  for (const [x, z, h] of ref) {
    const e = Math.abs(groundHeight(x, z) - h);
    if (e > worst) { worst = e; at = [x, z]; }
  }
  console.log(`suelo: ${ref.length} puntos, error máximo ${worst.toFixed(4)} m en ${at}`);
  return worst < 0.01;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await groundCheck()) ? 0 : 1);
