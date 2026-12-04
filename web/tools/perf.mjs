// Cuánto pide cada vista a la placa: llamadas de dibujo, triángulos, programas (shaders distintos), geometrías y
// texturas en memoria, contra el presupuesto de docs/migracion-web.md. Con el reloj a mano, así sale igual siempre.
// Uso: node tools/perf.mjs. Falla si alguna vista se pasa. Escribe out/perf.json.
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { openLab, outDir } from './lab.mjs';

/** El presupuesto en alta (sección 4 del plan). */
export const BUDGET = { calls: 200, programs: 64 };
/** Las vistas que se miden; cada tarea que suma algo pesado suma la suya (la ciudad, la plaza, una pelea...). */
export const VIEWS = [
  { name: 'inicio', query: '?q=high', steps: 60 },
  { name: 'cajas', query: '?q=high&demo=cajas', steps: 240 },
  { name: 'muro', query: '?q=high&demo=muro', steps: 300 },
  { name: 'materiales', query: '?q=high&demo=materiales', steps: 60 },
  { name: 'rio', query: '?q=high&cam=245,32,5,205,15', steps: 60 },
  { name: 'monigote', query: '?q=high&demo=monigote', steps: 400 },   // (corriendo)
];

export async function perf() {
  const lab = await openLab(), rows = [];
  try {
    for (const v of VIEWS) {
      const page = await lab.open(`${v.query}&capture&debug`);
      rows.push({ name: v.name, ...await page.evaluate(async (n) => {
        await window.lab.step(1 / 60, n);
        const { render, memory, programs } = window.game.renderer.info;
        return { calls: render.calls, triangles: render.triangles, programs: programs.length, geometries: memory.geometries, textures: memory.textures };
      }, v.steps) });
      await page.close();
    }
  } finally { await lab.close(); }
  writeFileSync(new URL('perf.json', outDir('')), JSON.stringify(rows, null, 2));
  let ok = lab.errors.length === 0;
  for (const r of rows) {
    const over = Object.keys(BUDGET).filter((k) => r[k] > BUDGET[k]);
    ok &&= over.length === 0;
    console.log(`perf ${r.name}: ${r.calls} llamadas, ${(r.triangles / 1000).toFixed(1)}k tri, ${r.programs} programas, `
      + `${r.geometries} geometrías, ${r.textures} texturas${over.length ? `  PASADO EN ${over.join(', ')}` : ''}`);
  }
  for (const e of lab.errors) console.log(`ERROR en la página: ${e}`);
  return ok;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await perf()) ? 0 : 1);
