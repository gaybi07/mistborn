# three-avbd, copiado

- Fuente: https://github.com/sbobyn/three-avbd, commit `a1a6557eb4e077e91848427ef5471f05d2c1fae3` (2026-12-03,
  `package.json` dice 0.4.0; en npm la última es 0.3.0, por eso se copia y no se instala).
- Copiado: solo lo que alcanzan `src/lib/index.ts` y `src/lib/advanced.ts` (78 archivos de `src/lib`, `src/core`,
  `src/avbd3d` y `src/queries/snapshot`), más `LICENSE`, `THIRD_PARTY_NOTICES.md` y `README.md`. Sin cambios.
- MIT, © 2026 Steven Bobyn. Terceros (avbd-demo2d/3d, MIT © Chris Giles; box2d-lite, MIT © Erin Catto; three.js, MIT)
  en `THIRD_PARTY_NOTICES.md`. `build.mjs` pone las dos licencias al lado de `dist/index.html`.
- Se importa por alias de Vite (`vite.config.mjs`): `three-avbd/…` es `src/lib/…`. `three/webgpu` va a
  `src/physics/webgpu-shim.js`: la física corre en un dispositivo WebGPU propio, sin renderer, y lo único que usaría de
  three/webgpu es el atributo para compartir el buffer con un renderer WebGPU (como hace Small Magic).
- Para actualizar: copiar de nuevo el cierre de imports de esas dos entradas y cambiar el commit acá.
