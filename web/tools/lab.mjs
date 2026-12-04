// Lo que comparten los chequeos: sirve dist/ y abre el juego en un navegador sin pantalla, mudo, que no toma el mouse.
// El navegador es Chrome o Edge del sistema (playwright-core no trae uno); CHROME=ruta elige otro.
//   const lab = await openLab();  const page = await lab.open('?capture&debug');  ...  await lab.close();
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const BROWSERS = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

/** Carpeta de resultados (web/out/<name>), creada si falta. */
export function outDir(name) {
  const dir = new URL(`../out/${name}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export async function openLab({ width = 1280, height = 720 } = {}) {
  if (!existsSync('dist/index.html')) throw new Error('falta dist/: correr `npm run build` antes');
  const executablePath = BROWSERS.find((p) => p && existsSync(p));
  if (!executablePath) throw new Error('no encontré Chrome ni Edge: CHROME=ruta/al/navegador');

  const server = await preview({ preview: { port: 0, open: false }, logLevel: 'silent' });
  const base = server.resolvedUrls.local[0];
  // (con la placa de video de verdad: sin esto, el modo sin pantalla dibuja por software y los tiempos no dicen nada)
  const browser = await chromium.launch({
    executablePath, headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--enable-unsafe-webgpu'],
  });
  const context = await browser.newContext({ viewport: { width, height } });
  const errors = [];

  return {
    errors,
    /** Abre el juego con esas banderas y espera a que `window.lab` exista. Junta los errores de la página. */
    async open(query = '') {
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(base + query);
      await page.waitForFunction(() => window.lab);
      return page;
    },
    /** Qué dibuja: la placa que ve el navegador (para saber si los tiempos son de GPU o de software). */
    async gpu(page) {
      return page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2'), x = gl.getExtension('WEBGL_debug_renderer_info');
        return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      });
    },
    async close() { await browser.close(); await new Promise((r) => server.httpServer.close(r)); },
  };
}
