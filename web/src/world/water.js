// El río Kredres, como CityGround._water y shaders/water.gdshader: una cinta a lo largo del cauce, a la altura del
// agua (que baja con el río), turbia de ceniza pero visible. Oscura donde es honda y clara cerca de la orilla, espuma
// donde toca la orilla, ondas que corren río abajo y un brillo del cielo en ángulo rasante (también de noche).
// En Godot la hondura salía de la textura de profundidad de la escena; acá el fondo se conoce (ground.js), así que va
// en cada vértice y no hace falta otra pasada. Usa el material pintado para la luz, la niebla y la bruma.
import * as THREE from 'three';
import { groundHeight, RIVER, RIVER_WIDTH, WATER_LEVEL } from './ground.js';
import { createPaint } from '../paint.js';

/** Cada cuántos metros va una fila de vértices a lo largo, y cuántos vértices a lo ancho. */
const STEP = 6, ACROSS = 9;

export function createWater(scene) {
  // la línea del río cada STEP metros, con lo recorrido
  const line = [];
  let along = 0;
  for (let i = 0; i + 1 < RIVER.length; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / STEP));
    for (let k = 0; k < n; k++) line.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, along + (len * k) / n]);
    along += len;
  }
  line.push([...RIVER[RIVER.length - 1], along]);

  const half = RIVER_WIDTH / 2 + 1.5, pos = [], flow = [], depth = [], index = [];
  line.forEach(([x, z, s], i) => {
    const [px, pz] = line[Math.max(i - 1, 0)], [nx, nz] = line[Math.min(i + 1, line.length - 1)];
    const len = Math.hypot(nx - px, nz - pz), sx = -(nz - pz) / len, sz = (nx - px) / len;
    for (let j = 0; j < ACROSS; j++) {
      const t = j / (ACROSS - 1), vx = x + sx * half * (2 * t - 1), vz = z + sz * half * (2 * t - 1);
      const y = groundHeight(x, z, false) + WATER_LEVEL;   // el nivel del centro: el agua no se inclina de lado
      pos.push(vx, y, vz);
      flow.push(s, t);
      depth.push(y - groundHeight(vx, vz));
    }
    if (i) {
      for (let j = 0; j + 1 < ACROSS; j++) {
        const a = (i - 1) * ACROSS + j, b = a + 1, c = a + ACROSS, d = c + 1;
        index.push(a, b, c, b, d, c);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1));
  g.setIndex(index);

  const material = createPaint({ extra: (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFlow; attribute float aDepth; varying vec2 vFlow; varying float vDepth;')
      .replace('vMat = aMat;', 'vMat = aMat; vFlow = aFlow; vDepth = aDepth;');
    shader.fragmentShader = '#define PAINT_NORMAL wN\n' + shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFlow; varying float vDepth;')
      .replace('diffuseColor.rgb = paint(vMat, diffuseColor.rgb, vWPos, PAINT_NORMAL);', /* glsl */ `
        // vFlow.x: metros a lo largo del río; vFlow.y: 0..1 a lo ancho
        vec2 flow = vec2(vFlow.x * 0.25 - uTime * 0.35, vFlow.y * 4.0);
        float n = pNoise(flow * 2.0) * 0.6 + pNoise(flow * 6.0 + uTime * 0.2) * 0.4;
        float murk = smoothstep(0.0, 2.5, vDepth);
        vec3 col = mix(vec3(0.32, 0.36, 0.33), vec3(0.09, 0.14, 0.15), murk);
        col = mix(col, vec3(0.34, 0.33, 0.31), uAsh * 0.35 * n);
        float foam = (1.0 - smoothstep(0.0, 0.45 + n * 0.35, vDepth)) * (0.6 + 0.4 * n);
        col = mix(col, vec3(0.72, 0.7, 0.66), foam * 0.8);
        diffuseColor = vec4(pow(col * (0.85 + 0.3 * n), vec3(2.2)), mix(0.55, 0.94, murk) + foam * 0.3);   // (colores de Godot: sRGB)
        // ondas: la normal inclinada por el ruido (en el mundo: el río corre en x de la cinta, que no es x del mundo,
        // pero para la luz da igual)
        float dx = pNoise(flow * 3.0 + vec2(0.1, 0.0)) - pNoise(flow * 3.0 - vec2(0.1, 0.0));
        float dz = pNoise(flow * 3.0 + vec2(0.0, 0.1)) - pNoise(flow * 3.0 - vec2(0.0, 0.1));
        vec3 wN = normalize(vec3(-dx * 1.5, 1.0, -dz * 1.5));
        float fresnel = pow(1.0 - clamp(dot(wN, normalize(cameraPosition - vWPos)), 0.0, 1.0), 4.0);`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.26, 0.32, 0.45) * fresnel * 0.18 + vec3(0.48, 0.45, 0.4) * foam * 0.05;');
  } });
  material.transparent = true;

  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return { mesh };
}
