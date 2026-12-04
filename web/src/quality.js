// Cuánto de Luthadel se le da a cada máquina (la idea es la de Small Magic: tres niveles y uno automático).
//
// Cada nivel es una tabla de perillas; cada sistema lee las suyas de `quality.set` y se rearma con `onChange`.
// Las tareas que vienen suman perillas acá (NPC animados, casas despiertas, partículas...).
//
// Cuál es: `?q=low|medium|high` en la dirección gana; si no, lo que diga Opciones (guardado); si Opciones dice `auto`,
// el juego lo busca solo: arranca en el último que encontró (o en alta), cronometra unos cuadros y baja un nivel
// mientras sean lentos. Lo que encuentra queda guardado para la próxima visita.
// `?qv=nombre:valor,nombre:valor` pisa perillas sueltas para probar (`?qv=scale:0.5,shadow:512`).
import { flags } from './flags.js';

const SETS = {
  // ratio: tope de píxeles de imagen por píxel de pantalla; scale: de eso, cuánto se dibuja (el resto se estira);
  // shadow: lado del mapa de sombras del sol; shadowEvery: se rehace cada tantos cuadros; bloom: brillo (post.js).
  high: { ratio: 1.5, scale: 1, shadow: 4096, shadowEvery: 1, bloom: 1 },
  medium: { ratio: 1, scale: 1, shadow: 2048, shadowEvery: 2, bloom: 1 },
  low: { ratio: 1, scale: 0.75, shadow: 1024, shadowEvery: 3, bloom: 0 },
};
export const GRADES = ['high', 'medium', 'low'];

// Auto: se descartan los primeros cuadros (compilan shaders), se miden SAMPLE y si la mediana pasa de SLOW_MS se baja.
const WARMUP = 30, SAMPLE = 60, SLOW_MS = 1000 / 50;
const KEY_WANTED = 'mistborn.quality', KEY_FOUND = 'mistborn.quality.found';

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento: no se guarda */ } };

export function createQuality() {
  const asked = SETS[flags.get('q')] ? flags.get('q') : null;
  const listeners = [];
  const q = {
    /** 'auto' o un nivel: lo que dice Opciones. */
    wanted: SETS[read(KEY_WANTED)] ? read(KEY_WANTED) : 'auto',
    /** Las perillas en uso, con su `name`. */
    set: null,
    /** Si el juego todavía lo está buscando solo. */
    searching: false,
  };

  const apply = (name) => {
    q.set = { name, ...SETS[name] };
    for (const pair of (flags.get('qv') ?? '').split(',')) {
      const [k, v] = pair.split(':');
      if (k in SETS.high && Number.isFinite(Number(v))) { q.set[k] = Number(v); q.set.name = `${name}*`; }
    }
    for (const f of listeners) f(q.set);
  };

  let times = [];
  const search = () => { q.searching = !asked && !flags.has('qv') && q.wanted === 'auto'; times = []; };

  /** Lo llama cada sistema que depende de una perilla; se llama ya con lo actual. */
  q.onChange = (f) => { listeners.push(f); if (q.set) f(q.set); };

  /** Opciones: 'auto' o un nivel. */
  q.choose = (wanted) => {
    q.wanted = SETS[wanted] ? wanted : 'auto';
    write(KEY_WANTED, q.wanted);
    apply(asked ?? (q.wanted === 'auto' ? 'high' : q.wanted));
    search();
  };

  /** Cada cuadro, cuánto tardó (ms): en auto, baja un nivel mientras la mediana sea lenta. */
  q.sample = (ms) => {
    if (!q.searching) return;
    // (pestaña escondida: el navegador frena los cuadros y no dicen nada de la máquina)
    if (document.hidden) { times = []; return; }
    times.push(ms);
    if (times.length < WARMUP + SAMPLE) return;
    const sorted = times.slice(WARMUP).sort((a, b) => a - b), median = sorted[sorted.length >> 1];
    const i = GRADES.indexOf(q.set.name);
    if (median > SLOW_MS && i < GRADES.length - 1) { apply(GRADES[i + 1]); times = []; return; }
    q.searching = false;
    write(KEY_FOUND, q.set.name);
  };

  const found = read(KEY_FOUND);
  apply(asked ?? (q.wanted !== 'auto' ? q.wanted : SETS[found] ? found : 'high'));
  search();
  return q;
}
