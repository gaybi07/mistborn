// El jugador contra el patio de prueba (W13): lo maneja sin teclado (player.drive) por varios recorridos y mide, cada
// cuadro, cuánto se mete la cápsula en las mallas (nunca más de 2 cm) y adónde llega cada recorrido.
// Uso: node tools/move-check.mjs   (después de npm run build). Escribe out/move/move.json.
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openLab, outDir } from './lab.mjs';

const MAX_INSIDE = 0.02;   // (m)
/** Cada recorrido: desde (x, z), con estas entradas por tramos [segundos, { x, y, jump, walk }], y qué tiene que pasar. */
const RUNS = [
  { name: 'pared', from: [-5, 37], drive: [[2.5, { y: 1 }]], expect: (r) => r.end.z > 34.4 && r.end.z < 35 },
  { name: 'escalera', from: [5, 37], drive: [[4, { y: 1, walk: true }]], expect: (r) => r.endUp > 0.9 },
  { name: 'rampa', from: [9, 40], drive: [[3, { y: 1 }]], expect: (r) => r.maxUp > 1 },
  { name: 'caja sin saltar', from: [-4, 35.5], drive: [[1.5, { y: -1 }]], expect: (r) => r.end.z < 36.75 && r.endUp < 0.1 },
  { name: 'columnas', from: [1, 37], drive: [[2, { y: 1 }]], expect: (r) => r.end.z > 31.3 },
  { name: 'salto parado', from: [0, 44], drive: [[0.05, { jump: true }], [1.5, {}]], expect: (r) => Math.abs(r.maxUp - 1) < 0.08 },
  { name: 'salto corriendo', from: [0, 50], drive: [[1.5, { y: 1 }], [0.05, { y: 1, jump: true }], [1.5, { y: 1 }]],
    expect: (r) => Math.abs(r.maxUp - 1.5) < 0.1 },
  { name: 'al azar', from: [0, 40], random: 30, expect: () => true },
];

export async function moveCheck() {
  const lab = await openLab(), results = [];
  let ok = true;
  try {
    for (const run of RUNS) {
      const page = await lab.open('?q=low&capture&debug');
      const r = await page.evaluate(async ({ run }) => {
        const { player: p, terrain } = window.game, [x0, z0] = run.from;
        p.ctl.position.set(x0, terrain.heightAt(x0, z0), z0);
        p.ctl.velocity.set(0, 0, 0);
        await window.lab.step(1 / 60, 30);   // (se apoya)
        let inside = 0, maxUp = 0, seed = 7;
        const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const legs = run.drive ?? Array.from({ length: run.random * 2 }, () => [0.5,
          { x: Math.round(rand() * 2 - 1), y: Math.round(rand() * 2 - 1), jump: rand() < 0.3, walk: rand() < 0.2 }]);
        for (const [secs, input] of legs) {
          p.drive = { x: 0, y: 0, jump: false, walk: false, ...input };
          for (let i = 0; i < Math.round(secs * 60); i++) {
            await window.lab.step(1 / 60, 1);
            inside = Math.max(inside, p.ctl.inside());
            maxUp = Math.max(maxUp, p.ctl.position.y - terrain.heightAt(p.ctl.position.x, p.ctl.position.z));
          }
        }
        const e = p.ctl.position;
        return { name: run.name, inside, maxUp, end: { x: e.x, y: e.y, z: e.z }, endUp: e.y - terrain.heightAt(e.x, e.z) };
      }, { run: { ...run, expect: undefined } });
      r.pass = r.inside <= MAX_INSIDE && run.expect(r);
      ok &&= r.pass;
      results.push(r);
      console.log(`${r.pass ? 'ok   ' : 'FALLA'} ${r.name}: adentro ${(r.inside * 100).toFixed(1)} cm, llegó a ${r.maxUp.toFixed(2)} m del suelo,`
        + ` terminó en (${r.end.x.toFixed(2)}, ${r.end.z.toFixed(2)}) a ${r.endUp.toFixed(2)} m del suelo`);
      await page.close();
    }
  } finally { await lab.close(); }
  writeFileSync(fileURLToPath(new URL('move.json', outDir('move'))), JSON.stringify(results, null, 1));
  for (const e of lab.errors) console.log(`ERROR en la página: ${e}`);
  return ok && lab.errors.length === 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await moveCheck()) ? 0 : 1);
