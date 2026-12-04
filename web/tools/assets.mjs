// Prepara los modelos para la web: de los .glb de assets/ (que no se tocan) a web/public/assets/, livianos.
//   - el personaje: sin clips, reducido a unos 15 mil triángulos, textura WebP, comprimido con meshopt;
//   - los clips aparte: el mismo esqueleto sin malla, con los cuadros que sobran quitados, comprimidos igual.
// three los abre con GLTFLoader + MeshoptDecoder; los clips se atan a los huesos por nombre, así que un archivo de
// clips sirve para cualquier personaje de Meshy con el mismo esqueleto.
// Uso: node tools/assets.mjs   (npm run assets; la build lo corre siempre, tarda unos 7 s). Escribe out/assets.json.
import { mkdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { outDir } from './lab.mjs';
import { clipTable } from './clip-table.mjs';

const SRC = new URL('../../assets/meshy/', import.meta.url);
/** Los clips que usa el juego: todo nombre entre comillas de hero_clips.gd (lo que no es un clip, no coincide con ninguno). */
const USED = new Set(readFileSync(new URL('../../scripts/character/hero_clips.gd', import.meta.url), 'utf8').match(/"[^"]+"/g).map((q) => q.slice(1, -1)));
const DST = new URL('../public/assets/', import.meta.url);
const TRIANGLES = 15000, MAX_MB = 5;

/** Personajes: de dónde sale la malla y de dónde sus clips (en Godot: Art.MESHY_FLIGHT y Art.MESHY_CLIPS). */
export const CHARACTERS = [
  { name: 'vin', model: 'VinCorregida.glb', clips: ['Vin.glb', 'VinCorregida.glb'] },
];

const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const triangles = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
  .reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
/** Borra un clip con todo lo suyo (dispose() de la animación deja sus muestreadores sueltos, y prune no los quita). */
const drop = (anim) => { for (const x of [...anim.listChannels(), ...anim.listSamplers()]) x.dispose(); anim.dispose(); };
const hash = (url) => createHash('sha1').update(readFileSync(url)).digest('hex');

/** La malla sola: sin clips, reducida, WebP y meshopt. */
async function model(file) {
  const doc = await io.read(fileURLToPath(new URL(file, SRC)));
  for (const a of doc.getRoot().listAnimations()) drop(a);
  const before = triangles(doc);
  await doc.transform(
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, TRIANGLES / before), error: 0.001 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 85 }),
    prune(), dedup(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  return { doc, before, after: triangles(doc) };
}

/**
 * Los clips que usa el juego, de varios archivos en uno: el esqueleto del primero, sin malla ni texturas. Si un nombre
 * se repite, gana el primero.
 */
async function clips(files) {
  const [first, ...rest] = await Promise.all(files.map((f) => io.read(fileURLToPath(new URL(f, SRC)))));
  const root = first.getRoot();
  for (const a of root.listAnimations()) if (!USED.has(a.getName())) drop(a);
  const have = new Set(root.listAnimations().map((a) => a.getName()));
  const byName = new Map(root.listNodes().map((n) => [n.getName(), n]));
  const buffer = root.listBuffers()[0];
  for (const other of rest) {
    for (const anim of other.getRoot().listAnimations()) {
      if (have.has(anim.getName()) || !USED.has(anim.getName())) continue;
      have.add(anim.getName());
      // se copia a mano: canales y muestreadores apuntan a los huesos del mismo nombre del primero
      const copy = first.createAnimation(anim.getName());
      const acc = (a) => first.createAccessor().setType(a.getType()).setArray(a.getArray().slice()).setBuffer(buffer);
      for (const ch of anim.listChannels()) {
        const target = byName.get(ch.getTargetNode()?.getName());
        if (!target) continue;
        const s = ch.getSampler();
        const sampler = first.createAnimationSampler().setInput(acc(s.getInput())).setOutput(acc(s.getOutput())).setInterpolation(s.getInterpolation());
        copy.addSampler(sampler).addChannel(first.createAnimationChannel().setTargetNode(target).setTargetPath(ch.getTargetPath()).setSampler(sampler));
      }
    }
  }
  for (const node of root.listNodes()) node.setMesh(null).setSkin(null);
  for (const m of root.listMeshes()) m.dispose();
  for (const s of root.listSkins()) s.dispose();
  for (const t of root.listTextures()) t.dispose();
  await first.transform(resample(), prune({ keepLeaves: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  return { doc: first, count: root.listAnimations().length };
}

export async function assets() {
  await MeshoptEncoder.ready;
  clipTable();   // la tabla de clips sale del mismo hero_clips.gd
  mkdirSync(new URL('clips/', DST), { recursive: true });
  const report = [];
  let ok = true;
  for (const c of CHARACTERS) {
    const sources = [...new Set([c.model, ...c.clips])].map((f) => new URL(f, SRC));
    const before = sources.map(hash);
    const m = await model(c.model), k = await clips(c.clips);
    const modelUrl = new URL(`${c.name}.glb`, DST), clipsUrl = new URL(`clips/${c.name}.glb`, DST);
    await io.write(fileURLToPath(modelUrl), m.doc);
    await io.write(fileURLToPath(clipsUrl), k.doc);
    const mb = (u) => statSync(u).size / 2 ** 20, sizes = { model: mb(modelUrl), clips: mb(clipsUrl) };
    const untouched = sources.every((u, i) => hash(u) === before[i]);
    const pass = sizes.model + sizes.clips < MAX_MB && m.after <= TRIANGLES * 1.05 && untouched;
    console.log(`${c.name}: ${Math.round(m.before)} → ${Math.round(m.after)} triángulos; malla ${sizes.model.toFixed(2)} MB, `
      + `${k.count} clips ${sizes.clips.toFixed(2)} MB (máximo ${MAX_MB} MB entre los dos)${untouched ? '' : '; ¡SE TOCÓ UN ORIGINAL!'}`);
    report.push({ name: c.name, triangles: { before: m.before, after: m.after }, mb: sizes, clips: k.count, untouched });
    ok &&= pass;
  }
  writeFileSync(fileURLToPath(new URL('assets.json', outDir('.'))), JSON.stringify(report, null, 2));
  return ok;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit((await assets()) ? 0 : 1);
