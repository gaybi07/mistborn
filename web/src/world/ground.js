// La altura del suelo de Luthadel, portada de scripts/world/city_plan.gd (ground + river_bed): la ciudad sube despacio
// hacia el norte y al alejarse del río, los terrenos de los edificios grandes, las plazas y la colina quedan llanos, y
// el río tiene su cauce. Mismas coordenadas que Godot (x, z; el norte es -z; el origen en la Plaza Central).
// tools/ground-check.mjs la compara con valores sacados de Godot (tools/fixtures/ground.json).

export const RIVER = [
  [178, -538], [225, -417], [292, -335], [339, -246], [364, -146], [353, -82], [292, -39], [225, 11], [182, 71],
  [171, 128], [203, 178], [260, 225], [314, 275], [371, 324], [428, 431], [485, 602],
];
export const RIVER_WIDTH = 30, RIVER_DEPTH = 3;
/** El agua queda tanto por debajo del suelo de la orilla (CityPlan.WATER_LEVEL). */
export const WATER_LEVEL = -1;
// La muralla (CityPlan.WALL), en orden.
const WALL = [
  [-4, -473], [107, -454], [193, -406], [257, -335], [301, -250], [344, -111], [351, 32], [351, 160], [353, 267],
  [328, 346], [221, 397], [103, 435], [-164, 421], [-264, 349], [-329, 253], [-360, 146], [-369, 46], [-367, -168],
  [-337, -264], [-275, -357], [-185, -421], [-93, -460],
];
const NORTH_RISE = 14, BANK_RISE = 3;

const smoothstep = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

function distToRiver(x, z) {
  let best = Infinity;
  for (let i = 0; i + 1 < RIVER.length; i++) {
    const [ax, az] = RIVER[i], abx = RIVER[i + 1][0] - ax, abz = RIVER[i + 1][1] - az;
    const t = Math.min(Math.max(((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz), 0), 1);
    const dx = x - ax - abx * t, dz = z - az - abz * t;
    best = Math.min(best, dx * dx + dz * dz);
  }
  return Math.sqrt(best);
}

const rawGround = (z, river) => NORTH_RISE * (1 - smoothstep(-460, 420, z)) + BANK_RISE * smoothstep(20, 140, river);

// Los llanos: [x, z, medio ancho, medio fondo, ángulo, margen de transición, altura] (CityPlan._make_flats).
const FLATS = [
  [-4, -328, 152 + 12, 104 + 12, 0, 40],      // la colina de Kredik Shaw
  [-580, 330, 145, 145, 0, 40],               // el campamento del foso de ceniza
  [0, 0, 46, 46, 0, 20],                      // la Plaza Central
  [70, -165, 25, 25, 0, 20],                  // el mercado
  [-110, -93, 30, 30, 0, 20],                 // la asamblea
  [166, -208, 14, 14, 0, 20],                 // el ministerio
  [-60, 189.5, 14, 18, 0, 20],                // el taller de Clubs
  ...[[-150, -158, 46, 40, 0], [-60, -175, 45, 35, 0.3],                                         // mansiones
    [-267, -150, 120, 90, 0], [205, -295, 80, 80, 0.1], [90, 335, 110, 85, 0],                   // cuarteles
    [-222, -280, 112, 128, 0]]                                                                   // Venture
    .map(([x, z, w, d, a]) => [x, z, w / 2 + 5, d / 2 + 5, a, 20]),
].map((f) => [...f, rawGround(f[1], distToRiver(f[0], f[1]))]);

/** La altura del suelo en (x, z), con el cauce del río (sin él: `river` = false, CityPlan.ground). */
export function groundHeight(x, z, river = true) {
  // shortcut: sin el foso de ceniza (AshPit.depth: terrazas, rampas y picos con ruido de Godot), al oeste fuera de la
  // muralla; portarlo cuando se juegue ahí.
  const d = distToRiver(x, z), half = RIVER_WIDTH / 2;
  let h = rawGround(z, d);
  for (const [cx, cz, hw, hd, a, margin, height] of FLATS) {
    const reach = Math.max(hw, hd) * 1.42 + margin, dx = x - cx, dz = z - cz;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue; // lejos: no cambia nada
    const c = Math.cos(-a), s = Math.sin(-a), lx = dx * c - dz * s, lz = dx * s + dz * c;
    const out = Math.hypot(Math.max(Math.abs(lx) - hw, 0), Math.max(Math.abs(lz) - hd, 0));
    if (out < margin) h += (height - h) * (1 - smoothstep(0, margin, out));
  }
  if (!river) return h;
  if (d <= half) h -= RIVER_DEPTH;
  else if (d < half + 3) h -= RIVER_DEPTH * (1 - (d - half) / 3);
  return h;
}

/** Si (x, z) queda dentro de la muralla (CityPlan.inside sin margen). */
export function insideWall(x, z) {
  let inside = false;
  for (let i = 0, j = WALL.length - 1; i < WALL.length; j = i++) {
    const [xi, zi] = WALL[i], [xj, zj] = WALL[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
