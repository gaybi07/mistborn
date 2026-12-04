# Migración a web

Rama `web-migration`, salida de `develop` el 3/12. Todo el juego web vive en `web/`. Godot queda intacto en la raíz y
sirve de referencia hasta que la web lo alcance.

El camino es el de **Small Magic** (patch.gg/games/blendi/small-magic, leído en su código):

- Three.js con WebGL para dibujar.
- **three-avbd** para la física de destrucción, en la GPU con WebGPU.
- Todo el escenario hecho por código, con un shader pintado.
- Calidad automática.
- Chequeos sin pantalla con Playwright.

Del código de Small Magic se toman ideas. Copiar solo se puede con lo que tiene licencia MIT (ver *Licencias*).

## 1. Qué aprendimos de Small Magic

| Tema | Qué hacen | Dónde |
|---|---|---|
| Pila | `three` 0.186, `vite`, `playwright-core`. JS, y TS solo en la física | `package.json` |
| Dibujo | `WebGLRenderer`, sin antialias del navegador: el suavizado es por muestreo propio según la calidad | `src/main.js` |
| Física | three-avbd corre en **otro dispositivo WebGPU**, solo cálculo, y no dibuja. Cada cuadro se leen las poses y WebGL las dibuja con el shader del mundo. Sin WebGPU, el mundo está pero no hay edificios rompibles | `src/ruin.js`, `src/physics/three-webgpu-shim.js` |
| Edificios | Pieza por pieza, cada pieza una caja: piedra en hiladas trabadas, entramado, cabios, tejas. Cada pieza se suelda a lo que toca. Las soldaduras se arman con la carga que soportan al asentarse, así que el derrumbe sigue el camino de la carga | `src/structures.js`, `src/physics/structure.ts`, `builder.ts`, `materials.ts` |
| Terreno | Una función de alturas. La malla cercana lee una **textura de alturas** en el vértice, así que cavar (`dugAt`) es escribir en la textura y no cuesta nada más. Los cortes son bloques que se mueven a mano, sin motor | `src/meadow/world.js` |
| Jugador | **Sin motor de física**: es cinemático contra la función de alturas, los troncos, las piedras y lo que sigue en pie | `src/player.js` (109 líneas) |
| Pintado | Sin texturas. Planos de color con líneas oscuras en las juntas, más claros del lado del sol. Las hojas son pinceladas que miran a la cámara | `src/paint.js` |
| Pasada final | Rayos de sol, un brillo leve, tono y viñeta | `src/page.js` |
| Calidad | Alta, media o baja: el tamaño de la imagen, el muestreo, las hojas, el pasto y las sombras (y cada cuántos cuadros se rehacen). En automático cronometra los primeros cuadros y baja de nivel mientras sean lentos. `?q=`, `?qv=` | `src/quality.js` |
| Volumen | 7 millones de triángulos por cuadro, pero instanciados y con pocos materiales | `src/quality.js` |
| Rebobinar | El tiempo se graba mientras corre el mundo y se puede volver atrás | `src/time.js` |
| Pruebas | `gaps.mjs` (cuadros de más de 30 ms), `screens.mjs`, `scene.mjs` (registra qué cayó y qué se rompió) | `tools/` |

### three-avbd

- **Qué es:** física de cuerpos rígidos en la GPU (*Augmented Vertex Block Descent*, SIGGRAPH 2025). Aguanta cientos
  de miles de cajas con contactos, fricción y uniones.
- **Licencia:** MIT, de Steven Bobyn (github.com/sbobyn/three-avbd). Small Magic usa la 0.4 RC, el commit `cd3ce90`,
  con un núcleo cambiado (el ordenamiento de adyacencia por montículo) y `poseInto`.
- **Qué ofrece:**
  - cajas, esferas y envolventes convexas;
  - uniones fijas y de rótula, que se rompen por fuerza o se doblan para siempre;
  - resortes;
  - impulsos (`applyImpulse`);
  - cuerpos fijos que se mueven, como puertas o plataformas;
  - rayos (`raycast`, y muchos a la vez);
  - eventos de contacto;
  - lectura parcial (`world.track(bodies)`, 160 bytes por cuerpo).
