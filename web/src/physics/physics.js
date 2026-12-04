// La física de lo que se rompe: three-avbd (cuerpos rígidos en la GPU) en un dispositivo WebGPU propio, aparte del
// renderer WebGL. No dibuja nada: cada paso se leen las poses de vuelta y el juego las dibuja con sus materiales.
// Sin WebGPU (o si falla) devuelve null y el juego sigue sin destrucción (docs/migracion-web.md, sección 2).
//
// Medidas: y arriba, metros, gravedad -9,81. Las poses llegan un paso tarde (lectura asíncrona): sirven para dibujar
// escombros, no para pararse encima de algo que se mueve.

/** Por qué no hay física, si no la hay (para avisarlo). */
export let missing = '';

export async function createPhysics({ maxBodies = 20000 } = {}) {
  try {
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) { missing = 'este navegador no tiene WebGPU'; return null; }
    // (lo más que da la placa: así entran mundos grandes y las envolventes convexas chocan como tales)
    const { maxStorageBuffersPerShaderStage, maxStorageBufferBindingSize, maxBufferSize } = adapter.limits;
    const device = await adapter.requestDevice({ requiredLimits: { maxStorageBuffersPerShaderStage, maxStorageBufferBindingSize, maxBufferSize } });
    // (se baja recién acá: quien no tiene WebGPU no carga los ~300 kB del motor)
    const { World } = await import('three-avbd/world.ts');
    const world = await World.create({ device, maxBodies });
    world.readbackEvery = 1;
    return world;
  } catch (e) {
    missing = `WebGPU falló: ${e.message}`;
    console.warn('física:', e);
    return null;
  }
}
