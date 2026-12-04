// Hora, clima y niebla, como scripts/world/weather.gd: ponen los colores del cielo, el sol (o la luna), la luz de
// ambiente, la niebla de distancia, la ceniza o la lluvia que cae, la ceniza posada y la bruma negra.
//   ?hora=dia|noche  ?clima=despejado|lluvia|ceniza  ?niebla=ninguna|poca|mucha  ?bruma=0
//   T cambia la hora, Y el clima, U la niebla (en Godot eran Ctrl+F3/F4/F5; acá Ctrl+F5 recarga la página).
// La niebla y la bruma las dibuja el material pintado (paint.js); lo demás usa la niebla común de three.
import * as THREE from 'three';
import { flags } from '../flags.js';
import { paint } from '../paint.js';

const WEATHERS = ['despejado', 'lluvia', 'ceniza'], FOGS = ['ninguna', 'poca', 'mucha'];
const DRAW_FAR = 250;
const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b);

/** A qué distancia (m) se ve a una persona a simple vista (Art.sight_range). */
export function sightRange({ day, weather, fog }) {
  return (day ? 38 : 16) * { ninguna: 2.2, poca: 1.6, mucha: 0.65 }[fog] * ({ lluvia: 0.75, ceniza: 0.7 }[weather] ?? 1);
}

export function createWeather({ scene, sun, ambient, sky, renderer }) {
  const state = {
    day: flags.get('hora') !== 'noche',
    weather: WEATHERS.includes(flags.get('clima')) ? flags.get('clima') : 'despejado',
    fog: FOGS.includes(flags.get('niebla')) ? flags.get('niebla') : 'poca',
    mist: flags.get('bruma') !== '0',
  };
  scene.fog = new THREE.FogExp2(0, 0);
  const ash = createFall({ count: 5000, box: [48, 20, 48], speed: [0.6, -0.7, 0.2], size: 0.14, maxPx: 6, color: srgb(0.22, 0.21, 0.2), alpha: 0.9, flutter: 1 });
  const rain = createFall({ count: 5000, box: [56, 28, 56], speed: [0.8, -25, 0.4], size: 0.7, maxPx: 48, color: srgb(0.72, 0.77, 0.88), alpha: 0.32, streak: 1 });
  scene.add(ash.points, rain.points);
  const sunDir = new THREE.Vector3();

  function apply() {
    const { day } = state, rainy = state.weather === 'lluvia', ashy = state.weather === 'ceniza';
    const noFog = state.fog === 'ninguna', fogMult = noFog ? 0 : state.fog === 'poca' ? 0.45 : 1.5;
    const u = sky.uniforms;
    // [arriba, horizonte, suelo, nubes, borde de las nubes, cobertura, estrellas, disco, tamaño del disco]
    const s = day
      ? [srgb(0.17, 0.16, 0.17), srgb(0.5, 0.31, 0.27), srgb(0.13, 0.12, 0.12), srgb(0.19, 0.17, 0.17), srgb(0.7, 0.4, 0.32), 0.74, 0, srgb(0.75, 0.16, 0.07), 0.06]
      : [srgb(0.02, 0.025, 0.045), srgb(0.15, 0.14, 0.16), srgb(0.02, 0.02, 0.03), srgb(0.045, 0.045, 0.055), srgb(0.32, 0.37, 0.5), 0.55, 0.55, srgb(0.82, 0.88, 1), 0.012];
    let fogLight = day ? srgb(0.47, 0.43, 0.42) : srgb(0.26, 0.28, 0.35), sunEnergy = day ? 1.7 : 0.55, ambientEnergy = day ? 1.1 : 0.5;
    if (rainy) {
      const dark = day ? 0.35 : 0;
      s[0].lerp(srgb(0.12, 0.13, 0.15).multiplyScalar(1 + dark), 0.6);
      s[1].lerp(srgb(0.25, 0.27, 0.3), 0.6);
      s[3].lerp(srgb(0.08, 0.085, 0.1).multiplyScalar(1 + 2 * dark), 0.7);
      s[5] = 0.95; s[6] = 0;
      ambientEnergy *= 0.75; sunEnergy *= 0.45;
      fogLight.lerp(srgb(0.45, 0.5, 0.58), 0.5);
    } else if (ashy) {
      s[0].lerp(srgb(0.2, 0.17, 0.15), 0.5);
      s[1].lerp(srgb(0.38, 0.32, 0.28), 0.5);
      s[3].lerp(srgb(0.22, 0.19, 0.17), day ? 0.5 : 0.25);
      s[5] = 0.85; s[6] = 0.1;
      sunEnergy *= 0.7;
      fogLight.lerp(srgb(0.5, 0.45, 0.4), 0.6);
    }
    ['uTop', 'uHorizon', 'uGround', 'uCloud', 'uCloudLight'].forEach((k, i) => u[k].value.copy(s[i]));
    u.uCover.value = s[5]; u.uStars.value = s[6]; u.uDisc.value.copy(s[7]); u.uDiscSize.value = s[8];
    u.uDiscEnergy.value = day ? 3 : 5;
    u.uHaze.value = Math.min((noFog ? 0.05 : state.fog === 'poca' ? 0.35 : 0.7) + (rainy || ashy ? 0.15 : 0), 1);

    // el sol (o la luna): rotación de Godot (grados, YXZ); la luz va hacia -z de esa rotación
    const [pitch, yaw] = day ? [-22, -40] : [-26, 30];
    sunDir.set(0, 0, 1).applyEuler(new THREE.Euler(THREE.MathUtils.degToRad(pitch), THREE.MathUtils.degToRad(yaw), 0, 'YXZ'));
    u.uSunDir.value.copy(sunDir);
    sun.color.copy(day ? srgb(0.95, 0.74, 0.64) : srgb(0.62, 0.7, 0.92));
    sun.intensity = sunEnergy * 1.5;
    renderer.toneMappingExposure = day ? 1.1 : 1;
    ambient.color.copy(day ? srgb(0.5, 0.46, 0.45) : srgb(0.62, 0.48, 0.42)).lerp(s[1], 0.4);
    ambient.groundColor.copy(ambient.color).multiplyScalar(0.45);
    ambient.intensity = ambientEnergy * 1.4;

    // la niebla de distancia: lo que se ve termina donde termina sightRange; nunca menos de lo que tapa DRAW_FAR
    scene.fog.color.copy(fogLight);
    paint.fogColor.value.copy(fogLight);
    u.uFog.value.copy(noFog ? s[1] : fogLight);
    scene.fog.density = noFog ? 0 : Math.max((day ? 0.4 : 1) / sightRange(state), 3.9 / DRAW_FAR);
    // la bruma: nubes negras (de día, pardas y más ralas)
    paint.mist.value = state.mist ? (day ? 0.04 : 0.11) * (noFog ? 1 : fogMult) * (rainy || ashy ? 1.25 : 1) : 0;
    paint.mistColor.value.copy(day ? srgb(0.05, 0.035, 0.03) : srgb(0.015, 0.015, 0.02));
    paint.ash.value = ashy ? 1 : 0;
    ash.points.visible = ashy;
    rain.points.visible = rainy;
  }

  const cycle = (list, v) => list[(list.indexOf(v) + 1) % list.length];
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyT') state.day = !state.day;
    else if (e.code === 'KeyY') state.weather = cycle(WEATHERS, state.weather);
    else if (e.code === 'KeyU') state.fog = cycle(FOGS, state.fog);
    else return;
    apply();
  });
  sky.uniforms.uCloudsOn.value = flags.get('nubes') === '0' ? 0 : 1;   // ?nubes=0: sin nubes (para medir cuánto cuestan, tools/cost.mjs)
  apply();

  return {
    state,
    apply,
    /** Cada cuadro: el cielo, la sombra del sol y lo que cae siguen a la cámara (`screen`: alto del lienzo en px). */
    update(time, camera, screen) {
      const c = camera.position;
      sky.mesh.position.copy(c);
      paint.time.value = time;
      // la sombra cubre ±40 m alrededor de la cámara; corrida de a 4 m para que no titile al moverse
      sun.target.position.set(Math.round(c.x / 4) * 4, 0, Math.round(c.z / 4) * 4);
      sun.position.copy(sun.target.position).addScaledVector(sunDir, -100);
      sun.target.updateMatrixWorld();
      ash.update(time, c, screen);
      rain.update(time, c, screen);
    },
  };
}

