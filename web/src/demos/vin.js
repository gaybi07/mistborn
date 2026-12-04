// ?demo=vin: Vin como la deja tools/assets.mjs (W11), cuatro veces en fila con un clip cada una, para ver que la malla
// reducida, la textura WebP y los clips aparte se abren y se mueven bien. La tabla de clips de verdad es la W12.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const CLIPS = ['Alert', 'Walking', 'Running', 'Regular_Jump'];

export async function createVin(scene) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const base = import.meta.env.BASE_URL;
  const [model, clips] = await Promise.all([loader.loadAsync(`${base}assets/vin.glb`), loader.loadAsync(`${base}assets/clips/vin.glb`)]);
  const mixers = CLIPS.map((name, i) => {
    const vin = clone(model.scene);
    vin.position.set((i - 1.5) * 1.6, 0, 0);
    vin.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    scene.add(vin);
    const mixer = new THREE.AnimationMixer(vin);
    mixer.clipAction(THREE.AnimationClip.findByName(clips.animations, name)).play();
    return mixer;
  });
  return {
    update(dt) { for (const m of mixers) m.update(dt); },
    draw() {},
    /** La cámara de esta demo: de frente y cerca, a la altura del pecho. */
    view(camera) { camera.position.set(0, 1.3, 5.5); camera.lookAt(0, 0.9, 0); },
  };
}
