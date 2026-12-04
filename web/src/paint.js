// El material pintado: uno solo para todo el escenario (reemplaza terrain, cobblestone, planks y pbr_world de Godot).
// Sin texturas: cada píxel dibuja su material en coordenadas de mundo, con planos de color, juntas oscuras y ceniza
// posada en las caras que miran arriba. La luz, la sombra del sol y la bruma son las de three (MeshLambertMaterial).
// El material de cada vértice va en el atributo `aMat` (MAT.*) y el color de la pieza en `color` (multiplica).
//   const m = createPaint({ vertexColors: true });  geometry.setAttribute('aMat', ...)
//   paint.ash.value = 0.6;  (cuánta ceniza hay posada: la sube la lluvia de ceniza)
// Un valor de `aMat` entre dos ids mezcla los dos (el suelo lo usa en el borde de la ciudad).
import * as THREE from 'three';

export const MAT = { DIRT: 0, COBBLE: 1, STONE: 2, WOOD: 3, TILE: 4, ROCK: 5 };

/** Compartido por todos los materiales pintados: la ceniza posada (0–1), la bruma negra (densidad y color) y el reloj. */
// fogColor: el de la niebla, lineal (three pasa el suyo en sRGB al dibujar en pantalla, porque lo mezcla después del tono)
export const paint = { ash: { value: 0.3 }, mist: { value: 0 }, mistColor: { value: new THREE.Color() }, fogColor: { value: new THREE.Color() }, time: { value: 0 } };

// La niebla de distancia exponencial como la de Godot (la de three es al cuadrado), y la bruma: nubes negras que se
// arrastran por las calles con el viento, más densas a ras del suelo (dark_mist.gdshader). Se mira el ruido en el
// píxel y a mitad de camino hacia la cámara, así una nube delante oscurece lo de atrás.
const FOG_GLSL = /* glsl */ `
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogF = 1.0 - exp(-fogDensity * vFogDepth);
    #else
      float fogF = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogColor, fogF);
    // la bruma va encima de la niebla (si no, de noche la niebla la tapa a los pocos metros) y se apaga entre 80 y
    // 120 m, como la caja de bruma de Godot que sigue a la cámara: lo lejano queda gris
    if (uMist > 0.0 && vFogDepth < 120.0) {
      vec3 wind = vec3(1.6, 0.12, 0.7) * uTime;
      vec3 mid = mix(cameraPosition, vWPos, min(1.0, 40.0 / max(vFogDepth, 1.0)) * 0.5);
      float c = 0.0;
      for (int i = 0; i < 2; i++) {
        vec3 at = i == 0 ? vWPos : mid;
        float big = pNoise3((at - wind) * 0.04), fine = pNoise3((at - wind.zyx * 1.7) * 0.13);   // nubes de ~25 m
        c += 0.5 * smoothstep(0.4, 0.72, big * 0.72 + fine * 0.28) * (1.0 - smoothstep(11.0, 45.0, at.y));
      }
      float m = (1.0 - exp(-uMist * c * min(vFogDepth, 60.0))) * (1.0 - smoothstep(80.0, 120.0, vFogDepth));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistColor, m);
    }
  #endif`;

