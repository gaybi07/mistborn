// La física de lo que se rompe: three-avbd (cuerpos rígidos en la GPU) en un dispositivo WebGPU propio, aparte del
// renderer WebGL. No dibuja nada: cada paso se leen las poses de vuelta y el juego las dibuja con sus materiales.
// Sin WebGPU (o si falla) devuelve null y el juego sigue sin destrucción (docs/migracion-web.md, sección 2).
//
// Medidas: y arriba, metros, gravedad -9,81. Las poses llegan un paso tarde (lectura asíncrona): sirven para dibujar
// escombros, no para pararse encima de algo que se mueve.

/** Por qué no hay física, si no la hay (para avisarlo). */
export let missing = '';

export async function createPhysics({ maxBodies = 8000 } = {}) {
  try {
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) { missing = 'este navegador no tiene WebGPU'; return null; }
    // (lo más que da la placa: así entran mundos grandes y las envolventes convexas chocan como tales)
    const { maxStorageBuffersPerShaderStage, maxStorageBufferBindingSize, maxBufferSize } = adapter.limits;
    const device = await adapter.requestDevice({ requiredLimits: { maxStorageBuffersPerShaderStage, maxStorageBufferBindingSize, maxBufferSize } });
    // (se baja recién acá: quien no tiene WebGPU no carga los ~300 kB del motor)
    const { World } = await import('three-avbd/world.ts');
    // (paso de 1/60 s y 12 iteraciones: con menos, las estructuras altas rebotan en sus soldaduras hasta romperlas)
    const world = await World.create({ device, maxBodies, dt: 1 / 60, iterations: 12 });
    // A lo sumo dos pasos por cuadro: un cuadro lento que debía cuatro hacía más lento el siguiente.
    world.maxSubsteps = 2;
    // Lugar para los contactos de un derrumbe desde el principio: en pie casi no hay (lo soldado no choca), y el
    // solver crecería de a duplicaciones, cada una un tirón, justo cuando todo se viene abajo.
    const solver = world.solver;
    solver.allocateContacts?.(Math.max(solver.contactCapacity, maxBodies * 40), Math.max(solver.pairCapacity ?? 0, maxBodies * 12), Math.max(solver.manifoldCapacity ?? 0, maxBodies * 8));
    world.readbackEvery = 1;
    return world;
  } catch (e) {
    missing = `WebGPU falló: ${e.message}`;
    console.warn('física:', e);
    return null;
  }
}
