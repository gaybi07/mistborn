# Registro de tareas terminadas

Lo agrega la skill `tarea` al mergear cada tarea a develop. Lo más nuevo, arriba.

### 2026-12-04 · Trabajo local de Gabi (L13-L15, G10-G30, sala de animaciones) · Gabi
- **Rama:** `gabi/subir-trabajo-local` (borrada) · **Merge:** `9bb8310` · **Estado:** 🧪 falta revisar (ronda 3)
- **Qué se hizo:** se subió de una vez lo que estaba en espera desde el 3/12: la feruquimia (10 metales, 49 poderes, con
  gestos de clips reales), la sala de animaciones (Ctrl+F9) con el combo de puños nuevo y los poderes revisados sin
  saltos ni dislocaciones, los 9 gestos de cinc y latón (G19), y lo hecho de G10-G18, G20, G23, G26 y G30, más los FPS
  de la gente y los trabajadores con Rigify.
- **Archivos:** `scripts/feruchemy/`, `scripts/training/anim_room.gd`, `scripts/character/hero_clips.gd`,
  `scripts/player/player.gd` (enganches de una línea), `scripts/progression/` (skill_tree, progression), `scripts/ui/`
  (K, HUD), `tools/feruchemy/`, `tools/anim_check/` (anim_room_check, poderes_check, feet_check), assets de animales,
  Rigify y campo.
- **Cómo se probó:** el juego corre sin errores de script; `feru_check`, `mix_check` y `progression_check` pasan; la
  partida real no cambió. No se jugó con teclado.
- **Conflictos:** `docs/TAREAS.md` (se juntaron las dos versiones a mano: tabla de pedidos, nota de G25, ronda 3).
- **Pendiente o pedidos:** jugar la ronda 3 (la revisa Fabri, salvo la feruquimia); los pendientes de G11, G13, G19,
  G21, G25 y G26 siguen en F5-F7.

### 2026-12-04 · G32 · Generador: datos y buscador · Gabi
- **Rama:** `gabi/g32-generador-datos` (borrada) · **Merge:** `cf7cb0d` · **Estado:** ✅ (prueba automática; no tiene nada para jugar todavía)
- **Qué se hizo:** el catálogo de G31 en código (`MixCatalog`, escrito por `tools/generador/catalogo.py`) y
  `SkillMixer`: si una mezcla sirve, sus 3 o 4 sugeridas con variedad de tipos, qué mover para llegar a una receta,
  qué pide y qué te falta, cuánto cuesta y si el generador ya se abrió.
- **Archivos:** `scripts/progression/mix_catalog.gd`, `scripts/progression/skill_mixer.gd`, `tools/generador/mix_check.gd`,
  `tools/generador/catalogo.py`, `docs/generador-de-habilidades.md`.
- **Cómo se probó:** `mix_check` pasa (162 habilidades, 12.344 mezclas, todas sugieren algo); `progression_check`
  pasa; el juego corre sin errores de script.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** la ventana (G33), programar las habilidades (G34) y la sala (G35).

### 2026-12-04 · G31 · Generador de habilidades: diseño · Gabi
- **Rama:** `gabi/g31-generador-habilidades` (borrada) · **Merge:** `ceba992` · **Estado:** ✅ aprobado por Gabi
- **Qué se hizo:** reglas del generador de habilidades alománticas por mezcla de metales (de 2 a 4 metales, de 10 en 10,
  atium hasta 30 %, cada 10 % pide un nivel del metal, cuesta 2-4 puntos más 1 con atium, se abre en el nivel 20 con
  nivel 2 en 7 metales, pestaña "Mezclas" en K, a futuro se aprende con un NPC), cómo sugiere 3 o 4 por mezcla, y el
  catálogo de 162 habilidades (las 36 de L16 adentro). Todas las tareas pendientes pasan a Gabi; la feruquimia queda
  en espera.
- **Archivos:** `docs/generador-de-habilidades.md`, `tools/generador/catalogo.py` (datos y chequeos), `catalogo.json`,
  `docs/TAREAS.md`.
- **Cómo se probó:** `catalogo.py` chequea las recetas; las 12.344 mezclas posibles sugieren algo (180, solo 2).
  Página de prueba: https://claude.ai/artifact/8sFVsAesthmyYFXuRFHVUm
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** balancear jugando (G34-G35); faltan unos debuffs; qué NPC enseña las mezclas.

### 2026-11-12 · G25 · Más gente en la ciudad · Gabi
- **Rama:** `gabi/g25-gente` (borrada) · **Merge:** `619eef6` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:**
  - **Modelos de MESHY 3D:** 15 ya riggeados pasaron a `assets/meshy/gente` (nobles, damas, alománticos, skaa
    mujeres, chicos y viejos). 13 sin rig pasaron a `assets/skaa` con el esqueleto del Mistborn.
  - **`rig_like_mistborn.py`:** ahora achica los de más de 30 000 triángulos y endereza a la pose T los que vienen con
    los brazos en A. El guardia imperial y el noble 5 venían con el rig propio de Meshy: se les sacó la malla y se
    riggearon igual.
  - **Cuadrillas skaa:** `SkaaCrews` no se creaba desde `7f2ad4b` (4/11); vuelve. En los barrios ricos los que pasean
    son nobles (y algún sirviente). En los obreros hay skaa de todo tipo.
  - **Plaza Central y Mercado:** un vendedor detrás de cada puesto y guardias imperiales en las entradas.
  - **Puestos:** colisión cóncava, para poder pararse detrás del mostrador.