// Paletas de los sombreadores de Godot (terrain, cobblestone, planks, building), un poco más claras: acá no hay
// texturas PBR que levanten el detalle.
export const PAINT_GLSL = /* glsl */ `
  uniform float uAsh, uMist, uTime; uniform vec3 uMistColor, uFogColor;
  varying float vMat; varying vec3 vWPos; varying vec3 vWNrm;
  float pHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 pHash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float pHash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float pNoise3(vec3 p) {
    vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(pHash3(i), pHash3(i + vec3(1, 0, 0)), u.x), mix(pHash3(i + vec3(0, 1, 0)), pHash3(i + vec3(1, 1, 0)), u.x), u.y),
               mix(mix(pHash3(i + vec3(0, 0, 1)), pHash3(i + vec3(1, 0, 1)), u.x), mix(pHash3(i + vec3(0, 1, 1)), pHash3(i + vec3(1, 1, 1)), u.x), u.y), u.z);
  }
  float pNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(pHash(i), pHash(i + vec2(1, 0)), u.x), mix(pHash(i + vec2(0, 1)), pHash(i + vec2(1, 1)), u.x), u.y);
  }
  // Una línea oscura de ancho w (en la misma unidad que x) en cada entero de x.
  float pSeam(float x, float w) { float f = fract(x); return 1.0 - smoothstep(0.0, w, f) * smoothstep(1.0, 1.0 - w, f); }
  // Coordenadas de la cara: arriba, el plano xz; en las paredes, (a lo largo, alto).
  vec2 pFace(vec3 p, vec3 n) { return abs(n.y) > 0.6 ? p.xz : vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y); }
  // Hiladas: piezas de w × h, cada hilada corrida media pieza. Devuelve (junta, tono de la pieza).
  vec2 pCourses(vec2 q, float w, float h, float joint) {
    float row = floor(q.y / h), x = q.x / w + 0.5 * mod(row, 2.0);
    return vec2(max(pSeam(q.y / h, joint / h), pSeam(x, joint / w)), pHash(vec2(floor(x), row)));
  }

  // Metros que cubre un píxel. Un dibujo de período L se apaga hacia su tono medio cuando un píxel cubre una buena parte
  // de L: así lo lejano no tiembla (aliasing).
  float pPx;
  float pKeep(float period) { return 1.0 - smoothstep(period * 0.15, period * 0.5, pPx); }
  float pFade(float v, float period) { return mix(0.5, v, pKeep(period)); }

  vec3 paintOne(float m, vec3 p, vec3 n) {
    vec2 q = pFace(p, n);
    float grain = pFade(pNoise(q * 3.0), 0.33);
    if (m < 0.5) {                                            // tierra: parda con manchas de hierba seca; roca en lo empinado
      vec3 c = mix(vec3(0.24, 0.2, 0.16), vec3(0.3, 0.26, 0.15), smoothstep(0.45, 0.75, pNoise(p.xz * 0.05) * 0.7 + pNoise(p.xz * 0.4) * 0.3));
      return mix(c * (0.82 + 0.3 * grain), vec3(0.17, 0.16, 0.15) * (0.8 + 0.4 * grain), smoothstep(0.85, 0.6, n.y));
    }
    if (m < 1.5) {                                            // empedrado: celdas de Voronoi con juntas oscuras
      float keep = pKeep(0.45);
      if (keep < 0.01) return vec3(0.27, 0.26, 0.25) * (0.88 + 0.24 * grain);
      vec2 s = p.xz * 2.2, i = floor(s), f = fract(s), cell = i;
      float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(x, y), o = pHash2(i + g) * 0.8 + 0.1;
        float d = length(g + o - f);
        if (d < d1) { d2 = d1; d1 = d; cell = i + g; } else if (d < d2) d2 = d;
      }
      vec3 c = mix(vec3(0.36, 0.34, 0.32), vec3(0.25, 0.24, 0.23), mix(0.5, pHash(cell), keep)) * (0.88 + 0.24 * grain);
      return c * (1.0 - 0.65 * mix(0.15, 1.0 - smoothstep(0.03, 0.12, d2 - d1), keep));
    }
    if (m < 2.5) {                                            // piedra: sillares de 0,8 × 0,4 m
      vec2 k = pCourses(q, 0.8, 0.4, 0.025);
      k = vec2(k.x * pKeep(0.4), pFade(k.y, 0.8));
      return vec3(0.42, 0.39, 0.36) * (0.8 + 0.25 * k.y) * (0.9 + 0.2 * grain) * (1.0 - 0.6 * k.x);
    }
    if (m < 3.5) {                                            // madera: tablas de 22 cm con veta (verticales en las paredes)
      vec2 u = abs(n.y) > 0.6 ? q : q.yx;
      float id = floor(u.x / 0.22), seam = pSeam(u.x / 0.22, 0.05), end = pSeam(u.y / 1.8 + pHash(vec2(id, 3.0)), 0.01);
      float vein = pFade(pNoise(vec2(u.x * 38.0 + id * 7.0, u.y * 1.3)), 0.05);
      seam *= pKeep(0.22); end *= pKeep(0.22);
      return vec3(0.4, 0.28, 0.18) * (0.75 + 0.45 * pFade(pHash(vec2(id, 1.0)), 0.22)) * (0.75 + 0.35 * vein) * (1.0 - 0.6 * max(seam, end));
    }
    if (m < 4.5) {                                            // teja: hileras de 30 cm, cada teja con su borde de abajo oscuro
      // a lo largo del caballete y bajando por la pendiente (el alto dividido por el seno de la inclinación)
      vec2 side = length(n.xz) > 0.01 ? normalize(n.xz) : vec2(1.0, 0.0);
      vec2 r = vec2(dot(p.xz, vec2(-side.y, side.x)), p.y / max(length(n.xz), 0.2));
      vec2 k = pCourses(r, 0.25, 0.3, 0.02);
      float lip = smoothstep(0.65, 1.0, 1.0 - fract(r.y / 0.3)) * pKeep(0.3);
      k = vec2(k.x * pKeep(0.25), pFade(k.y, 0.25));
      return vec3(0.42, 0.2, 0.14) * (0.75 + 0.4 * k.y) * (1.0 - 0.55 * k.x) * (1.0 - 0.35 * lip);
    }
    return vec3(0.2, 0.19, 0.18) * (0.7 + 0.5 * pNoise(q * 1.5)) * (0.85 + 0.3 * grain);   // roca
  }

  // El color de la pieza por el dibujo de su material, con ceniza en lo que mira arriba.
  vec3 paint(float m, vec3 base, vec3 p, vec3 n) {
    pPx = length(fwidth(p));
    float m0 = floor(m + 0.001), t = m - m0;
    vec3 c = paintOne(m0, p, n);
    if (t > 0.01) c = mix(c, paintOne(m0 + 1.0, p, n), t);
    float ash = smoothstep(mix(0.5, 0.1, uAsh), 0.9, pNoise(p.xz * 0.12) * 0.7 + pNoise(p.xz * 1.3) * 0.3) * mix(0.5, 0.9, uAsh);
    return mix(c * base, vec3(0.36, 0.35, 0.34) * (0.9 + 0.2 * pNoise(p.xz * 5.0)), ash * smoothstep(0.4, 0.9, n.y));
  }
`;