- **Requiere WebGPU.** Lo tienen Chrome, Edge, Safari 26 y Firefox donde ya lo trae. Sin WebGPU hay que tener plan B
  (sección 3).
- **Lectura asíncrona:** las poses llegan un cuadro tarde. Sirve para dibujar escombros, no para que el jugador se
  apoye en algo que se está moviendo.
- `src/physics/` de Small Magic ("Patch's destruction block") figura **MIT** en su `LICENCE-NOTES.md`. Antes de
  copiarlo hay que confirmar la cabecera de cada archivo (tarea W5).

## 2. ¿Sirve para Mistborn? Sí, con escala distinta

Small Magic tiene **4 edificios**. Luthadel tiene **miles**. Si cada casa estuviera en la física, serían más de un
millón de cuerpos y no entra.

**Regla: la ciudad duerme y se despierta donde la tocás.**

1. **Dormida:** cada barrio es una malla estática fusionada, en 1–3 llamadas de dibujo con el shader pintado. Los
   choques van contra un BVH (`three-mesh-bvh`, MIT) de las cajas de las piezas.
2. **Despierta:** cuando un empujón fuerte, una explosión o un koloss toca una casa, esa casa se construye en
   three-avbd pieza por pieza, se asienta unos cuadros (repartidos para no trabar ninguno) y se rompe. Se tapa el
   cambio con polvo, igual que en Small Magic.
3. **Tope:** unas 6–10 casas despiertas al mismo tiempo, según la calidad.
4. **Escombros quietos:** cuando paran, se hornean a estático. Su malla y sus cajas pasan al BVH y el cuerpo sale del
   motor.
5. **Sin WebGPU:** no hay destrucción. Una casa tocada solo tiembla con polvo, y el resto del juego anda igual.

**Personas y monedas: cinemáticas en la CPU**, como el jugador de Small Magic:

- Cápsula contra la función de alturas, el BVH estático y las cajas leídas de los cuerpos despiertos cercanos.
- Las monedas siguen una trayectoria con rayos contra el BVH.
- El acero y el hierro usan un **registro de metales** en la CPU: anclas fijas, monedas y piezas metálicas despiertas.
  Empujar una pieza despierta es un `applyImpulse`.

**El terreno:**

- Función de alturas portada de `terrain_gen.gd` y `city_plan.gd` (río, calles, plazas).
- Malla en anillos que lee la textura de alturas.
- Cráteres al escribir en `dug`.
- Los muros cortados se tratan como estructuras, no como terreno.

## 3. Decisiones (✅ = tomada)

- ✅ Rama `web-migration` desde `develop`. El intento `migracion-web` se borró.
- ✅ Escenario por código con shader pintado.
- ✅ **Personajes (4/12/2026):** por ahora monigotes con animación procedural propia (`web/src/character/stickman.js`),
  no los modelos ni los clips de Godot. Lo de Vin con Meshy (W11, W12) quedó en la historia (`583e434`). Las reglas de
  animación de `CLAUDE.md` (solo clips reales) son del juego en Godot; a los monigotes los mide `web/tools/anim-check.mjs`.
- ✅ Física de destrucción con three-avbd. Personas y monedas cinemáticas. Sin WebGPU, sin destrucción.
- ❓ **Estética:** Luthadel pasa a un estilo propio y pintado, sin los modelos de Quaternius, Radchenko ni KayKit.
  Hay que acordarlo con Gabi.
- ❓ **Godot:** ¿se congela, o lo nuevo de Gabi se porta después? Mientras no se decida, cada tarea porta el `.gd`
  como está en ese momento.
- ❓ **Dónde se publica:** Patch, itch o un hosting propio. Se decide en la W48.
- El multijugador va al final, con red propia.

## 4. Presupuesto (lo miden `gaps` y `perf` en cada tarea)