- **Archivos:** `scripts/core/art.gd` (`NOBLES`, `SKAA_PEOPLE`, `VENDORS`, `upright_rig`), `scripts/npc/citizen.gd`
  (`brave`, modelos `res://`), `scripts/npc/gate_forces.gd` (`vendors()`), `scripts/npc/skaa_crews.gd`,
  `scripts/main.gd`, `scripts/world/model_kit.gd`, `tools/blender/rig_like_mistborn.py`,
  `tools/blender/meshy_to_glb.py` (textura adentro del FBX).
- **Cómo se probó:**
  - Fotos en el juego: vendedores detrás del mostrador, nobles en Viviendas de mercaderes, cuadrilla en el Distrito
    Skaa y guardias.
  - FPS en esta máquina: plaza de 41 a 30 y mercado de 51 a 38 (de 11 a 33 personas), barrio noble 46.
  - `quest_check`, `tramo_check`, `taller_check` y `workshop_check` pasan; corre sin errores de script; la
    progresión real sigue en nivel 9.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:**
  - Falta: mayordomo, doncella y cochero (séquitos, G26), `GUARDIA_COMUN_1.skip` (salteado por el nombre) y medir la
    aldea con gente.
  - Los guardias no pelean: son gente que no huye. Si tienen que pelear, hace falta un kit de campeón con sus clips.

