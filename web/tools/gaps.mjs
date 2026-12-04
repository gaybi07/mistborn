// Juega en tiempo real unos segundos y cuenta los cuadros lentos (más de 30 ms) y los errores de la página.
// Uso: node tools/gaps.mjs [segundos=8] [calidad=high] [más banderas, p. ej. demo=cajas]. Falla si la página da errores; los cuadros lentos se informan.
// Los tiempos solo valen si la placa es la de verdad: el informe dice cuál dibujó.
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { openLab, outDir } from './lab.mjs';

const SLOW = 30;

export async function gaps(seconds = 8, grade = 'high', extra = '') {
  const lab = await openLab();
  let report;
  try {
    const page = await lab.open(`?q=${grade}&debug${extra ? `&${extra}` : ''}`);
    const times = await page.evaluate((ms) => new Promise((done) => {
      const out = [];
      let last = performance.now();
      const end = last + ms;
      const tick = (now) => { out.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else done(out); };
      requestAnimationFrame(tick);
    }), seconds * 1000);
    times.shift(); // (el primero arranca a mitad de cuadro)
    const sorted = [...times].sort((a, b) => a - b), at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
    const slow = times.map((t, i) => ({ frame: i + 1, ms: +t.toFixed(1) })).filter((f) => f.ms > SLOW);
    report = {
      gpu: await lab.gpu(page), grade, seconds, frames: times.length,
      median: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), max: +sorted.at(-1).toFixed(1), slow, errors: lab.errors,
    };
  } finally { await lab.close(); }
  writeFileSync(new URL('gaps.json', outDir('')), JSON.stringify(report, null, 2));
  console.log(`gaps (${report.gpu}, ${grade}${extra ? `, ${extra}` : ''}): ${report.frames} cuadros en ${seconds} s, mediana ${report.median} ms, `
    + `p95 ${report.p95} ms, máx ${report.max} ms, ${report.slow.length} de más de ${SLOW} ms`);
  for (const e of report.errors) console.log(`ERROR en la página: ${e}`);
  return report.errors.length === 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit((await gaps(Number(process.argv[2]) || 8, process.argv[3] ?? 'high', process.argv[4] ?? '')) ? 0 : 1);
}