- Baja: 60 FPS en GPU integrada de notebook. Alta: 60 FPS en la PC de Lucho.
- Menos de 200 llamadas de dibujo y menos de 64 materiales distintos en la ciudad.
- La física despierta: menos de 4 ms por cuadro en la GPU (con el reloj de la placa, como `ruin.js`).
- Hasta 20 personajes animados de cerca. Entre 20 y 60 m se animan cada 2–4 cuadros. Más lejos, sin animación.
- Una sola sombra (el sol), que se rehace cada 1–3 cuadros según la calidad. Todas las demás luces son pintadas.
- Primera carga de menos de 30 MB. Los personajes se bajan cuando hacen falta.

## 5. Cómo se trabaja cada tarea

- **Una tarea por sesión, chica:** pedí "hacé la W7". Cada una lee solo los `.gd` que nombra y termina en un commit
  en `web-migration`, que también cambia su ⬜ por ✅ en la tabla de abajo.
- **Está terminada cuando:**
  - `npm run build` pasa;
  - `npm run check` (los chequeos sin pantalla) pasa;
  - la captura se ve bien;
  - el presupuesto se cumple.
- **Sin push ni merge** hasta que lo pidas.
- Las reglas de animación de `CLAUDE.md` valen también acá, con las herramientas web de la W15.
- Si una tarea crece, se parte en Wn-a y Wn-b en lugar de alargarla.

## 6. Tareas

Tamaño: **S** cabe holgada en una sesión. **M** usa buena parte de una sesión. Ninguna debería pasar de una.
✅ hecha, ⬜ pendiente.

### A. Base

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ✅ W1 | Crear `web/` con Vite y `three`: bucle con reloj único, banderas `?…`, `build.mjs` | `npm run dev` muestra cielo y piso; `npm run build` escribe `web/dist` | S |
| ✅ W2 | Calidad (alta, media, baja, auto) al estilo de `quality.js`, guardada; contador de FPS, llamadas de dibujo y ms | `?q=low` cambia; auto baja en una PC lenta | S |
| ✅ W3 | Chequeos con `playwright-core`: `screens`, `gaps`, `perf` (llamadas de dibujo y triángulos); `npm run check` | Los tres corren sin pantalla y escriben su informe | S |
| ✅ W4 | Copiar three-avbd (MIT, con avisos) en su propio dispositivo WebGPU, con el *shim* | 500 cajas caen y WebGL las dibuja instanciadas; sin WebGPU, un aviso | M |
| ✅ W5 | Estructuras: constructor, soldaduras armadas por carga y materiales (copiar el de Small Magic si la cabecera confirma MIT) | Un muro de prueba se derrumba de un impulso, siguiendo la carga | M |

### B. Mundo y aspecto

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ✅ W6 | Terreno: alturas de `terrain_gen.gd` y `city_ground.gd`, malla en anillos con textura de alturas, `dug` para cavar | Se recorre el suelo de Luthadel con cámara libre; un cráter de prueba | M |
| ✅ W7 | Material pintado único: color por vértice e id de material, sol y sombra, bruma, tinte de ceniza (reemplaza `terrain`, `cobblestone`, `planks` y `pbr_world`) | Hoja de capturas: piedra, madera, teja, empedrado y tierra | M |
| ✅ W8 | Cielo, sol, niebla, lluvia de ceniza y bruma (`sky.gdshader`, `weather.gd`, `dark_mist.gdshader`) | Día, noche y bruma en capturas; costo menor de 1 ms | M |
| ✅ W9 | Pasada final: tono, brillo barato y viñeta, según la calidad | Encendido contra apagado: diferencia de 1 ms o menos en baja | S |
| ✅ W10 | Agua del río (`water.gdshader`) | El río se ve en capturas; el presupuesto se cumple | S |

