// La página: arma lo que se dibuja y corre el único bucle. Cada cuadro: el reloj avanza, el mundo se mueve con su dt,
// y se dibuja. Por ahora hay cielo, sol y el suelo de Luthadel con cámara libre; lo demás se suma en las tareas
// siguientes (docs/migracion-web.md).
//   ?crater        cava un cráter de prueba en la Plaza Central (C cava donde mira la cámara)
//   ?lag=ms        gasta tantos ms por cuadro, para probar la calidad automática como en una máquina lenta
//   ?demo=cajas    500 cajas con la física de destrucción (W4)
//   ?demo=muro     un muro de piedra soldado que se derrumba siguiendo la carga (W5)
//   ?demo=materiales  una muestra de cada material pintado (W7)
import * as THREE from 'three';
import { flags } from './flags.js';
import { createClock } from './clock.js';
import { createQuality } from './quality.js';
import { createStats } from './stats.js';
import { createPhysics, missing } from './physics/physics.js';
import { createBoxes } from './demos/boxes.js';
import { createWall } from './demos/wall.js';
import { createSwatches } from './demos/swatches.js';
import { createTerrain } from './world/terrain.js';
import { createFreeCam } from './freecam.js';

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0, 6, 18);

// Cielo de Luthadel: ceniza arriba, un horizonte rojizo. Una esfera vista de adentro; el color sale del alto de la vista.
const ASH = new THREE.Color(0x5a5048), DUSK = new THREE.Color(0xb0705a);
scene.fog = new THREE.Fog(DUSK, 60, 600);
scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(1000, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: ASH }, uLow: { value: DUSK } },
    vertexShader: /* glsl */ `varying float vUp; void main() { vUp = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `varying float vUp; uniform vec3 uTop; uniform vec3 uLow; void main() { gl_FragColor = vec4(mix(uLow, uTop, smoothstep(-0.05, 0.4, vUp)), 1.0);
      #include <colorspace_fragment>
    }`,
  }),
));

const sun = new THREE.DirectionalLight(0xffd2a8, 2.2);
sun.position.set(40, 60, 20);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 200 });
scene.add(sun, new THREE.HemisphereLight(0x8a8078, 0x3a3028, 1.2));

const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x4a4038 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
// (provisorio: algo que tire sombra, hasta que haya ciudad)
const pillar = new THREE.Mesh(new THREE.BoxGeometry(2, 8, 2), new THREE.MeshLambertMaterial({ color: 0x8a7a68 }));
pillar.position.y = 4;
pillar.castShadow = true;
scene.add(pillar);

const quality = createQuality();
quality.onChange((set) => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, set.ratio) * set.scale);
  sun.shadow.mapSize.set(set.shadow, set.shadow);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  renderer.shadowMap.needsUpdate = true;
});
const stats = createStats(renderer, quality);

/** Un aviso al pie de la pantalla (por ahora: por qué no hay destrucción). */
function say(text) {
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);font:14px system-ui,sans-serif;'
    + 'color:#f0e6d8;background:rgba(0,0,0,.55);padding:6px 12px;border-radius:4px;pointer-events:none';
  document.body.appendChild(el);
}

// Las demos de la física: cada una arma lo suyo y se mueve con update(dt) y draw().
const DEMOS = { cajas: createBoxes, muro: createWall };
const makeDemo = DEMOS[flags.get('demo')];
const physics = makeDemo ? await createPhysics() : null;
const demo = physics ? makeDemo(physics, scene, camera) : flags.get('demo') === 'materiales' ? createSwatches(scene) : null;
if (makeDemo && !physics) say(`Sin destrucción: ${missing}`);
if (flags.get('demo') !== 'cajas') pillar.visible = false; // (solo las cajas lo usan)

// Sin demo, el suelo de Luthadel (W6) y la cámara libre, parada al sur de la Plaza Central mirando a Kredik Shaw.
const terrain = flags.has('demo') ? null : createTerrain(scene);
const freecam = terrain && createFreeCam(camera, renderer.domElement, terrain.heightAt);
if (terrain) {
  floor.visible = false;
  camera.position.set(0, terrain.heightAt(0, 40) + 8, 40);
  camera.lookAt(0, terrain.heightAt(0, -60), -60);
  if (flags.has('crater')) terrain.dig(0, -10, 8, 4);
  // C: un cráter donde mira la cámara (hasta 300 m)
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyC') return;
    const p = camera.position.clone(), step = camera.getWorldDirection(new THREE.Vector3());
    for (let i = 0; i < 300; i++, p.add(step)) if (p.y < terrain.heightAt(p.x, p.z)) return terrain.dig(p.x, p.z, 6, 3);
  });
}
const lag = Number(flags.get('lag')) || 0;

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = createClock();

/** Un cuadro: el mundo avanza `clock.dt` y se dibuja. */
function frame(real) {
  const t0 = performance.now();
  clock.tick(real);
  while (performance.now() - t0 < lag) { /* ?lag: una máquina lenta */ }
  if (freecam) {
    freecam.update(clock.dt);
    terrain.follow(camera.position);
  } else {
    // (las demos: la cámara gira despacio alrededor del centro)
    const a = clock.time * 0.1;
    camera.position.set(Math.sin(a) * 18, 6, Math.cos(a) * 18);
    camera.lookAt(0, 1, 0);
  }
  if (demo) { demo.update(clock.dt); demo.draw(); }
  if (clock.frame % quality.set.shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  stats(clock.real, performance.now() - t0);
  if (real == null) quality.sample(clock.real * 1000);
}

// ?capture: nadie mueve el reloj salvo window.lab.step, así una captura sale igual siempre. Con física espera cada
// lectura de la GPU antes del cuadro siguiente, para que lo dibujado sea el paso de ese cuadro.
window.lab = {
  async step(dt = 1 / 60, n = 1) {
    for (let i = 0; i < n; i++) { frame(dt); if (physics) await physics.read(); }
    if (demo) { demo.draw(); renderer.render(scene, camera); }
  },
};
if (!flags.has('capture')) renderer.setAnimationLoop(() => frame());
if (flags.has('debug')) window.game = { renderer, scene, camera, clock, quality, physics, demo, terrain };
