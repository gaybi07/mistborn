// three-avbd importa 'three/webgpu' solo para compartir su buffer con un renderer WebGPU. Acá la física tiene un
// dispositivo propio y dibuja WebGL, así que ese camino nunca corre y no hace falta traer todo three/webgpu.
export { BufferAttribute, Quaternion } from 'three';
export class WebGPURenderer {}
export class StorageInstancedBufferAttribute {
  constructor() { throw new Error('three-avbd: sin renderer WebGPU en este juego (ver src/physics/physics.js)'); }
}
