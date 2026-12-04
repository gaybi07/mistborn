// La página: arma lo que se dibuja y corre el único bucle. Cada cuadro: el reloj avanza, el mundo se mueve con su dt,
// y se dibuja. Por ahora (W1) hay cielo, sol y un piso; lo demás se suma en las tareas siguientes (docs/migracion-web.md).
import * as THREE from 'three';
import { flags } from './flags.js';
import { createClock } from './clock.js';

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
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
scene.add(sun, new THREE.HemisphereLight(0x8a8078, 0x3a3028, 1.2));

const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x4a4038 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = createClock();

/** Un cuadro: el mundo avanza `clock.dt` y se dibuja. */
function frame(real) {
  clock.tick(real);
  // (provisorio, hasta que haya jugador: la cámara gira despacio alrededor del centro)
  const a = clock.time * 0.1;
  camera.position.set(Math.sin(a) * 18, 6, Math.cos(a) * 18);
  camera.lookAt(0, 1, 0);
  renderer.render(scene, camera);
}

// ?capture: nadie mueve el reloj salvo window.lab.step, así una captura sale igual siempre.
window.lab = { step: (dt = 1 / 60, n = 1) => { for (let i = 0; i < n; i++) frame(dt); } };
if (!flags.has('capture')) renderer.setAnimationLoop(() => frame());
if (flags.has('debug')) window.game = { renderer, scene, camera, clock };
