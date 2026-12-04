// Cuánto cuesta cada cosa cara: el mismo cuadro con eso encendido y apagado, y la diferencia tiene que quedar bajo su
// máximo. Cada cuadro espera a la GPU (leyendo un píxel), así se mide lo que tarda de verdad y no lo que deja la
// sincronía de la pantalla. Uso: node tools/cost.mjs   (escribe out/cost.json)
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openLab, outDir } from './lab.mjs';

export const COSTS = [
  // W8: nubes, niebla, bruma y ceniza que cae
  { name: 'clima', on: '?q=high&hora=noche&niebla=mucha&clima=ceniza', off: '?q=high&niebla=ninguna&bruma=0&nubes=0', max: 1 },
  // W9: la pasada final (tono y viñeta; en alta, además el brillo)
  { name: 'pasada final en baja', on: '?q=low', off: '?q=low&post=0', max: 1 },
  { name: 'pasada final en alta', on: '?q=high', off: '?q=high&post=0', max: 1 },
];
const FRAMES = 240;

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

export async function cost() {
  const lab = await openLab({ width: 1920, height: 1080 }), out = [];
  let ok = true;
  try {
    for (const c of COSTS) {
      // alternadas dos veces, por si la GPU sube de frecuencia a mitad de camino; vale la mejor de cada una
      const runs = { on: [], off: [] };
      for (let k = 0; k < 2; k++) {
        for (const key of ['off', 'on']) {
          const page = await lab.open(`${c[key]}&capture&debug`);
          runs[key].push(await measure(page));
          await page.close();
        }
      }
      const on = Math.min(...runs.on), off = Math.min(...runs.off), extra = on - off;
      out.push({ name: c.name, on, off, cost: extra, max: c.max });
      console.log(`${c.name}: ${on.toFixed(2)} ms encendido, ${off.toFixed(2)} ms apagado: cuesta ${extra.toFixed(2)} ms (máximo ${c.max})`);
      ok &&= extra < c.max;
    }
  } finally { await lab.close(); }
  writeFileSync(fileURLToPath(new URL('cost.json', outDir('.'))), JSON.stringify(out, null, 2));
  for (const e of lab.errors) console.log(`ERROR en la página: ${e}`);
  return ok && lab.errors.length === 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await cost()) ? 0 : 1);