/** Pone el pintado en un MeshLambertMaterial (en su onBeforeCompile). `extra(shader)` corre después, para sumar más. */
export function createPaint({ vertexColors = false, extra } = {}) {
  const material = new THREE.MeshLambertMaterial({ vertexColors });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uAsh: paint.ash, uMist: paint.mist, uMistColor: paint.mistColor, uFogColor: paint.fogColor, uTime: paint.time });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aMat; varying float vMat; varying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <worldpos_vertex>', /* glsl */ `#include <worldpos_vertex>
        vec4 pw = vec4(transformed, 1.0); vec3 pn = objectNormal;
        #ifdef USE_INSTANCING
          pw = instanceMatrix * pw; pn = mat3(instanceMatrix) * pn;
        #endif
        vWPos = (modelMatrix * pw).xyz; vWNrm = mat3(modelMatrix) * pn; vMat = aMat;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PAINT_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = paint(vMat, diffuseColor.rgb, vWPos, PAINT_NORMAL);')
      // la niebla antes del tono (three la pone después): así es como en Godot, y da igual con el brillo de post.js
      // (que dibuja en una textura sin tono y lo aplica al final)
      .replace('#include <fog_fragment>', '')
      .replace('#include <tonemapping_fragment>', `${FOG_GLSL}
#include <tonemapping_fragment>`);
    shader.fragmentShader = '#ifndef PAINT_NORMAL\n#define PAINT_NORMAL normalize(vWNrm)\n#endif\n' + shader.fragmentShader;
    extra?.(shader);
  };
  // (three junta los programas por el texto de onBeforeCompile, que es el mismo para todos: lo distingue `extra`)
  material.customProgramCacheKey = () => `paint:${extra ?? ''}`;
  return material;
}
