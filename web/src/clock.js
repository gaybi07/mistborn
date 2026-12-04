// El único reloj del juego. Todo lo que se mueve recibe su dt de acá.
//   real  segundos de pared desde el cuadro anterior (para la interfaz y lo que no se frena)
//   dt    segundos de juego: real por `scale`, 0 en pausa (cámara lenta del atium, pausa del menú)
// Un cuadro largo (pestaña escondida, tirón) se recorta a MAX_DT para que nada atraviese paredes.
const MAX_DT = 1 / 15;

export function createClock() {
  let last = performance.now();
  const clock = { real: 0, dt: 0, time: 0, scale: 1, paused: false, frame: 0 };

  /** Avanza `real` segundos (en ?capture lo da quien llama, si no lo mide). */
  clock.tick = (real = null) => {
    const now = performance.now();
    clock.real = Math.min(real ?? (now - last) / 1000, MAX_DT);
    last = now;
    clock.dt = clock.paused ? 0 : clock.real * clock.scale;
    clock.time += clock.dt;
    clock.frame++;
  };
  return clock;
}