### C. El personaje

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ✅ W11 | `web/tools/assets.mjs` con `gltf-transform`: reducción a unos 15 mil triángulos, WebP, meshopt, clips aparte | Vin pesa menos de 5 MB; los originales no se tocan | M |
| ✅ W12 | Vin con su tabla de clips generada de `hero_clips.gd` y mezclas de 0,08–0,16 s al entrar y 0,3 s al salir | Quieto, caminar, correr y saltar se mezclan bien | M |
| ✅ W12b | Monigote con animación procedural: pasos que se clavan en el piso, IK de piernas y brazos, resortes (reemplaza W11 y W12) | `anim-check`: sin saltos de pose, el pie apoyado no patina, la cadera no se hunde | M |
| ✅ W13 | Controlador cinemático: cápsula contra terreno y BVH; caminar, correr, saltar, caer; cámara en tercera persona (de `player.gd`). Hecho con el monigote en un patio de prueba (`world/yard.js`); `tools/move-check.mjs` lo maneja contra pared, columnas, escalera, rampa y cajas | El monigote camina sin atravesar nada (adentro 0 cm) | M |
| ✅ W14a | Rodar, *dash* y agacharse. Con el monigote: ovillo que gira (voltereta), cadera baja (agachado) y cuerpo tirado adelante (dash); Q rueda (en el aire, dash), C o Alt agacha. Paso al costado, para después | Cada uno con su pose y su prueba (`anim-check`, `move-check`: viga a 1,25 m) | M |
| ✅ W14b | Agarrarse a bordes, nadar y deslizarse. Con el monigote: poses armadas (colgado, brazadas y patadas, deslizada). C corriendo se desliza; en el aire contra un borde a 1,6–2,6 m se cuelga (W trepa, S suelta); en el río nada | Cada uno con su pose y su prueba (`move-check`: plataforma de 2,2 m y el río) | M |
| ✅ W15 | Versión web de `feet_check` y `saltos` sobre el monigote: `anim-check` (la demo: pies, saltos de pose, cadera) y `move-check` (el jugador: saltos de pose en cada recorrido, con `tools/anim-measure.mjs`). `strike_check` queda para cuando haya golpes (combate) | Pies y saltos dan valores; los recorridos guiados, 0 saltos | M |

### D. Alomancia base

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ⬜ W16 | Metales, reservas, quemar y avivar, F1–F9 (`allomancy.gd`, `metals.gd`); lista de metales en HTML | Reservas que bajan; el HUD responde | M |
| ⬜ W17 | Monedas: tirar, trayectoria con rayos al BVH; registro de metales | Una moneda se clava y se recoge | S |
| ⬜ W18 | Empujar y tirar de anclas, monedas y del propio jugador (`steel_iron.gd`); líneas azules (`metal_line.gdshader`) | Salto de acero y tirón a un farol | M |
| ⬜ W19 | Empujar y tirar de piezas despiertas (`applyImpulse`): puertas, rejas, carros | Una reja empujada tumba un muro | S |
| ⬜ W20 | Peltre, estaño (`tin_vision`), sentido del bronce y cobre base | Cada uno con su efecto visible | M |

### E. Luthadel por código

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ⬜ W21 | Kit de casa con parámetros: hiladas, entramado, techos y ventanas pintadas en el shader (`building.gdshader`) | Hoja de 12 casas distintas | M |
| ⬜ W22 | Plano de `city_plan.gd`: barrios y calles, casas fusionadas por barrio, LOD lejano | La ciudad entera con menos de 200 llamadas de dibujo | M |
| ⬜ W23 | Despertar y dormir: la casa tocada pasa a three-avbd, con tope; los escombros quietos se hornean al BVH | Romper 10 casas seguidas sin trabas de más de 30 ms | M |
| ⬜ W24 | Murallas, puertas, puentes y la plaza (`props.gd`, `poly_props.gd`) | Capturas de la plaza y la muralla | M |
| ⬜ W25a | Kredik Shaw por fuera (`kredik_plan.gd`, `kredik_citadel.gd`) | Las agujas y la roca en capturas | M |
| ⬜ W25b | Kredik Shaw por dentro (`kredik_interior.gd`, `kredik_level.gd`) | Se recorre el interior | M |
| ⬜ W26 | Mercado: puestos, braseros, pozos de ceniza y carros (`brazier`, `ash_pit`) | Capturas; el presupuesto se cumple | S |
| ⬜ W27a | Taller de Clubs con sótano y trampilla (`workshop.gd`, `openable.gd`) | Se entra, se baja y se sale | M |
| ⬜ W27b | Mansión Venture (`venture_manor.gd`) y aldea del sur | Se recorren | M |

