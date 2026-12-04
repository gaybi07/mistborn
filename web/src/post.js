// La pasada final, como el Environment de Godot (world_kit.gd): tono AgX con contraste 1,1 y saturación 0,8 ("mundo
// apagado: el color lo pone la alomancia"), brillo (glow) sobre lo que pasa de 0,9 y una viñeta.
// Lo barato va siempre y no cuesta nada: el tono va dentro de cada material, en el paso final del color
// (CustomToneMapping), y la viñeta es CSS sobre el lienzo. El brillo pide dibujar la escena en una textura y
// sumarle una copia borrosa a 1/4 de resolución: solo en calidad media y alta (quality.set.bloom).
//   const post = createPost(renderer, quality);  ...  post.render(scene, camera)   (en lugar de renderer.render)
import * as THREE from 'three';
import { flags } from './flags.js';

const THRESHOLD = 0.9, KNEE = 0.3, GLOW = 0.6;

// Los sombreadores propios (cielo, partículas) suman <tonemapping_fragment> para pasar por acá también.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  /* glsl */ `vec3 CustomToneMapping( vec3 color ) {
    color = AgXToneMapping( color );
    color = max( mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), color, 0.8 ), 0.0 );  // saturación 0,8
    return pow( color / 0.18, vec3( 1.1 ) ) * 0.18;                                                  // contraste 1,1
  }`,
);

//   ?post=0 la apaga entera (para medir cuánto cuesta, tools/cost.mjs)
export function createPost(renderer, quality) {
  const off = flags.get('post') === '0';
  renderer.toneMapping = off ? THREE.NoToneMapping : THREE.CustomToneMapping;
  const vignette = document.createElement('div');
  vignette.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,'
    + 'transparent 55%,rgba(0,0,0,.38) 100%)';
  if (!off) document.body.appendChild(vignette);

  const size = new THREE.Vector2();
  const half = { type: THREE.HalfFloatType, depthBuffer: false };
  const sceneTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const a = new THREE.WebGLRenderTarget(1, 1, half), b = new THREE.WebGLRenderTarget(1, 1, half);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vertexShader = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const pass = (fragmentShader, uniforms, toneMapped = false) => new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, toneMapped, depthTest: false, depthWrite: false });

  // lo que pasa del umbral (con rodilla suave), de paso achicado a 1/4 (4 lecturas = un promedio de 4×4 con filtro)
  const bright = pass(/* glsl */ `
    uniform sampler2D tMap; uniform vec2 uTexel; varying vec2 vUv;
    void main() {
      vec3 c = 0.25 * (texture2D(tMap, vUv + uTexel * vec2(-1, -1)).rgb + texture2D(tMap, vUv + uTexel * vec2(1, -1)).rgb
                     + texture2D(tMap, vUv + uTexel * vec2(-1, 1)).rgb + texture2D(tMap, vUv + uTexel * vec2(1, 1)).rgb);
      float l = max(c.r, max(c.g, c.b)), s = clamp(l - ${(THRESHOLD - KNEE).toFixed(2)}, 0.0, ${(2 * KNEE).toFixed(2)});
      s = s * s / ${(4 * KNEE).toFixed(2)};
      gl_FragColor = vec4(c * max(s, l - ${THRESHOLD.toFixed(2)}) / max(l, 1e-4), 1.0);
    }`, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } });
  // desenfoque gaussiano de 9 muestras en 5 lecturas (aprovechando el filtro lineal), en un sentido por vez
  const blur = pass(/* glsl */ `
    uniform sampler2D tMap; uniform vec2 uStep; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tMap, vUv).rgb * 0.2270;
      c += (texture2D(tMap, vUv + uStep * 1.3846).rgb + texture2D(tMap, vUv - uStep * 1.3846).rgb) * 0.3162;
      c += (texture2D(tMap, vUv + uStep * 3.2308).rgb + texture2D(tMap, vUv - uStep * 3.2308).rgb) * 0.0703;
      gl_FragColor = vec4(c, 1.0);
    }`, { tMap: { value: null }, uStep: { value: new THREE.Vector2() } });
  const compose = pass(/* glsl */ `
    uniform sampler2D tScene, tGlow; varying vec2 vUv;
    void main() {
      gl_FragColor = vec4(texture2D(tScene, vUv).rgb + texture2D(tGlow, vUv).rgb * ${GLOW.toFixed(2)}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { tScene: { value: sceneTarget.texture }, tGlow: { value: a.texture } }, true);

  const run = (material, target) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, flat);
  };

  return {
    /** Dibuja la escena con la pasada final que permita la calidad. */
    render(scene, camera) {
      if (off || !quality.set.bloom) { renderer.render(scene, camera); return; }
      renderer.getDrawingBufferSize(size);
      if (sceneTarget.width !== size.x || sceneTarget.height !== size.y) {
        sceneTarget.setSize(size.x, size.y);
        a.setSize(Math.max(1, size.x >> 2), Math.max(1, size.y >> 2));
        b.setSize(a.width, a.height);
      }
      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene, camera);
      bright.uniforms.tMap.value = sceneTarget.texture;
      bright.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
      run(bright, a);
      blur.uniforms.tMap.value = a.texture; blur.uniforms.uStep.value.set(1 / a.width, 0); run(blur, b);
      blur.uniforms.tMap.value = b.texture; blur.uniforms.uStep.value.set(0, 1 / a.height); run(blur, a);
      run(compose, null);
    },
  };
}
