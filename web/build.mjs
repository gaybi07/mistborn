// Arma dist/ (lo que se publica) y deja al lado los avisos de licencia de lo que va adentro.
import { build } from 'vite';
import { copyFileSync } from 'node:fs';
import { assets } from './tools/assets.mjs';

// los modelos primero: van en public/, que Vite copia a dist/
if (!(await assets())) process.exit(1);
await build();
copyFileSync('node_modules/three/LICENSE', 'dist/LICENSE-three.txt');
copyFileSync('vendor/three-avbd/LICENSE', 'dist/LICENSE-three-avbd.txt');
copyFileSync('vendor/three-avbd/THIRD_PARTY_NOTICES.md', 'dist/THIRD_PARTY_NOTICES-three-avbd.md');