/**
 * Lo que cae (ceniza o lluvia): `count` puntos en una caja alrededor de la cámara, que caen a `speed` m/s y dan la
 * vuelta al salir de la caja. Todo en el sombreador: una sola llamada de dibujo, nada por cuadro en la CPU.
 */
function createFall({ count, box, speed, size, maxPx, color, alpha, flutter = 0, streak = 0 }) {
  const seed = new Float32Array(count * 3);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const uniforms = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...box) },
    uSpeed: { value: new THREE.Vector3(...speed) }, uSize: { value: size }, uScreen: { value: 1080 }, uMaxPx: { value: maxPx }, uColor: { value: color }, uAlpha: { value: alpha } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uSize, uScreen, uMaxPx; uniform vec3 uCam, uBox, uSpeed;
      varying float vFade;
      void main() {
        vec3 p = position * uBox + uSpeed * uTime * (0.7 + 0.6 * position.y);
        ${flutter ? 'p.xz += sin(uTime * 1.3 + position.zx * 40.0) * 0.6;' : ''}
        p = mod(p - uCam, uBox) - 0.5 * uBox + uCam;   // la caja centrada en la cámara
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(uSize * projectionMatrix[1][1] * 0.5 * uScreen / -mv.z, uMaxPx);   // uSize metros, en píxeles
        vFade = (1.0 - smoothstep(0.3, 0.5, length((p - uCam) / uBox))) * smoothstep(0.5, 2.0, -mv.z);   // ni pegado a la cámara
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uAlpha;
      varying float vFade;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float a = ${streak ? '1.0 - smoothstep(0.02, 0.06, abs(q.x))' : '1.0 - smoothstep(0.2, 0.5, length(q))'};
        if (a * vFade < 0.01) discard;
        gl_FragColor = vec4(uColor, a * vFade * uAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled = false;
  return {
    points,
    update(time, cam, screen) { uniforms.uTime.value = time; uniforms.uCam.value.copy(cam); uniforms.uScreen.value = screen; },
  };
}
