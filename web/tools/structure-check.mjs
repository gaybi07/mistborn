// La demo del pórtico (?demo=muro) se derrumba siguiendo la carga: en pie no se rompe nada; después de la bala al pilar
// derecho caen ese pilar, el dintel y lo que cargaba, y el pilar izquierdo queda en pie. Sin WebGPU no hay nada que
// probar y pasa avisándolo. Uso: node tools/structure-check.mjs
import { pathToFileURL } from 'node:url';
import { openLab } from './lab.mjs';

/** Cuántas piezas de cada papel cayeron más de 30 cm, y cuántas soldaduras se rompieron, tras `n` cuadros más. */
const measure = (page, n) => page.evaluate(async (n) => {
  await window.lab.step(1 / 60, n);
  const s = window.game.demo?.structure;
  if (!s) return null;
  const fell = {};
  s.pieces.forEach((p, i) => {
    if (p.fixed) return;
    fell[p.role] ??= { n: 0, fell: 0 };
    fell[p.role].n++;
    if (p.pos[2] - s.bodies[i].position[1] > 0.3) fell[p.role].fell++;
  });
  return { armed: s.armed, broken: s.broken, fell };
}, n);

export async function structureCheck() {
  const lab = await openLab(), fails = [];
  try {
    const page = await lab.open('?q=low&demo=muro&capture&debug');
    const standing = await measure(page, 25);
    if (!standing) { console.log('estructuras: sin WebGPU en este navegador, no se prueba'); return lab.errors.length === 0; }
    const after = await measure(page, 240);
    const expect = (ok, what) => { console.log(`${ok ? 'OK   ' : 'FALLA'} ${what}`); if (!ok) fails.push(what); };
    const all = (r, role) => r.fell[role].fell === r.fell[role].n;
    expect(standing.armed && standing.broken === 0, `armada y en pie sin romperse nada (${standing.broken} rotas)`);
    expect(Object.values(standing.fell).every((r) => r.fell === 0), 'en pie, nada se cayó');
    expect(all(after, 'pier right'), `el pilar derecho cae (${after.fell['pier right'].fell}/${after.fell['pier right'].n})`);
    expect(all(after, 'lintel') && all(after, 'load'), `el dintel y su carga caen (${after.fell.lintel.fell}/${after.fell.lintel.n}, ${after.fell.load.fell}/${after.fell.load.n})`);
    expect(after.fell['pier left'].fell === 0, `el pilar izquierdo queda en pie (${after.fell['pier left'].fell} cayeron)`);
  } finally { await lab.close(); }
  for (const e of lab.errors) console.log(`ERROR en la página: ${e}`);
  return fails.length === 0 && lab.errors.length === 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await structureCheck()) ? 0 : 1);
