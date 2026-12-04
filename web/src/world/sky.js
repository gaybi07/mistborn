// El cielo de Luthadel, portado de shaders/sky.gdshader: degradado, nubes de ceniza que se mueven despacio, el disco
// del sol rojo (o de la luna) con su halo tapado por las nubes, estrellas tenues en los claros y la niebla del
// horizonte. Una esfera vista de adentro que sigue a la cámara. Los colores los pone weather.js.
// Las nubes (dos fbm de 5 octavas) no se calculan en cada píxel de la pantalla: costaban ~5 ms en la RX 7600. Se
// hornean en una textura chica (rumbo × altura) cada BAKE_EVERY cuadros, porque se mueven despacio, y el cielo la lee.
//   const sky = createSky(scene);  ...  sky.bake(renderer, time, frame)  (cada cuadro, antes de dibujar)
import * as THREE from 'three';

const BAKE_EVERY = 3, LOW = -0.1;   // la textura va desde un poco abajo del horizonte (y = LOW) hasta arriba del todo

export function createSky(scene) {
  const uniforms = {
    uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
    uCloud: { value: new THREE.Color() }, uCloudLight: { value: new THREE.Color() }, uCover: { value: 0.55 },
    uStars: { value: 0 }, uDisc: { value: new THREE.Color() }, uDiscSize: { value: 0.03 }, uDiscEnergy: { value: 3 },
    uHaze: { value: 0.5 }, uFog: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uClouds: { value: null }, uCloudsOn: { value: 1 },
  };
  const target = new THREE.WebGLRenderTarget(512, 256, { depthBuffer: false });
  target.texture.wrapS = THREE.RepeatWrapping;
  uniforms.uClouds.value = target.texture;

  // El horneado: cada texel es un rumbo (x) y una altura (y); guarda la nube (r) y su sombra (g).
  const bakeUniforms = { uTime: { value: 0 }, uCover: uniforms.uCover };
  const bakeScene = new THREE.Scene(), bakeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  bakeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bakeUniforms, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uCover;
      varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
        return v;
      }
      void main() {
        float lon = (vUv.x - 0.5) * 6.2831853, h = mix(${LOW.toFixed(2)}, 1.0, vUv.y);
        vec3 d = vec3(cos(lon), 0.0, sin(lon)) * sqrt(max(1.0 - h * h, 0.0)); d.y = h;
        // nubes proyectadas sobre una bóveda: más chicas y apretadas hacia el horizonte
        vec2 uv = d.xz / (max(h, 0.0) + 0.12) * 0.55 + uTime * 0.006 * vec2(1.0, 0.35);
        float n2 = fbm(uv * 2.3 + vec2(5.2, 1.3) - uTime * 0.0036);
        float v = fbm(uv) * 0.7 + n2 * 0.3;
        float c = smoothstep(1.0 - uCover - 0.12, 1.0 - uCover + 0.3, v) * smoothstep(-0.05, 0.12, h);
        gl_FragColor = vec4(c, n2, 0.0, 1.0);
      }`,
  })));

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1000, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uHorizon, uGround, uCloud, uCloudLight, uDisc, uSunDir, uFog;
        uniform float uCover, uStars, uDiscSize, uDiscEnergy, uHaze, uCloudsOn;
        uniform sampler2D uClouds;
        varying vec3 vDir;
        float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = h >= 0.0 ? mix(uHorizon, uTop, pow(h, 0.45)) : mix(uHorizon, uGround, pow(-h, 0.4));
          float ang = acos(clamp(dot(d, uSunDir), -1.0, 1.0));
          float disc = smoothstep(uDiscSize, uDiscSize * 0.85, ang);
          float halo = exp(-ang * 7.0) * 0.4 + exp(-ang * 1.8) * 0.12;
          float star = 0.0;
          if (uStars > 0.0 && h > 0.05) {
            vec3 cell = floor(d * 260.0);
            star = step(0.9965, hash(cell.xy + cell.z * 31.7)) * uStars * smoothstep(0.05, 0.4, h) * (0.5 + 0.5 * hash(cell.zx));
          }
          vec2 baked = texture2D(uClouds, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, (h - ${LOW.toFixed(2)}) / ${(1 - LOW).toFixed(2)})).rg;
          float c = baked.r * uCloudsOn * step(${LOW.toFixed(2)}, h), shade = baked.g;
          float rim = pow(max(dot(d, uSunDir), 0.0), 6.0) * c * (1.0 - c) * 3.0;
          vec3 cloud = mix(uCloud, uCloudLight, clamp((1.0 - shade) * 0.45 + rim, 0.0, 1.0));
          col += uDisc * halo * (1.0 - c * 0.6);
          col += vec3(star) * (1.0 - c);
          col = mix(col, cloud, c);
          col += uDisc * disc * uDiscEnergy * (1.0 - c * 0.92);
          col = mix(col, uHorizon, exp(-abs(h) * 10.0) * uHaze);
          // abajo del horizonte y a ras de él, el color de la niebla: así el suelo lejano se funde con el cielo
          col = mix(col, uFog, smoothstep(0.08, -0.02, h));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  scene.add(mesh);

  let baked = false;
  return {
    mesh,
    uniforms,
    /** Hornea las nubes si toca (cada BAKE_EVERY cuadros, y siempre el primero). Sin nubes (?nubes=0), nada. */
    bake(renderer, time, frame) {
      if (!uniforms.uCloudsOn.value || (baked && frame % BAKE_EVERY)) return;
      bakeUniforms.uTime.value = time;
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(bakeScene, bakeCamera);
      renderer.setRenderTarget(before);
      baked = true;
    },
  };
}