### 2026-11-12 · Arreglo · Salir del sótano del taller · Gabi
- **Rama:** `gabi/arreglo-trampilla` (borrada) · **Merge:** `544129a`
- **Qué se hizo:** con la trampilla cerrada arriba no había forma de salir del sótano de la banda (el "[E] Abrir la
  trampilla" solo estaba en la planta baja). Ahora aparece también al pie de la escalera y, si el armario la tapa, lo
  corre.
- **Archivos:** `scripts/world/workshop.gd`, `tools/world/workshop_check.gd` (nuevo).
- **Cómo se probó:** `workshop_check.gd` (con la trampilla cerrada, el cartel aparece abajo y la abre); el juego corre
  sin errores con lo último de Lucho (L8-L12). Gabi quedó encerrado jugando: lo encontró él.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** si después de bajar cambios el juego queda gris, abrir el proyecto una vez en el editor
  (Godot tiene que registrar las clases nuevas).

### 2026-11-11 · Ajustes de poderes · Latón, cobre, bronce y atium después de probarlos · Lucho
- **Rama:** `lucho/ajustes-poderes` (borrada) · **Merge:** `2313b72` · **Estado:** ✅ verificada (jugada por Lucho)
- **Qué se hizo:** lo que salió de probar L8-L11 con Gabi (ver `docs/arbol-de-habilidades.md`). Sosiego suma un aura:
  a 8 m te pegan un 25 % menos seguido y un guardia provocado se olvida en la mitad del tiempo. Cobre: Desvanecerse
  pasa a ser la básica (la nube viene con quemar cobre), Señuelo y Golpe a traición reemplazan a Nube y Silencio.
  Bronce: leer metales es la base, Pulso activo, Anticipar también con el Lord, Ritmo (pegar en el aviso es crítico),
  Cazar (Pulso perturbador + Rastreo) y Resonancia. Atium: Sombras del futuro activa (5 s), Desarme en vez de Golpe
  certero, Monedas guiadas gastan 4 % de atium cada una, Leer la pelea marca en rojo al que te va a pegar.
- **Archivos:** `scripts/allomancy/*_powers.gd`, `metals.gd`, `allomancy.gd`; `scripts/progression/skill_tree.gd`;
  `scripts/npc/npc.gd`, `guard.gd`, `koloss.gd`, `champion.gd`, `allomancer_npc.gd`, `lord_powers.gd` (puntuales);
  `scripts/player/player.gd` (puntual); `scripts/ui/city_map.gd`, `compass_bar.gd`;
  `tools/anim_check/power_rework_check.tscn` (nueva).
- **Pruebas:** `power_rework_check` (24 casos), `progression_check`, `quest_check`, `tramo_check`, `aim_pitch_check`.
- **Ojo:** un guardado con puntos en poderes que ya no existen vuelve al inicio recomendado.

### 2026-11-11 · L8-L12 · Latón, cobre, bronce, atium y sala de pruebas · Lucho
- **Ramas:** `lucho/l8-laton` → `l9-cobre` → `l10-bronce` → `l11-atium` → `l12-sala-pruebas` (apiladas, borradas) ·
  **Merges:** `2cb844b`, `037c20e`, `2951ed7`, `35390d3`, `4f3a342` · **Estado:** ✅ verificada (jugada por Lucho)
- **Qué se hizo:** los poderes de los cuatro metales que faltaban, rediseñados para el juego de hoy (ver
  `docs/arbol-de-habilidades.md`). Latón: Calma, Desaliento, Sosiego, Rendición (mitad de la experiencia), Sosegar
  multitud, Paz absoluta. Cobre: Nube, Silencio, Desvanecerse, Nube compartida, Mente cerrada, Fantasma. Bronce:
  Pulsos, Leer metales, Anticipar, Pulso perturbador, Rastreo, Contrapulso. Atium (2 puntos por nivel): Sombras,
  Esquiva perfecta, Golpe certero, Monedas guiadas, Leer la pelea, Momento eterno (cámara lenta solo fuera de red).
  Base común `MetalPowers` (el cinc pasó a usarla). Los NPC te ven según `Player.concealment` (ahora también guardias,
  koloss, espectros y patrullas de misión). El árbol de K va en dos filas con cada rama hacia su lado. Se fueron
  "Otros metales" y `direct_levels`. Sala de pruebas (Ctrl+F8): menú por metal (F10), escenario y NPC para sus
  poderes, activas en las ranuras, Retroceso rearma.
- **Archivos:** `scripts/allomancy/metal_powers.gd`, `brass_powers.gd`, `copper_powers.gd`, `bronze_powers.gd`,
  `atium_powers.gd` (nuevos), `zinc_powers.gd`, `allomancy.gd` (`drain`), `metals.gd`; `scripts/npc/npc.gd`,
  `guard.gd`, `koloss.gd`, `mist_wraith.gd`, `allomancer_npc.gd`, `champion.gd`, `lord_powers.gd` (puntuales);
  `scripts/player/player.gd` (puntual); `scripts/story/missions/foso_mission.gd`, `contrabando_mission.gd`;
  `scripts/ui/skill_tree_window.gd`, `skill_tree_canvas.gd`, `compass_bar.gd`, `city_map.gd`;
  `scripts/progression/progression.gd`, `skill_tree.gd`; `scripts/training/skill_room.gd`.
- **Cómo se probó:** pruebas sin pantalla por metal y una conjunta con NPC reales; la sala armando los nueve metales;
  `aim_check`, `aim_pitch_check`, `progression_check`, `quest_check` y `tramo_check` pasan; Lucho lo jugó.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** 15 pedidos de animación para Gabi (tabla en TAREAS.md). Arreglado de paso: el alomántico
  que agarraba una moneda que desaparecía tiraba error. Cambiar un punto en K dentro de la sala guarda "todo al
  máximo" (viene de antes). Sigue L13 (diseño de feruquimia).

### 2026-11-10 · L7 · Cinc · Lucho
- **Rama:** `lucho/l7-cinc` (borrada) · **Merge:** `9ca9394` · **Estado:** ✅ verificada (jugada por Lucho; la Ira,
  poco)
- **Qué se hizo:** seis poderes del cinc (diseño de Lucho): Ira, Pánico, Avaricia, Domar, Contagio emocional (pasiva)
  y Tormenta de emociones. Rama: Ira → Contagio; Pánico → Avaricia → Domar; la Tormenta pide Contagio y Domar. `Npc`
  ganó estados de pánico, codicia, lealtad (domado) e ira contra otro NPC que mandan sobre `_think`, para todos los
  NPC sin tocar cada IA; lo que mata un NPC enardecido o domado le da su parte de experiencia al jugador. Los
  `Champion` no se dejan domar. El cinc dejó de subirse directo.
- **Archivos:** `scripts/allomancy/zinc_powers.gd` (nuevo), `scripts/npc/npc.gd` y `champion.gd` (puntuales),
  `scripts/player/player.gd` (puntual: despacha a `ZincPowers`), `scripts/progression/skill_tree.gd`,
  `scripts/ui/skill_tree_window.gd`, `pause_menu.gd`, `docs/arbol-de-habilidades.md`.
- **Cómo se probó:** prueba sin pantalla con NPC reales (huye, va a la moneda, pelea con otro, la experiencia llega,
  el jefe no se deja) y desde el jugador (Tormenta, recarga, Avaricia); `progression_check`, `quest_check` y
  `tramo_check` pasan; Lucho jugó los poderes.
- **Conflictos:** ninguno (develop tenía G9 y G24 de Gabi).
- **Pendiente o pedidos:** 5 pedidos de animación para Gabi (tabla en TAREAS.md). El domado pega con un golpe
  genérico de 12. Sigue L8 (latón).

### 2026-11-10 · L6 · Lugar para la feruquimia · Lucho
- **Rama:** `lucho/l6-feruquimia-lugar` (borrada) · **Merge:** `cbd106e` · **Estado:** ✅ verificada (jugada por Lucho)
- **Qué se hizo:** `SkillTree.skills_of(metal, tree)` filtra por árbol; sin árbol suma los dos, así el nivel del metal
  cuenta alomancia y feruquimia. En K, pestaña Alomancia | Feruquimia (en Feruquimia, aviso de "próximamente" hasta que
  tenga poderes); los puntos libres son los mismos. `SkillTree.test_skills` para poderes de prueba.
- **Archivos:** `scripts/progression/skill_tree.gd`, `scripts/ui/skill_tree_window.gd`, `skill_tree_canvas.gd`,
  `tools/anim_check/progression_check.gd`.
- **Cómo se probó:** `progression_check` (un punto en feruquimia de hierro sube el hierro, gasta de los mismos puntos
  y se guarda); la pestaña sin pantalla; el juego corre sin errores; Lucho la jugó.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** sigue L7 (cinc). Los poderes de feruquimia, en L13-L15.

### 2026-11-10 · L1-L5 · Puntos en poderes (datos, poderes y metal, K lista, K árbol, trucos) · Lucho
- **Ramas:** `lucho/l1-progresion-datos` → `l2-poderes-metal` → `l3-ventana-lista` → `l4-ventana-arbol` →
  `l5-trucos-sala` (apiladas, borradas) · **Merges:** `a176d5c`, `bc25a1b`, `c4a011c`, `f5136dc`, `9b8f46b` ·
  **Estado:** ✅ verificada (jugada por Lucho)
- **Qué se hizo:** los puntos van en cada poder (0-5) y el nivel del metal es la suma. Arrancás con 3 puntos (Empuje,
  Tirón y Moneda de combate) y ganás uno por nivel desde el 4. Para poner un punto, todos los padres del poder en su
  rama necesitan al menos 1; bajar no se puede si otro poder depende de este. Guardado v5 (los viejos quedan en el
  inicio). Cada poder escala con sus puntos (`SkillTree.equiv_level`: Ráfaga 3/7/11/15/19 monedas, Escudo 8-20); el
  metal gasta menos y dura más con su nivel (`METAL_SCALING`). En K: "− n/5 +" en la lista; pips, clic y clic derecho
  en el árbol, con el motivo cuando no se puede. Esc → Personaje: "Todos los poderes al máximo" e "Inicio recomendado".
- **Archivos:** `scripts/progression/progression.gd`, `skill_tree.gd` (recibe `LAYOUTS`),
  `scripts/ui/skill_tree_window.gd`, `skill_tree_canvas.gd`, `skill_row_label.gd`, `metal_list.gd`, `pause_menu.gd`,
  `scripts/allomancy/allomancy.gd`, `steel_iron.gd`, `scripts/training/skill_room.gd`, `scripts/player/player.gd`
  (puntual: `skill_unlocked`, `power_level` y los usos de las fórmulas), `tools/anim_check/progression_check.gd`
  (nuevo), `aim_check.gd`, `aim_pitch_check.gd`, `docs/arbol-de-habilidades.md`.
- **Cómo se probó:** `progression_check` pasa; `aim_check` y `aim_pitch_check` pasan; el juego corre sin errores;
  Lucho jugó las cinco completas.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** G22 (taller, Gabi): el paso "gastar un punto" hoy se da por hecho solo. En red, los
  poderes de los otros jugadores se siguen calculando por nivel de metal hasta L19. Sigue L6.

### 2026-11-10 · G24 · Campamento koloss con modelos propios · Gabi
- **Rama:** `gabi/g24-campamento-koloss` (borrada) · **Merge:** `cd31c50` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** los 13 modelos de Meshy que pasó Gabi, convertidos a tamaño real y alivianados (de hasta 15000 a
  entre 1200 y 4900 triángulos) con `tools/blender/meshy_props_to_glb.py`, en `assets/koloss/campamento/`. El
  campamento (`koloss_camp.gd`) los usa: empalizada de barricadas con tramos caídos, refugios en corros alrededor de las
  fogatas, trono de huesos frente a la hoguera con tambores, tótems con brasas y jaulas, efigies en la entrada, torres
  en el borde, carga de cajones, barriles y jaulas en la entrada, espadones tirados.
- **Archivos:** `assets/koloss/campamento/` y `tools/blender/meshy_props_to_glb.py` (nuevos), `scripts/world/koloss_camp.gd`.
- **Cómo se probó:** fotos (desde arriba, en diagonal, la entrada, el trono, los refugios); el juego corre sin errores;
  `quest_check.gd` pasa. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** ronda 2 (FPS, tambores acostados); carros y huesos propios, si se quieren (GENERAR.md).

### 2026-11-10 · G9 · Spook · Gabi
- **Rama:** `gabi/g9-spook` (borrada) · **Merge:** `ba9a003` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** el modelo de Meshy ("Blindfolded Wanderer", riggeado con Mixamo, con Walking y Running) en
  `assets/meshy/Spook.glb`; NPC junto al taller (`Art.CIVILIANS`, `GateForces.PEOPLE`); `Story.NPCS["spook"]` con
  modelo; su conversación (`Dialogues.LINES["spook"]`) da la misión de la pista de saltos, que antes daba Clubs.
- **Archivos:** `assets/meshy/Spook.glb` (nuevo), `scripts/core/art.gd`, `scripts/npc/gate_forces.gd`,
  `scripts/story/story.gd`, `scripts/story/dialogues.gd`, `tools/story/quest_check.gd`.
- **Cómo se probó:** foto en el taller (con la venda, caminando); se le habla con E; `quest_check.gd` pasa (la pista
  la da Spook); el juego corre sin errores. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** ronda 2; ya se puede hacer la G15 (kandra), que esperaba a Spook.

### 2026-11-10 · G22 · Adaptar a la progresión nueva · Gabi
- **Rama:** `gabi/g22-progresion-nueva` (borrada) · **Merge:** `04527b5` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** con L1-L5 de Lucho, una partida nueva arranca con los 3 puntos puestos y ninguno libre: la misión
  del taller se daba por hecha sola. Ahora, al llegar al paso de gastar un punto, Clubs te entrena hasta tener uno
  libre (nivel 4 en una partida nueva) y la misión termina al gastarlo. Clubs habla de lo que ya sabés. La moneda
  de combate ya viene lista (L1). Los enemigos de las misiones dan menos experiencia: patrulla 35 (heredaba 220 del
  koloss), espectro 40 (antes 90).
- **Archivos:** `scripts/story/` (quest_log, quest_tracker, dialogues, mission), `scripts/npc/mist_wraith.gd`,
  `tools/story/taller_check.gd` (nuevo), `quest_check.gd`, `tramo_check.gd`.
- **Cómo se probó:** `taller_check.gd` (partida nueva, en un archivo aparte), `quest_check.gd`, `tramo_check.gd`; el
  juego corre sin errores; la progresión guardada del jugador quedó intacta. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** decidir al jugar si los maestros sugieren un punto; la dificultad; ver L6 cuando llegue.

### 2026-11-10 · G29 · Muralla rehecha · Gabi
- **Rama:** `gabi/g29-muralla` (borrada) · **Merge:** `3a02a7b` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** `tools/blender/make_luthadel_wall.py` genera seis tramos de 12 m (alto, bajo, con almenas rotas,
  remendado, con contrafuertes, viejo y vencido), torres redonda, cuadrada y rota, y un portón con dos torres,
  rastrillo, matacán y estandarte, con una textura nueva de sillar grande tiznado. `main.gd` arma la muralla con esas
  piezas, sin dos tramos iguales seguidos (semilla propia: no mueve las casas). 12 puertas en `CityPlan.GATE_SPECS`:
  las tres de la historia y nueve con nombre de metal, cada una con camino corto (`Exterior`), dos guardias
  (`GateForces`) y una calle hacia adentro (`CityPlan.main_streets`).
- **Archivos:** `assets/luthadel/muralla/` y la textura `muralla` (nuevos), `make_luthadel_wall.py` y
  `tools/world/wall_check.gd` (nuevos), `make_luthadel_textures.py`, `make_luthadel_kit.py`, `scripts/main.gd`,
  `scripts/world/city_plan.gd`, `exterior.gd`, `model_kit.gd`, `scripts/npc/gate_forces.gd`.
- **Cómo se probó:** las diez piezas pasan `qa_check.py`; `wall_check.gd` (12 puertas, fuera del agua, lejos del foso,
  el campamento y la aldea, cada portón se cruza caminando); el juego corre sin errores; `quest_check.gd` y
  `tramo_check.gd` pasan. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** ronda 2. Los árboles de afuera cambiaron de lugar. Los nombres de las nueve puertas
  nuevas son de metales; si el libro nombra otras, se cambian en `GATE_SPECS`.

### 2026-11-10 · G28 · Casas modulares · Gabi
- **Rama:** `gabi/g28-casas-modulares` (borrada) · **Merge:** `fffd775` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** `tools/blender/make_luthadel_houses.py` arma 48 casas combinando módulos con las texturas de G27:
  24 de barrios buenos (piedra, ladrillo o entramado; torrecilla, torre lateral, mirador, balcón, frontón escalonado,
  arcada o tienda, ala) y 24 skaa (angostas y remendadas; escalera exterior, cobertizo, ropa tendida, tienda
  tapiada, piso corrido, pescante). Los barrios usan 9 de cada 10 casas de este kit (`CityPlan.DISTRICTS`, "kit").
  El pueblo del Camino Sur también. La ruta de los tejados acepta techos más empinados.
- **Archivos:** `assets/luthadel/casas/` (nuevo), `tools/blender/make_luthadel_houses.py` (nuevo),
  `make_luthadel_kit.py`, `scripts/main.gd`, `scripts/world/city_plan.gd`, `model_kit.gd`, `south_village.gd`,
  `scripts/story/missions/tejados_mission.gd`.
- **Cómo se probó:** las 48 casas pasan `qa_check.py`; fotos de los barrios; el juego corre sin errores;
  `quest_check.gd` y `tramo_check.gd` pasan. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** ronda 2 (FPS, techos de la persecución). La muralla, en G29.

### 2026-11-10 · G27 · Piezas propias de Luthadel y plazas góticas · Gabi
- **Rama:** `gabi/g27-casas-plaza` (borrada) · **Merge:** `53ea3f6` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** piezas generadas por código en Blender (sin Meshy), para acercar el juego a las fotos de
  referencia de Gabi (plaza central y plaza de comercio): doce texturas repetibles (sillar, ladrillo, pizarra, teja,
  revoque, madera, lona, adoquín) y catorce modelos (tres casas, caserón y torre góticos, dos fuentes, cadalso, dos
  puestos de lona, carreta, tablón, banco, obelisco). Plaza Central: fuente con la estatua, frentes góticos, puestos,
  carretas, cadalso, obeliscos. Mercado: fuente de tres platos, puestos, casas con tienda, faroles. Paleta de día gris
  con el horizonte rojo (`weather.gd`) y hollín sobre las casas comunes (`main.gd`, SOOT). El pueblo del Camino Sur
  mezcla las casas nuevas.
- **Archivos:** `assets/luthadel/` (nuevo), `tools/blender/make_luthadel_textures.py` y `make_luthadel_kit.py`
  (nuevos), `scripts/main.gd`, `scripts/world/weather.gd`, `scripts/world/south_village.gd`,
  `scripts/story/quest_tracker.gd`, `scripts/story/missions/tejados_mission.gd`, `tools/story/tramo_check.gd`.
- **Cómo se probó:** las catorce piezas pasan `qa_check.py` (sin caras a ras, partes flotando ni normales
  invertidas); fotos; el juego corre sin errores; `quest_check.gd` y `tramo_check.gd` pasan. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** al reservar terrenos para los frentes góticos, las casas comunes quedaron en otro lugar en
  toda la ciudad: revisar en la ronda 2. La paleta de día cambia lo que ve Lucho. Casas modulares, en G28.

### 2026-11-10 · Lista de lo que hay que generar · Gabi
- **Rama:** `gabi/lista-generar` (borrada) · **Merge:** `cf1ad7b`
- **Qué se hizo:** `docs/GENERAR.md`, una sola lista con todo lo que falta generar para lo anotado: personajes con
  nombre (Spook, Yomen), enemigos (violento, lanzamonedas, inquisidor), gente para la ciudad y los pueblos (G25: diez
  modelos), lo que hay que volver a exportar (nena skaa, rugido del koloss), animales (caballos, ganado) y objetos
  (foso G20, pueblos G23, campamento koloss G24, carretas G26), cada uno con su texto para Meshy y para qué sirve.
  TAREAS y PERSONAJES apuntan ahí.
- **Archivos:** `docs/GENERAR.md` (nuevo), `docs/TAREAS.md`, `docs/PERSONAJES.md`.
- **Cómo se probó:** solo documentos.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** Gabi genera lo de la lista; la G9 (Spook) y las demás de modelos esperan eso.

### 2026-11-10 · G8 · Puerta Oeste libre · Gabi
- **Rama:** `gabi/g8-puerta-oeste` (borrada) · **Merge:** `71a7133` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** el Lord Legislador ya no espera en la Puerta Oeste (estaba para probar la pelea); el mapa ya no lo
  marca. La moneda de combate no se tocó: el plan de progresión de Lucho (L1) le da uno de los 3 puntos del inicio.
- **Archivos:** `scripts/npc/gate_forces.gd`, `docs/HISTORIA.md`.
- **Cómo se probó:** recorriendo las tres puertas: la Oeste sin nadie, la Este con sus 7 koloss, la Sur con sus 3
  encapuchados; el juego corre sin errores.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** la moneda libre, al subir L1 (anotado en "Cuando Lucho suba").

### 2026-11-10 · G7 · Campamento koloss · Gabi
- **Rama:** `gabi/g7-campamento-koloss` (borrada) · **Merge:** `fe077b8` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** campamento koloss en un claro al norte del camino de la Puerta Este, centrado en (640, -330) (se
  corrió del punto viejo, que caía sobre el camino): empalizada de estacas rota a tramos, unas 57 tiendas de cuero en
  corros alrededor de fogatas, hoguera en el centro, pilas de huesos, estantes de carne, la carga apilada que llega por
  la entrada y cuatro torres de vigía. Ocho koloss (dos adultos) junto a las fogatas, por GateForces (ahora sabe poner
  koloss). El lugar `campamento` de la historia queda listo.
- **Archivos:** `scripts/world/koloss_camp.gd` (nuevo), `scripts/main.gd`, `scripts/world/exterior.gd`,
  `scripts/npc/gate_forces.gd`, `scripts/story/story.gd`.
- **Cómo se probó:** fotos sin bruma (desde arriba, en diagonal, la entrada, la hoguera y las tiendas); el juego corre
  sin errores. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** modelos propios en G24 (los pasa Gabi); la misión "rastros" (Acto 2) llega con su acto;
  ronda 2.

### 2026-11-10 · G6 (arreglo) · Aldeas del Camino Sur, pueblo grande · Gabi
- **Rama:** `gabi/g6-aldea-grande` (borrada) · **Merge:** `3e41809` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** pedido de Gabi: pueblos chico 50, mediano 100, grande 300 casas; densos, no pobres; con fortificación,
  mansión noble y zona de granjas. Las Aldeas del Camino Sur pasan a pueblo grande: 304 casas (178 adentro de la
  muralla, el resto en arrabales y caseríos), muralla de piedra con torres y entradas, calles en cuadrícula algo
  torcidas, plaza de mercado con campanario, mansión amurallada, campos, corrales con establo, molinos y aserradero.
  Cuatro guardias en las puertas.
- **Archivos:** `scripts/world/south_village.gd` (rehecho), `scripts/npc/gate_forces.gd`.
- **Cómo se probó:** fotos sin bruma; el juego corre sin errores; `quest_check.gd` pasa. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** modelos y animales en G23 (los pasa Gabi); ronda 2.

### 2026-11-10 · G6 · Aldeas del Camino Sur · Gabi
- **Rama:** `gabi/g6-aldeas-sur` (borrada) · **Merge:** `6b645d0` · **Estado:** 🧪 falta revisar (ronda 2)
- **Qué se hizo:** una aldea skaa a los dos lados del camino de la Puerta Sur, centrada en (-20, 715): 22 chozas
  desparramadas (casi todas bajas), plaza con pozo, fogata y caldero, molino, establo, herrería, cuatro campos
  cercados con heno, torre de guardia en la entrada norte y cuadrillas skaa trabajando. Sin árboles ni lomas encima.
  El lugar `camino_sur` de la historia queda listo. También se puso al día `quest_check.gd`, que la G5 había dejado
  vieja (el taller y los corrales cambiaron).
- **Archivos:** `scripts/world/south_village.gd` (nuevo), `scripts/main.gd`, `scripts/world/exterior.gd`,
  `scripts/npc/skaa_crews.gd`, `scripts/story/story.gd`, `tools/story/quest_check.gd`.
- **Cómo se probó:** fotos sin bruma (desde arriba, en diagonal, por el camino y en la plaza); el juego corre sin
  errores; `quest_check.gd` y `tramo_check.gd` pasan. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** ronda 2; modelos propios en G23; la misión "aldea" (Acto 2) llega con su acto.

### 2026-11-10 · G5 · Primer tramo jugable · Gabi
- **Rama:** `gabi/g5-primer-tramo` (borrada) · **Merge:** `35d8ae7` · **Estado:** 🧪 falta revisar (ronda 1)
- **Qué se hizo:** lo jugable de adentro de las misiones (`Mission`, `scripts/story/missions/`). Tejados: ruta de techo
  en techo (sale de los techos reales) con tres de la patrulla detrás. Foso: despertás en el fondo y subís hasta la
  entrada; el preso herido te sigue si lo ayudás (salvar o dejar). Taller: Clubs explica y se gasta el primer punto
  con la progresión de hoy. Las tres secundarias: corrales (pagar, pelear con el capataz y cuatro guardias, o no
  meterse), contrabando (tres cajas sin que te vean) y mensajero (seis espectros). Caer reinicia la misión. Pegarle
  a un guardia ya no pone en guerra a todos los de la ciudad: solo a los de 60 m.
- **Archivos:** `scripts/story/mission.gd` y `scripts/story/missions/` (nuevos), `quest_log.gd`, `dialogues.gd`,
  `quest_tracker.gd`, `scripts/ui/dialogue_box.gd`, `scripts/npc/champion.gd` (cambio puntual).
- **Cómo se probó:** `tools/story/tramo_check.gd` recorre el tramo y pasa; las pruebas ya no tocan la progresión
  guardada (antes, matar enemigos en una prueba sumaba experiencia de verdad). Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** ronda de revisión 1. El primer punto del taller cambia cuando Lucho termine L1-L6.

### 2026-11-10 · G4 · Misiones con los NPC del mapa · Gabi
- **Rama:** `gabi/g4-npc-misiones` (borrada) · **Merge:** `0496a62` · **Estado:** 🧪 falta revisar (ronda 1)
- **Qué se hizo:** las misiones del Acto 1 salen de la historia (`Story.QUESTS`) con sus pasos: ir al lugar y volver
  con quien la dio, que pregunta qué pasó y ahí se elige el final (con sus consecuencias). Las tres primeras
  (tejados, foso, afueras) arrancan solas y se cierran con una narración al llegar; el guardián del bosque, al
  acercarse. Conversaciones escritas a mano para Sazed, Clubs (también da la de Spook), Ham, Breeze, Tesa, Dockson
  y Tindwyl. Bajar a las salas del sótano cumple el paso de los maestros. Se fueron las misiones de prueba.
- **Archivos:** `scripts/story/` (quest_log, dialogues, quest_tracker, story), `scripts/training/training_room.gd`,
  `tools/story/quest_check.gd`.
- **Cómo se probó:** `quest_check.gd` recorre el Acto 1 entero y pasa; el juego corre sin errores. Sin jugar.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** lo jugable de adentro de cada misión es de G5. Ronda de revisión 1. Las partidas viejas
  arrancan de nuevo desde "Sobre los tejados".

### 2026-11-10 · G3 · Espectro de la bruma · Gabi
- **Rama:** `gabi/g3-espectro-bruma` (borrada) · **Merge:** `50d9b37` · **Estado:** 🧪 falta revisar (ronda 1)
- **Qué se hizo:** el modelo de Meshy ("The Marrow Mist": masa de bruma con esqueletos adentro, sin esqueleto propio)
  en `assets/meshy/Espectro.glb`. Como no se puede riggear, lo mueve un shader (`shaders/mist_wraith.gdshader`):
  respira y ondula, se arrastra a tirones, se echa atrás y se lanza (pega en el pico del estirón) y al morir se
  derrite en bruma. Enemigo `MistWraith` (bando de los koloss, 70 de vida, 1,9 a 2,6 m) con cuerpo `WraithRig`.
  Seis en las afueras (camino del oeste y borde del bosque), por GateForces.
- **Archivos:** `scripts/npc/mist_wraith.gd`, `scripts/character/wraith_rig.gd`, `shaders/mist_wraith.gdshader`
  (nuevos), `scripts/core/art.gd`, `scripts/npc/gate_forces.gd`.
- **Cómo se probó:** `tools/world/wraith_check.gd` pasa (se arrastra, se lanza, pega 14, se derrite y desaparece);
  fotos. No se jugó con teclado: Gabi lo deja para revisar al terminar la historia (G21).
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** G21 (revisar cómo se mueve y los FPS). Excepción a la regla de clips reales: este bicho
  no tiene cuerpo para riggear (decisión del 10/11).

### 2026-11-10 · G2 · Foso de ceniza · Gabi
- **Rama:** `gabi/g2-foso-ceniza` (borrada) · **Merge:** `6e9db37` · **Estado:** 🧪 falta revisar (ronda 1)
- **Qué se hizo:** foso de trabajo forzado al oeste de Luthadel (-580, 330): unos 200 m de ancho y 40 m de hondo,
  cuatro paredes con terrazas y rampas en espiral; borde irregular, terrazas que ondulan, espolones que cortan
  terrazas y picos de roca en el fondo; lomas alrededor. Empalizada, torres, barracas, fogatas y carros (Quaternius),
  cuadrillas skaa y 6 soldados. Las lomas del exterior ya no lo tapan. Misiones: cartel en la plaza que se lee con E,
  objetivo escrito bajo la brújula, marcador en pantalla de adónde ir, y segunda misión de prueba de Dockson
  (`prueba_foso`) que te manda al foso.
- **Archivos:** `scripts/world/ash_pit.gd` (nuevo), `city_plan.gd`, `exterior.gd`, `scripts/npc/` (gate_forces,
  skaa_crews), `scripts/story/` (story, quest_log, dialogues, quest_tracker), `scripts/ui/` (waypoint_marker nuevo,
  compass_bar, dialogue_box, hud), `terrain/data` regenerado.
- **Cómo se probó:** `tools/world/pit_check.gd` (se llega caminando al fondo; guardias en su lugar) y
  `tools/story/quest_check.gd` pasan; fotos sin bruma. Gabi lo dio por bueno sin jugar el foso nuevo con teclado.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** modelos propios del foso en G20 (Meshy); el foso queda fuera del mapa de la ciudad (región
  en G6/G7); imágenes de referencia del foso, si llegan, para retocarlo. `story_check` falla por los poderes del
  final (no es de esta tarea).

### 2026-11-09 · G1 · Conversaciones, cuaderno, marcas del mapa y guardado · Gabi
- **Rama:** `gabi/g1-dialogos-guardado` (borrada) · **Merge:** `995558a`
- **Qué se hizo:** conversaciones con opciones y "[E] Hablar con"; estado de la historia con misiones por pasos;
  cuaderno (J); brújula arriba; marcas en mapa y minimapa con flechas al borde y tipos que se ocultan; quien tiene
  una misión para darte figura en mapa, brújula y cuaderno; tres partidas con pantalla de inicio y Esc → Partidas,
  guardado al terminar misión y al salir. El mapa ahora muestra las casas sin bruma. Misión de prueba `prueba_plaza`
  (Dockson y el cartel de la plaza).
- **Archivos:** `scripts/story/` (quest_log, dialogues, quest_tracker, save_slots), `scripts/ui/` (dialogue_box,
  journal_window, compass_bar, start_screen, city_map, hud, pause_menu), `scripts/main.gd`, `scripts/core/input_setup.gd`
- **Cómo se probó:** `tools/story/quest_check.gd` pasa completo; Gabi la jugó: misión, mapa y partidas andan.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** marcas de rumor ("?") y misiones reales en G5; mapa de región con G6/G7; red (L21).
  La plaza sale oscura en la foto del mapa. Toca `hud.gd`, `pause_menu.gd` y `city_map.gd` (interfaz, cerca de Lucho).

### 2026-11-09 · G0 · Base para repartir las tareas · Gabi
- **Rama:** `escenarios-y-jugabilidad` (anterior a este sistema; borrada el 2026-11-10, ya estaba toda en develop) · **Commit:** `d9bba6a`, develop
  avanzado sin merge
- **Qué se hizo:** capa de la bruma de Vin hecha en Blender, plan de progresión por poderes
  (`docs/PLAN_PROGRESION.md`), tareas de cada uno (`docs/TAREAS.md`) y skills de Blender del proyecto.
- **Cómo se probó:** el juego corre sin ventana sin errores de script.
- **Conflictos:** ninguno.
- **Pendiente o pedidos:** Lucho arranca con L1.
