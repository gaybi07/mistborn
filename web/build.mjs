// Arma dist/ (lo que se publica) y deja al lado los avisos de licencia de lo que va adentro.
import { build } from 'vite';
import { copyFileSync } from 'node:fs';

await build();
copyFileSync('node_modules/three/LICENSE', 'dist/LICENSE-three.txt');
