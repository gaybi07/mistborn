// Banderas de la dirección, para mirar una cosa por vez:
//   ?capture   sin reloj propio: window.lab.step(dt, n) lo avanza (capturas y chequeos sin pantalla)
//   ?debug     expone window.game
export const flags = new URLSearchParams(location.search);
