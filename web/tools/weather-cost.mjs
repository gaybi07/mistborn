// Cuánto cuesta el clima (W8: menos de 1 ms): el mismo cuadro con todo encendido (nubes, niebla, bruma y ceniza que
// cae) y con todo apagado. Cada cuadro espera a la GPU (leyendo un píxel), así se mide lo que tarda de verdad y no lo
// que deja la sincronía de la pantalla. Uso: node tools/weather-cost.mjs   (escribe out/weather-cost.json)
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openLab, outDir } from './lab.mjs';

const ON = '?q=high&hora=noche&niebla=mucha&clima=ceniza', OFF = '?q=high&niebla=ninguna&bruma=0&nubes=0';
const BUDGET_MS = 1, FRAMES = 240;

/** La mediana de ms por cuadro (con la espera a la GPU) en esa página. */
const measure = (page) => page.evaluate(async (n) => {
  const gl = window.game.renderer.getContext(), px = new Uint8Array(4), ms = [];
  await window.lab.step(1 / 60, 30);
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    await window.lab.step(1 / 60, 1);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ms.push(performance.now() - t0);
  }
  ms.sort((a, b) => a - b);
  return ms[n >> 1];
}, FRAMES);

export async function weatherCost() {
  const lab = await openLab({ width: 1920, height: 1080 });
  let on, off;
  try {
    // alternadas dos veces, por si la GPU sube de frecuencia a mitad de camino
    const runs = { on: [], off: [] };
    for (let k = 0; k < 2; k++) {
      for (const [key, q] of [['off', OFF], ['on', ON]]) {
        const page = await lab.open(`${q}&capture&debug`);
        runs[key].push(await measure(page));
        await page.close();
      }
    }
    on = Math.min(...runs.on); off = Math.min(...runs.off);
  } finally { await lab.close(); }
  const cost = on - off;
  writeFileSync(fileURLToPath(new URL('weather-cost.json', outDir('.'))), JSON.stringify({ on, off, cost }, null, 2));
  console.log(`clima: ${on.toFixed(2)} ms con todo, ${off.toFixed(2)} ms sin nada: cuesta ${cost.toFixed(2)} ms (máximo ${BUDGET_MS})`);
  for (const e of lab.errors) console.log(`ERROR en la página: ${e}`);
  return cost < BUDGET_MS && lab.errors.length === 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await weatherCost()) ? 0 : 1);