### F. Gente y combate

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ⬜ W28 | Pasar todos los personajes (Meshy, skaa, koloss) por `assets.mjs`, con una biblioteca de clips compartida | Informe con tamaños y triángulos de cada uno | S |
| ⬜ W29 | NPC base (`npc.gd`): estados, LOD de animación y de simulación por distancia | 100 NPC caminando dentro del presupuesto | M |
| ⬜ W30 | Civiles, cuadrillas skaa y vendedores (`citizen`, `skaa_*`) | Plaza y mercado poblados | M |
| ⬜ W31 | Combate cuerpo a cuerpo: combo, las 4 armas, el daño en el pico de la mano (`HeroClips.CUTS`, `strike_points`) | `strike_check` pasa | M |
| ⬜ W32 | Guardias (`guard.gd`) y NPC alománticos con su generador | Pelea contra un guardia y un Humeador | M |
| ⬜ W33a | Koloss y su campamento | Pelea contra un koloss | M |
| ⬜ W33b | Campeón, poderes del Lord Legislador y espectros de la bruma | Cada uno en la sala de pruebas | M |

### G. Progresión y poderes

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ⬜ W34 | Progresión y datos del árbol generados de `skill_tree.gd`; guardado en `localStorage` (`save_slots.gd`) | Ganar XP, guardar y recargar | S |
| ⬜ W35 | Ventana K del árbol y ranuras de habilidad en el HUD | Asignar y usar una habilidad | M |
| ⬜ W36 | Poderes de acero y hierro | Una prueba web por poder, como `power_rework_check` | M |
| ⬜ W37 | Poderes de peltre y estaño | Una prueba web por poder | M |
| ⬜ W38 | Poderes de cinc, latón, cobre y bronce | Una prueba web por poder | M |
| ⬜ W39 | Poderes del atium (rebobinar y sombras: idea de `time.js`) | Una prueba web por poder | M |

### H. Interfaz e historia

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ⬜ W40 | Pantalla de inicio, menú de pausa, elegir personaje y opciones | Navegable con teclado y joystick | M |
| ⬜ W41 | Mapa M, minimapa y brújula | Se ven el jugador y los objetivos | M |
| ⬜ W42 | Inventario, objetos, frascos y rueda de armas | Equipar y tomar un frasco | M |
| ⬜ W43 | Diálogos, misiones, diario y rastreador (`story/`) | La primera misión completa | M |
| ⬜ W44 | Salas de entrenamiento: combate, pista y sala de habilidades | Las tres cargan con `?room=` | S |

### I. Efectos y sonido

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ⬜ W45 | Partículas propias en lugar de Effekseer: chispas, polvo, estela de monedas, aura de peltre y avisos | Capturas; menos de 1 ms | M |
| ⬜ W46 | Sonido: Kenney y los sintetizados pasados a ogg, audio posicional y pasos | Se oye todo; `?nosound` lo apaga | M |

### J. Cierre

| # | Tarea | Listo cuando | Tam. |
|---|---|---|---|
| ⬜ W47 | Multijugador: elegir red (WebSocket con Node o WebRTC) y portar `network_manager.gd` | Dos pestañas en la arena | M |
| ⬜ W48 | Publicar: pantalla de carga, caché y destino elegido | Enlace jugable | S |

**Orden:** A, B, C y D en orden. Después E y F pueden alternarse, y G a I van en orden. La primera versión jugable
con destrucción queda en la **W23**.

## 7. Licencias

- three.js y three-avbd: MIT. Sus avisos van con la build, como hace Small Magic.
- `src/physics` de Small Magic: MIT según su `LICENCE-NOTES.md`. Si se copia, va con su aviso.
- El resto del código de Small Magic es licencia Patch: no se copia, solo se toman ideas.
- Modelos de Meshy y clips de Mixamo: van dentro de la build, igual que hoy. Si se publica `web/`, no pueden ir los
  archivos sueltos.
- Dependencias nuevas, todas MIT: `three-mesh-bvh` (choques) y `@gltf-transform/*` (solo para el script de assets).
