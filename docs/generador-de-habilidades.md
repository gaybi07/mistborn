# Generador de habilidades alománticas — diseño (G31, borrador)

Un creador de habilidades por mezcla de metales. Elegís de 2 a 4 metales con sus porcentajes y te sugiere 3 o 4
habilidades de esa mezcla; o buscás una habilidad y ves con qué receta se hace y qué te pide. Decidido con Gabi el
2026-12-03 (rondas de preguntas de G31). Los números son provisorios hasta balancear jugando.

## Reglas

| Tema | Regla |
|---|---|
| Qué es | **Se suma** a los árboles de K (no los reemplaza): los árboles enseñan cada metal; el generador, la mezcla. Ninguna habilidad copia un poder de los árboles; si se parece a uno, lleva una diferencia clave. |
| Cuándo se abre | **Nivel 20 del jugador** y **nivel 2 o más en al menos 7 de los 9 metales** (14 puntos: quedan 6 para mezclar). Antes pedía nivel 3, pero 7 × 3 = 21 puntos y en el nivel 20 hay 20. |
| Recetas | De **2 a 4 metales**, porcentajes **de 10 en 10** que suman 100. El atium, **hasta 30 %**. Un solo metal al 100 % no es receta: eso es su árbol. Cada habilidad tiene **una receta exacta**. |
| Qué pide | Cada 10 % de un metal pide 1 nivel de ese metal (el 100 % sería nivel 10). Ejemplo: 20 % hierro, 10 % cinc, 70 % cobre pide hierro 2, cinc 1 y cobre 7. Sin puntos en un metal no se puede usar ninguna receta que lo lleve. Antes era cada 5 %: una receta 50/50 pedía 20 puntos en dos metales y recién se podía usar hacia el nivel 40. |
| Cuánto cuesta | Puntos, como cualquier poder: **2** con dos metales, **3** con tres, **4** con cuatro, **+1 con atium**. Se suben del 1 al 5 con + y −. |
| Fuerza | La receta es fija; la fuerza sale del nivel de la habilidad (1-5). Se balancea jugando: lo que importa es que cada una sea **una ventaja clara y específica**, no más daño a secas. |
| Qué gasta | Al usarla se encienden **todos los metales de la receta** y se gastan en proporción a sus porcentajes. Si falta reserva de alguno, no sale y dice cuál. |
| Pasivas | Andan mientras quemás **todos** los metales de su receta a la vez. |
| Tipos | **Activa**, **Pasiva**, **Buff** (activa que te mejora a vos o a tus aliados un rato) y **Debuff** (activa que castiga a enemigos). Las activas, buffs y debuffs van a las ranuras y tienen recarga. |
| Dónde viven | Una pestaña nueva de K, **"Mezclas"**, con su receta a la vista. **A futuro se aprenden con un NPC** (un maestro); por ahora, desde la ventana del generador (G33). |
| Combinados de L16 | Salen de los árboles básicos y pasan acá como recetas de 2 metales (marcadas "L16"). L16 se cierra dentro del generador. |
| Nombres | En castellano, con tono de Mistborn, cortos y que digan qué hacen. |

## Cómo sugiere

1. Mezcla elegida (por ejemplo 20 % hierro, 10 % cinc, 70 % cobre).
2. Candidatas: las habilidades cuya receta usa **solo metales de la mezcla** (todos o parte).
3. Se ordenan por **parecido**: la suma de las diferencias de porcentaje, metal por metal (0 = la receta exacta).
4. Se muestran **3 o 4**, buscando variedad: primero la más parecida de cada tipo (activa, pasiva, buff, debuff) y
   después las más parecidas que falten.
5. Cada sugerida dice **qué mover para llegar** ("subí el cobre al 80 %, sacá el cinc") y si te alcanzan los niveles.
6. Al revés: buscás una habilidad por nombre o por tipo y ves su receta, su costo y lo que te falta.

Probado con las 12.344 mezclas posibles (de 2 a 4 metales, de 10 en 10, atium hasta 30 %): todas sugieren algo; 180
sugieren 2 en vez de 3 (las de dos metales de los pares que tienen 2 recetas). Página para probar mezclas:
https://claude.ai/artifact/8sFVsAesthmyYFXuRFHVUm

## Catálogo

162 habilidades: 84 de dos metales (las 36 de L16 y 48 nuevas, al menos una por cada uno de los 36 pares), 54 de
tres y 24 de cuatro. Por tipo: 63 activas, 46 pasivas, 33 buffs y 20 debuffs. Se pueden sumar más.

La tabla la escribe `tools/generador/catalogo.py` (que además chequea las reglas); para cambiar una habilidad, se
edita ahí y se corre `python tools/generador/catalogo.py escribir`.

## En el código (G32)

- `scripts/progression/mix_catalog.gd` (`MixCatalog.SKILLS`): el catálogo; lo escribe `catalogo.py escribir`.
- `scripts/progression/skill_mixer.gd` (`SkillMixer`): `mix_error` (si una mezcla sirve), `suggest` (las 3 o 4 de una
  mezcla), `moves` (qué mover para llegar a una receta), `requirements` y `missing` (qué pide y qué te falta), `cost`,
  `unlocked` y `unlock_missing` (la apertura).
- `tools/generador/mix_check.gd`: recorre las 12.344 mezclas y chequea las reglas.

## Para decidir

- ¿Faltan debuffs? Hoy son 20 (la idea era ~25).
- Gestos: cada activa, buff y debuff necesita su clip real (G34).
- ¿Qué NPC enseña las mezclas y dónde está?
- Balance de cada una al programarla (G34) y probarla en la sala (G35).

<!-- catálogo: lo escribe tools/generador/catalogo.py; no editar a mano -->

### Dos metales

| # | Habilidad | Receta | Tipo | Cuesta | Pide (nivel del metal) | Qué hace |
|---|---|---|---|---|---|---|
| 1 | Moneda reforzada (L16) | 50 % acero · 50 % peltre | Pasiva | 2 | acero 5, peltre 5 | La Moneda de combate y la Ráfaga pegan un 40 % más y tumban a quien no se cubre. |
| 2 | Impulso explosivo (L16) | 60 % peltre · 40 % acero | Activa | 2 | acero 4, peltre 6 | Salto de acero que al aterrizar suelta una patada de peltre: aturde y empuja a los que están cerca. |
| 3 | Lluvia de acero (L16) | 80 % acero · 20 % peltre | Activa | 2 | acero 8, peltre 2 | Un anillo de monedas a tu alrededor que sale disparado con fuerza de peltre: el doble de daño que la Ráfaga. |
| 4 | Balanceo veloz (L16) | 50 % hierro · 50 % peltre | Pasiva | 2 | hierro 5, peltre 5 | Colgada del Gancho o tirando de un ancla ganás velocidad y no gastás aguante. |
| 5 | Tirón de fuerza (L16) | 60 % hierro · 40 % peltre | Activa | 2 | hierro 6, peltre 4 | Arrastrás a un enemigo pesado (un koloss) sin que te mueva, y le pegás cuando llega. |
| 6 | Gancho de titán (L16) | 70 % peltre · 30 % hierro | Activa | 2 | hierro 3, peltre 7 | Tirás de un ancla y salís como proyectil: atropellás y tumbás a todo lo que hay en el camino. |
| 7 | Vuelo fino (L16) | 50 % acero · 50 % hierro | Pasiva | 2 | acero 5, hierro 5 | Al pasar de empujar a tirar (o al revés) no perdés nada de velocidad. |
| 8 | Doble ancla (L16) | 60 % acero · 40 % hierro | Activa | 2 | acero 6, hierro 4 | Empujás una cosa y tirás de otra a la vez: te quedás quieta en el aire 4 s, apuntando. |
| 9 | Maestría del cielo (L16) | 60 % hierro · 40 % acero | Buff | 2 | acero 4, hierro 6 | 15 s de vuelo gastando la mitad de acero y hierro. |
| 10 | Puntería (L16) | 50 % acero · 50 % estaño | Pasiva | 2 | acero 5, estaño 5 | Ves la trayectoria de tus monedas antes de tirarlas. |
| 11 | Anclas lejanas (L16) | 70 % estaño · 30 % acero | Pasiva | 2 | acero 3, estaño 7 | Las anclas de metal se ven resaltadas hasta 60 m, aun de noche y en la bruma. |
| 12 | Tiro perfecto (L16) | 70 % acero · 30 % estaño | Activa | 2 | acero 7, estaño 3 | Una moneda que siempre va a la cabeza: crítico seguro hasta 60 m. |
| 13 | Ojo de imán (L16) | 50 % hierro · 50 % estaño | Pasiva | 2 | hierro 5, estaño 5 | Ves las anclas para tirar hasta 80 m. |
| 14 | Anclas ocultas (L16) | 70 % estaño · 30 % hierro | Pasiva | 2 | hierro 3, estaño 7 | Ves el metal escondido: herrajes dentro de las paredes y armas guardadas. |
| 15 | Mapa de anclas (L16) | 70 % hierro · 30 % estaño | Activa | 2 | hierro 7, estaño 3 | Marca en la brújula todas las anclas útiles a 100 m durante 20 s. |
| 16 | Reflejos (L16) | 50 % peltre · 50 % estaño | Pasiva | 2 | peltre 5, estaño 5 | La ventana del parry dura el doble y te recuperás antes de cada golpe. |
| 17 | Contraataque (L16) | 60 % peltre · 40 % estaño | Buff | 2 | peltre 6, estaño 4 | 4 s: si te pegan cuerpo a cuerpo, devolvés el golpe al instante. |
| 18 | Sentidos de guerrero (L16) | 60 % estaño · 40 % peltre | Buff | 2 | peltre 4, estaño 6 | 10 s: ves venir cada golpe (marca roja) y esquivar te cuesta la mitad de aguante. |
| 19 | Golpe preciso (L16) | 90 % peltre · 10 % atium | Pasiva | 3 | peltre 9, atium 1 | Tus golpes cuerpo a cuerpo no fallan ni se bloquean. |
| 20 | Esquiva y contragolpe (L16) | 80 % peltre · 20 % atium | Activa | 3 | peltre 8, atium 2 | 3 s: esquivás el próximo golpe y respondés con un crítico. |
| 21 | Danza de batalla (L16) | 70 % peltre · 30 % atium | Buff | 3 | peltre 7, atium 3 | 8 s: cada golpe tuyo es crítico y cada golpe que te tiran lo esquivás. |
| 22 | Moneda certera (L16) | 90 % acero · 10 % atium | Pasiva | 3 | acero 9, atium 1 | La Moneda de combate se corrige sola hacia el enemigo más cercano a la mira. |
| 23 | Disparo que rebota (L16) | 80 % acero · 20 % atium | Activa | 3 | acero 8, atium 2 | Una moneda que rebota entre hasta 4 enemigos. |
| 24 | Tormenta guiada (L16) | 70 % acero · 30 % atium | Activa | 3 | acero 7, atium 3 | 12 monedas, cada una a un enemigo distinto, que no fallan. |
| 25 | Rastreo fino (L16) | 50 % estaño · 50 % bronce | Pasiva | 2 | estaño 5, bronce 5 | El pulso de bronce te dice a qué distancia y a qué altura está cada alomántico. |
| 26 | Seguir a un alomante (L16) | 60 % bronce · 40 % estaño | Activa | 2 | estaño 4, bronce 6 | Marcás a un alomántico: 30 s ves su rastro aunque deje de quemar. |
| 27 | Caza (L16) | 60 % estaño · 40 % bronce | Buff | 2 | estaño 6, bronce 4 | 20 s: vas más rápido hacia el último alomántico que sentiste y le pegás un 25 % más. |
| 28 | Escudo y rastreo (L16) | 50 % cobre · 50 % bronce | Pasiva | 2 | cobre 5, bronce 5 | Con cobre encendido seguís sintiendo los pulsos de bronce. |
| 29 | Nube con alarma (L16) | 60 % cobre · 40 % bronce | Pasiva | 2 | cobre 6, bronce 4 | Si un alomántico entra en tu nube, te avisa y lo marca. |
| 30 | Nube invisible (L16) | 70 % cobre · 30 % bronce | Buff | 2 | cobre 7, bronce 3 | 15 s: tu nube no la encuentra nadie, ni con Cazar. |
| 31 | Mano doble (L16) | 50 % cinc · 50 % latón | Activa | 2 | cinc 5, latón 5 | A un NPC le apagás el miedo y le encendés la ira: se lanza contra el enemigo que elijas. |
| 32 | Emociones encadenadas (L16) | 60 % cinc · 40 % latón | Debuff | 2 | cinc 6, latón 4 | Lo que le hacés a uno (ira o calma) salta a los 3 más cercanos. |
| 33 | Dominio total (L16) | 60 % latón · 40 % cinc | Activa | 2 | cinc 4, latón 6 | Un NPC (no un jefe) queda a tus órdenes 60 s: pelea, se rinde o huye cuando digas. |
| 34 | Paso de humo (L16) | 50 % estaño · 50 % cobre | Pasiva | 2 | estaño 5, cobre 5 | Tus pasos no hacen ruido: los guardias no te oyen llegar. |
| 35 | Sigilo silencioso (L16) | 60 % cobre · 40 % estaño | Buff | 2 | estaño 4, cobre 6 | 15 s: oís a todos a 30 m y nadie te oye a vos. |
| 36 | Sombra (L16) | 70 % cobre · 30 % estaño | Buff | 2 | estaño 3, cobre 7 | 10 s: en la oscuridad o la bruma nadie te ve a más de 4 m. |
| 37 | Provocación de acero | 50 % acero · 50 % cinc | Debuff | 2 | acero 5, cinc 5 | La moneda que pega enardece: el golpeado viene a buscarte sin cubrirse (recibe un 25 % más). |
| 38 | Disparo de furia | 70 % acero · 30 % cinc | Activa | 2 | acero 7, cinc 3 | Empujás a un enemigo contra otro: quedan peleándose entre ellos 6 s. |
| 39 | Empujón calmante | 60 % acero · 40 % latón | Activa | 2 | acero 6, latón 4 | Un empujón suave que aleja a un enemigo y lo deja calmo 8 s. |
| 40 | Disuasión | 60 % latón · 40 % acero | Pasiva | 2 | acero 4, latón 6 | Los enemigos que empujaste tardan más en volver a atacarte (un 30 % menos seguido). |
| 41 | Disparo fantasma | 60 % acero · 40 % cobre | Activa | 2 | acero 6, cobre 4 | Una moneda que no se oye: el golpeado no sabe de dónde vino y no te busca. |
| 42 | Empuje oculto | 70 % cobre · 30 % acero | Pasiva | 2 | acero 3, cobre 7 | Tus empujes y tus monedas no los siente el bronce ajeno. |
| 43 | Contraempuje | 50 % acero · 50 % bronce | Pasiva | 2 | acero 5, bronce 5 | Cuando sentís que un alomántico empuja, tu próximo empujón sale el doble de fuerte. |
| 44 | Golpe al pulso | 70 % acero · 30 % bronce | Activa | 2 | acero 7, bronce 3 | Una moneda al alomántico que estás sintiendo, aunque esté detrás de una pared. |
| 45 | Arrastre furioso | 60 % hierro · 40 % cinc | Activa | 2 | hierro 6, cinc 4 | Traés a un enemigo y llega enardecido contra el más cercano de los suyos. |
| 46 | Señuelo de metal | 60 % cinc · 40 % hierro | Debuff | 2 | hierro 4, cinc 6 | Tirás de las armas de un grupo y las dejás en el piso: se pelean por ellas. |
| 47 | Desarme manso | 50 % hierro · 50 % latón | Activa | 2 | hierro 5, latón 5 | Le sacás el arma a un enemigo y queda calmo: no va a buscarla. |
| 48 | Tirón sereno | 70 % latón · 30 % hierro | Pasiva | 2 | hierro 3, latón 7 | Lo que arrastrás con el hierro llega aplacado: no te ataca enseguida. |
| 49 | Tirón sigiloso | 60 % hierro · 40 % cobre | Activa | 2 | hierro 6, cobre 4 | Un arrastre que el enemigo no siente venir: llega aturdido el doble de tiempo. |
| 50 | Gancho en sombra | 60 % cobre · 40 % hierro | Pasiva | 2 | hierro 4, cobre 6 | Usar el Gancho no te saca de la nube ni te delata. |
| 51 | Imán de alomantes | 50 % hierro · 50 % bronce | Activa | 2 | hierro 5, bronce 5 | Traés hacia vos al alomántico que estás sintiendo, aunque esté tras una pared. |
| 52 | Lectura del tirón | 70 % bronce · 30 % hierro | Pasiva | 2 | hierro 3, bronce 7 | Sentís cuándo alguien va a tirar de tu metal y te soltás solo. |
| 53 | Tirón certero | 90 % hierro · 10 % atium | Pasiva | 3 | hierro 9, atium 1 | El Tirón básico agarra siempre lo que querías, aunque esté medio tapado. |
| 54 | Ancla del futuro | 70 % hierro · 30 % atium | Activa | 3 | hierro 7, atium 3 | Tirás de donde va a estar un enemigo: lo traés aunque esté corriendo, y llega aturdido. |
| 55 | Rugido de guerra | 60 % peltre · 40 % cinc | Buff | 2 | peltre 6, cinc 4 | 10 s: vos y tus aliados cercanos pegan un 20 % más y no se asustan. |
| 56 | Furia contagiosa | 60 % cinc · 40 % peltre | Debuff | 2 | peltre 4, cinc 6 | Los enemigos a 8 m se enardecen y bajan la guardia (reciben un 30 % más). |
| 57 | Calma de hierro | 50 % peltre · 50 % latón | Pasiva | 2 | peltre 5, latón 5 | Lo emocional ajeno no te saca del combate: tambaleás la mitad. |
| 58 | Golpe sedante | 60 % latón · 40 % peltre | Activa | 2 | peltre 4, latón 6 | Un golpe que aturde y deja calmo al enemigo 6 s. |
| 59 | Golpe callado | 50 % peltre · 50 % cobre | Pasiva | 2 | peltre 5, cobre 5 | Tus golpes cuerpo a cuerpo no alertan a los NPC cercanos. |
| 60 | Embestida fantasma | 60 % peltre · 40 % cobre | Activa | 2 | peltre 6, cobre 4 | Una embestida desde tu nube: el golpeado no te ve venir (crítico). |
| 61 | Instinto del cazador | 50 % peltre · 50 % bronce | Pasiva | 2 | peltre 5, bronce 5 | Sentís cuándo un alomántico aviva peltre: su próximo golpe te hace la mitad. |
| 62 | Golpe al quemar | 70 % peltre · 30 % bronce | Activa | 2 | peltre 7, bronce 3 | Un golpe que, si el enemigo está quemando metales, se los apaga 3 s. |
| 63 | Leer la ira | 60 % estaño · 40 % cinc | Pasiva | 2 | estaño 6, cinc 4 | Ves sobre cada NPC qué emoción tiene: ira, miedo o calma. |
| 64 | Ira encendida | 60 % cinc · 40 % estaño | Debuff | 2 | estaño 4, cinc 6 | Un NPC encandilado y enardecido a la vez: ataca a lo que tenga más cerca. |
| 65 | Calma atenta | 50 % estaño · 50 % latón | Buff | 2 | estaño 5, latón 5 | 15 s: los NPC que te ven no se alarman y vos los oís a todos. |
| 66 | Ojos cansados | 60 % latón · 40 % estaño | Debuff | 2 | estaño 4, latón 6 | Aplacás los sentidos de un NPC: te detecta desde la mitad de distancia 20 s. |
| 67 | Visión del instante | 80 % estaño · 20 % atium | Buff | 3 | estaño 8, atium 2 | 5 s: ves la trayectoria de cada proyectil y golpe que viene hacia vos. |
| 68 | Ojo del futuro | 90 % estaño · 10 % atium | Pasiva | 3 | estaño 9, atium 1 | Ves una sombra de dónde va a estar el enemigo que mirás. |
| 69 | Ira sin origen | 50 % cinc · 50 % cobre | Debuff | 2 | cinc 5, cobre 5 | Enardecés a un grupo sin que sepan que fuiste vos: se pelean entre ellos. |
| 70 | Calor oculto | 60 % cobre · 40 % cinc | Pasiva | 2 | cinc 4, cobre 6 | Tu cinc no lo siente el bronce ajeno. |
| 71 | Pulso de furia | 50 % cinc · 50 % bronce | Debuff | 2 | cinc 5, bronce 5 | Enardecés a todos los alománticos que sentís (40 m). |
| 72 | Lectura del pulso | 60 % bronce · 40 % cinc | Pasiva | 2 | cinc 4, bronce 6 | Ves qué emoción quiere provocarte un Aplacador o un Enardecedor y te dura la mitad. |
| 73 | Ira guiada | 80 % cinc · 20 % atium | Activa | 3 | cinc 8, atium 2 | El NPC enardecido ataca al enemigo exacto que marcás. |
| 74 | Furia del instante | 70 % cinc · 30 % atium | Buff | 3 | cinc 7, atium 3 | 6 s: cada golpe enardece al golpeado, que se descubre (recibe un 50 % más). |
| 75 | Calma invisible | 60 % latón · 40 % cobre | Debuff | 2 | latón 6, cobre 4 | Aplacás a un grupo sin que el bronce lo sienta ni sepan que fuiste vos. |
| 76 | Nube serena | 50 % latón · 50 % cobre | Pasiva | 2 | latón 5, cobre 5 | Los enemigos que entran a tu nube se calman: atacan más lento. |
| 77 | Calmar alomantes | 50 % latón · 50 % bronce | Debuff | 2 | latón 5, bronce 5 | Aplacás a todos los alománticos que sentís: no pueden avivar 8 s. |
| 78 | Paz en el pulso | 60 % bronce · 40 % latón | Pasiva | 2 | latón 4, bronce 6 | Los alománticos que sentís quemar no se enojan con vos al verte. |
| 79 | Calma del futuro | 80 % latón · 20 % atium | Activa | 3 | latón 8, atium 2 | Calmás al enemigo justo antes de que ataque: su golpe no sale. |
| 80 | Rendición segura | 70 % latón · 30 % atium | Activa | 3 | latón 7, atium 3 | Hacés rendirse a un enemigo con menos de la mitad de la vida. |
| 81 | Nube del futuro | 80 % cobre · 20 % atium | Pasiva | 3 | cobre 8, atium 2 | Tu nube también tapa tu atium: nadie ve tus sombras del futuro. |
| 82 | Paso adelantado | 70 % cobre · 30 % atium | Activa | 3 | cobre 7, atium 3 | Desaparecés de la vista y aparecés 6 m más adelante, donde nadie te esperaba. |
| 83 | Pulso del futuro | 80 % bronce · 20 % atium | Pasiva | 3 | bronce 8, atium 2 | El bronce te avisa de un poder un segundo antes (el doble que Anticipar). |
| 84 | Romper el atium | 70 % bronce · 30 % atium | Debuff | 3 | bronce 7, atium 3 | Un pulso que anula el atium de los enemigos a 15 m durante 6 s. |

### Tres metales

| # | Habilidad | Receta | Tipo | Cuesta | Pide (nivel del metal) | Qué hace |
|---|---|---|---|---|---|---|
| 1 | Lluvia de anclas | 40 % acero · 40 % hierro · 20 % peltre | Activa | 3 | acero 4, hierro 4, peltre 2 | Empujás y tirás de todas las monedas a 10 m a la vez: giran a tu alrededor y salen disparadas. |
| 2 | Meteoro | 50 % acero · 30 % hierro · 20 % peltre | Activa | 3 | acero 5, hierro 3, peltre 2 | Desde lo alto te tirás contra un ancla del piso: impacto en área que crece con la altura. |
| 3 | Ojo de tirador | 50 % acero · 30 % estaño · 20 % hierro | Pasiva | 3 | acero 5, hierro 2, estaño 3 | Ves las trayectorias de tus monedas y de las ajenas, a tiempo para empujarlas. |
| 4 | Francotiradora | 60 % acero · 20 % peltre · 20 % estaño | Buff | 3 | acero 6, peltre 2, estaño 2 | 10 s quieta: tus monedas llegan el doble de lejos y pegan un 50 % más. |
| 5 | Brutal precisión | 50 % peltre · 30 % estaño · 20 % hierro | Buff | 3 | hierro 2, peltre 5, estaño 3 | 10 s: tus golpes buscan el punto débil: un 30 % más y rompen la guardia. |
| 6 | Remolino de metal | 40 % acero · 40 % hierro · 20 % atium | Activa | 4 | acero 4, hierro 4, atium 2 | 8 monedas que te orbitan y salen solas contra quien se acerca, sin fallar. |
| 7 | Cometa | 50 % peltre · 30 % acero · 20 % atium | Activa | 4 | acero 3, peltre 5, atium 2 | Te lanzás con acero y caés con peltre justo donde va a estar el enemigo. |
| 8 | Bailarina de sombras | 40 % peltre · 40 % estaño · 20 % atium | Buff | 4 | peltre 4, estaño 4, atium 2 | 6 s: esquivás todo lo cuerpo a cuerpo y contestás cada esquive. |
| 9 | Titiritera | 40 % cinc · 40 % latón · 20 % cobre | Activa | 3 | cinc 4, latón 4, cobre 2 | Tomás a un NPC desde tu nube: nadie sabe que lo manejás (60 s). |
| 10 | Pánico en el pulso | 40 % cinc · 30 % latón · 30 % bronce | Debuff | 3 | cinc 4, latón 3, bronce 3 | A todos los alománticos que sentís: el miedo les apaga los metales 4 s. |
| 11 | Lectura de multitudes | 40 % estaño · 30 % cinc · 30 % latón | Pasiva | 3 | estaño 4, cinc 3, latón 3 | Ves las emociones de toda la gente a 30 m y quién es fácil de domar. |
| 12 | Velo perfecto | 40 % cobre · 30 % estaño · 30 % bronce | Buff | 3 | estaño 3, cobre 4, bronce 3 | 15 s: nadie te detecta, ni con bronce, ni con estaño, ni con Cazar. |
| 13 | Vigía oculta | 40 % cobre · 40 % bronce · 20 % latón | Pasiva | 3 | latón 2, cobre 4, bronce 4 | Dentro de tu nube tus aliados no se asustan ni se enojan. |
| 14 | Cazadora de humos | 50 % bronce · 30 % cobre · 20 % cinc | Activa | 3 | cinc 2, cobre 3, bronce 5 | Rompés la nube de un Humeador y lo enardecés contra sus aliados. |
| 15 | Bala silenciosa | 50 % acero · 30 % cobre · 20 % bronce | Activa | 3 | acero 5, cobre 3, bronce 2 | Una moneda al alomántico que sentís: no la siente venir y no puede esquivarla. |
| 16 | Garfio fantasma | 50 % hierro · 30 % cobre · 20 % bronce | Activa | 3 | hierro 5, cobre 3, bronce 2 | Tirás de un alomántico escondido y lo sacás de su nube. |
| 17 | Asesina | 40 % peltre · 40 % cobre · 20 % estaño | Pasiva | 3 | peltre 4, estaño 2, cobre 4 | Con cobre y estaño encendidos, un 80 % más contra quien no te ve. |
| 18 | Empujón del berserker | 40 % acero · 40 % cinc · 20 % peltre | Activa | 3 | acero 4, peltre 2, cinc 4 | Empujás a un enemigo enardecido: vuela el doble y cae aturdido. |
| 19 | Abrazo de hierro | 40 % hierro · 30 % peltre · 30 % latón | Activa | 3 | hierro 4, peltre 3, latón 3 | Traés a un enemigo, lo sujetás y se calma: queda rendido 4 s. |
| 20 | Disparo de seda | 40 % acero · 40 % latón · 20 % cobre | Activa | 3 | acero 4, latón 4, cobre 2 | Una moneda que no hiere: calma al que toca y lo deja confundido 6 s. |
| 21 | Enjambre furioso | 40 % hierro · 40 % cinc · 20 % bronce | Debuff | 3 | hierro 4, cinc 4, bronce 2 | Tirás del metal de los alománticos que sentís: llegan enardecidos entre ellos. |
| 22 | Guardia de hierro | 40 % peltre · 30 % cinc · 30 % latón | Buff | 3 | peltre 4, cinc 3, latón 3 | 10 s: los enemigos cerca se enardecen contra vos y vos aguantás el doble. |
| 23 | Rastro del futuro | 40 % estaño · 40 % bronce · 20 % atium | Pasiva | 4 | estaño 4, bronce 4, atium 2 | Ves por dónde va a pasar un alomántico que sentís. |
| 24 | Sombra adelantada | 50 % cobre · 30 % estaño · 20 % atium | Buff | 4 | estaño 3, cobre 5, atium 2 | 8 s: cada vez que te ven, ya no estás: te corrés sola un paso. |
| 25 | Instinto de enjambre | 40 % cinc · 40 % bronce · 20 % atium | Debuff | 4 | cinc 4, bronce 4, atium 2 | Los alománticos que sentís atacan antes de tiempo y fallan. |
| 26 | Ojo del halcón | 40 % acero · 40 % estaño · 20 % bronce | Pasiva | 3 | acero 4, estaño 4, bronce 2 | Ves a los Lanzamonedas por su pulso, y tus monedas ganan contra las suyas. |
| 27 | Red de anclas | 40 % hierro · 40 % estaño · 20 % bronce | Activa | 3 | hierro 4, estaño 4, bronce 2 | Marcás las anclas cerca de un alomántico: lo podés arrastrar contra ellas. |
| 28 | Cuerpo atento | 40 % peltre · 30 % estaño · 30 % bronce | Pasiva | 3 | peltre 4, estaño 3, bronce 3 | Sentís cada golpe que viene por la espalda y te das vuelta a tiempo. |
| 29 | Huida invisible | 40 % cobre · 30 % acero · 30 % hierro | Activa | 3 | acero 3, hierro 3, cobre 4 | Un salto de acero desde tu nube: los que te seguían te pierden. |
| 30 | Golpe sin rastro | 40 % peltre · 40 % cobre · 20 % cinc | Activa | 3 | peltre 4, cinc 2, cobre 4 | Un golpe que enardece y nadie sabe de dónde vino: el golpeado ataca a un compañero. |
| 31 | Susurro | 40 % latón · 30 % estaño · 30 % cobre | Activa | 3 | estaño 3, latón 4, cobre 3 | Calmás a un guardia en silencio: deja su puesto sin dar la alarma. |
| 32 | Marca de acero | 40 % acero · 40 % estaño · 20 % hierro | Debuff | 3 | acero 4, hierro 2, estaño 4 | Marcás a un enemigo: tus monedas lo buscan solas 15 s. |
| 33 | Coraza de monedas | 40 % acero · 40 % peltre · 20 % hierro | Buff | 3 | acero 4, hierro 2, peltre 4 | Monedas pegadas al cuerpo: 10 s recibís un 40 % menos de los golpes. |
| 34 | Martillo de hierro | 50 % hierro · 30 % peltre · 20 % acero | Activa | 3 | acero 2, hierro 5, peltre 3 | Traés una farola o una reja y la usás para golpear en área. |
| 35 | Pulso de acero | 40 % acero · 40 % bronce · 20 % estaño | Activa | 3 | acero 4, estaño 2, bronce 4 | Un empujón que sale contra todos los alománticos que sentís a la vez. |
| 36 | Desarme del futuro | 60 % hierro · 20 % estaño · 20 % atium | Activa | 4 | hierro 6, estaño 2, atium 2 | Le sacás el arma justo cuando va a pegar: el golpe no sale. |
| 37 | Sangre fría | 50 % latón · 30 % peltre · 20 % estaño | Buff | 3 | peltre 3, estaño 2, latón 5 | 10 s sin miedo, sin ira y sin tambaleo. |
| 38 | Ola de miedo | 50 % cinc · 30 % latón · 20 % acero | Debuff | 3 | acero 2, cinc 5, latón 3 | Un empujón que asusta: los NPC a 10 m huyen 6 s. |
| 39 | Calma de la bruma | 40 % latón · 40 % cobre · 20 % cinc | Debuff | 3 | cinc 2, latón 4, cobre 4 | Los enemigos a 12 m pierden las ganas de pelear: pegan un 40 % menos. |
| 40 | Oler el miedo | 40 % estaño · 30 % cinc · 30 % bronce | Pasiva | 3 | estaño 4, cinc 3, bronce 3 | Los NPC asustados se ven marcados y les pegás crítico. |
| 41 | Lectura del combate | 40 % estaño · 40 % bronce · 20 % peltre | Pasiva | 3 | peltre 2, estaño 4, bronce 4 | Ves qué metal va a usar cada alomántico antes de que lo use. |
| 42 | Golpe del instante | 60 % peltre · 20 % acero · 20 % atium | Activa | 4 | acero 2, peltre 6, atium 2 | Un golpe que llega antes de que el enemigo termine de moverse: no se esquiva. |
| 43 | Monedas de cristal | 50 % acero · 30 % estaño · 20 % cobre | Activa | 3 | acero 5, estaño 3, cobre 2 | Monedas que no se ven ni se oyen: el blanco no las esquiva. |
| 44 | Carga del koloss | 60 % peltre · 20 % hierro · 20 % cinc | Activa | 3 | hierro 2, peltre 6, cinc 2 | Corrés y tirás de todo lo metálico cerca: llegás con una lluvia de metal. |
| 45 | Vínculo de hierro | 40 % hierro · 40 % cinc · 20 % latón | Buff | 3 | hierro 4, cinc 4, latón 2 | Tu domado queda unido a vos 30 s: viene cuando tirás y se cura al calmarlo. |
| 46 | Detectar amenaza | 50 % bronce · 30 % estaño · 20 % latón | Pasiva | 3 | estaño 3, latón 2, bronce 5 | El que te va a atacar se marca en rojo y se calma un poco al verte. |
| 47 | Ancla serena | 40 % hierro · 40 % latón · 20 % cobre | Pasiva | 3 | hierro 4, latón 4, cobre 2 | Los NPC que arrastrás llegan calmos y no alertan a nadie. |
| 48 | Pulso protector | 50 % bronce · 30 % cobre · 20 % peltre | Buff | 3 | peltre 2, cobre 3, bronce 5 | 10 s: tus aliados a 8 m sienten los ataques y esquivan mejor. |
| 49 | Ira de acero | 40 % cinc · 30 % acero · 30 % bronce | Debuff | 3 | acero 3, cinc 4, bronce 3 | Los Lanzamonedas que sentís les disparan a sus aliados. |
| 50 | Golpe de bruma | 40 % peltre · 30 % latón · 30 % cobre | Activa | 3 | peltre 4, latón 3, cobre 3 | Un golpe que deja al enemigo sin verte ni querer pelear 4 s. |
| 51 | Visión total | 50 % estaño · 30 % bronce · 20 % atium | Buff | 4 | estaño 5, bronce 3, atium 2 | 10 s: ves gente, alománticos, anclas y la sombra del futuro de cada uno. |
| 52 | Escudo del futuro | 40 % acero · 40 % peltre · 20 % atium | Buff | 4 | acero 4, peltre 4, atium 2 | 6 s: el Escudo de monedas desvía todo, también las monedas y los proyectiles. |
| 53 | Cadena | 40 % acero · 40 % hierro · 20 % cinc | Activa | 3 | acero 4, hierro 4, cinc 2 | Tirás de un enemigo y empujás a otro contra él: chocan y se enojan entre sí. |
| 54 | Mente fortaleza | 50 % cobre · 30 % latón · 20 % estaño | Pasiva | 3 | estaño 2, latón 3, cobre 5 | Lo emocional ajeno no te toca y el estaño ajeno no te encuentra. |

### Cuatro metales

| # | Habilidad | Receta | Tipo | Cuesta | Pide (nivel del metal) | Qué hace |
|---|---|---|---|---|---|---|
| 1 | Tormenta de Kelsier | 30 % acero · 30 % hierro · 20 % peltre · 20 % atium | Activa | 5 | acero 3, hierro 3, peltre 2, atium 2 | Todo el metal a 15 m gira a tu alrededor y sale contra cada enemigo, guiado por el atium. |
| 2 | Ascensión | 30 % acero · 30 % hierro · 20 % peltre · 20 % estaño | Buff | 4 | acero 3, hierro 3, peltre 2, estaño 2 | 20 s de vuelo perfecto: no gastás aguante, no te caés y ves todas las anclas. |
| 3 | Señora de la bruma | 30 % estaño · 30 % cobre · 20 % acero · 20 % hierro | Buff | 4 | acero 2, hierro 2, estaño 3, cobre 3 | 20 s invisible en la bruma, sin ruido, moviéndote con monedas. |
| 4 | Rebelión | 30 % cinc · 30 % latón · 20 % cobre · 20 % bronce | Activa | 4 | cinc 3, latón 3, cobre 2, bronce 2 | Los NPC a 20 m se rebelan contra sus jefes o se van (los jefes no). |
| 5 | Guerrera total | 30 % peltre · 30 % estaño · 20 % acero · 20 % atium | Buff | 5 | acero 2, peltre 3, estaño 3, atium 2 | 10 s de todo: más fuerte, ves venir los golpes, esquivás y tus monedas no fallan. |
| 6 | Fantasma de acero | 30 % acero · 30 % cobre · 20 % peltre · 20 % estaño | Activa | 4 | acero 3, peltre 2, estaño 2, cobre 3 | Salís de tu nube con una lluvia de monedas, golpeás a todos y volvés a desaparecer. |
| 7 | Juicio del Inquisidor | 30 % bronce · 30 % atium · 20 % cinc · 20 % latón | Debuff | 5 | cinc 2, latón 2, bronce 3, atium 3 | A los alománticos que sentís: 6 s sin metales, sin emociones y sin atium. |
| 8 | Puño de Luthadel | 40 % peltre · 20 % acero · 20 % hierro · 20 % cinc | Activa | 4 | acero 2, hierro 2, peltre 4, cinc 2 | Un golpe al piso que levanta todo el metal y enardece a los que caen. |
| 9 | Paz de Elend | 40 % latón · 20 % estaño · 20 % cinc · 20 % cobre | Activa | 4 | estaño 2, cinc 2, latón 4, cobre 2 | Calmás a una multitud y nadie la puede enardecer durante 30 s. |
| 10 | Sombra del Lord | 30 % cobre · 30 % bronce · 20 % estaño · 20 % latón | Pasiva | 4 | estaño 2, latón 2, cobre 3, bronce 3 | Ni el bronce ni el latón del Lord Legislador te encuentran ni te frenan. |
| 11 | Cazadora de Inquisidores | 30 % estaño · 30 % bronce · 20 % acero · 20 % peltre | Buff | 4 | acero 2, peltre 2, estaño 3, bronce 3 | 15 s: un 40 % más contra alománticos, ves sus pulsos y esquivás sus monedas. |
| 12 | Danza de Vin | 30 % acero · 30 % peltre · 20 % cobre · 20 % atium | Buff | 5 | acero 3, peltre 3, cobre 2, atium 2 | 8 s: esquivás todo, pegás críticos y nadie te sigue con bronce. |
| 13 | Ancla del mundo | 40 % hierro · 20 % acero · 20 % peltre · 20 % estaño | Activa | 4 | acero 2, hierro 4, peltre 2, estaño 2 | Quedás fija en el aire 6 s y tirás de todo lo que se acerque. |
| 14 | Coro de emociones | 30 % cinc · 30 % latón · 20 % estaño · 20 % bronce | Debuff | 4 | estaño 2, cinc 3, latón 3, bronce 2 | Cada alomántico a 20 m siente a la vez miedo y furia: queda 4 s sin hacer nada. |
| 15 | Mano invisible | 30 % hierro · 30 % cobre · 20 % cinc · 20 % latón | Activa | 4 | hierro 3, cinc 2, latón 2, cobre 3 | Movés a un NPC con hierro desde tu nube y lo hacés pelear o hablar, sin que sepa que fuiste vos. |
| 16 | Ojo que todo ve | 30 % estaño · 30 % bronce · 20 % cobre · 20 % atium | Pasiva | 5 | estaño 3, cobre 2, bronce 3, atium 2 | Ves todo lo que se mueve a 40 m, aunque esté dentro de una nube. |
| 17 | Pulso de acero total | 30 % acero · 30 % bronce · 20 % peltre · 20 % cinc | Activa | 4 | acero 3, peltre 2, cinc 2, bronce 3 | Un pulso que empuja a todos los alománticos y los deja enardecidos contra vos. |
| 18 | Última moneda | 40 % acero · 30 % atium · 20 % estaño · 10 % peltre | Activa | 5 | acero 4, peltre 1, estaño 2, atium 3 | Una moneda que atraviesa todo y da en el punto exacto: daño enorme, recarga larga. |
| 19 | Refugio | 30 % latón · 30 % cobre · 20 % peltre · 20 % bronce | Buff | 4 | peltre 2, latón 3, cobre 3, bronce 2 | 20 s: tu grupo es invisible para el bronce, está calmo y aguanta más. |
| 20 | Furia del koloss | 40 % peltre · 30 % cinc · 20 % hierro · 10 % acero | Buff | 4 | acero 1, hierro 2, peltre 4, cinc 3 | 10 s: te agrandás y tirás del metal de todo lo que golpeás. |
| 21 | Tejido de bruma | 40 % cobre · 20 % hierro · 20 % estaño · 20 % latón | Activa | 4 | hierro 2, estaño 2, latón 2, cobre 4 | Dejás 3 nubes falsas que se mueven solas: los enemigos las persiguen. |
| 22 | Martillo del herrero | 30 % hierro · 30 % peltre · 20 % acero · 20 % bronce | Activa | 4 | acero 2, hierro 3, peltre 3, bronce 2 | Arrastrás a todos los alománticos a 12 m a un punto y los golpeás con peltre. |
| 23 | Tiempo robado | 30 % peltre · 30 % atium · 20 % estaño · 20 % cinc | Buff | 5 | peltre 3, estaño 2, cinc 2, atium 3 | 5 s: tus enemigos dudan y se mueven lento, enardecidos y confundidos. |
| 24 | Corona de la Superviviente | 30 % peltre · 30 % atium · 20 % acero · 20 % hierro | Buff | 5 | acero 2, hierro 2, peltre 3, atium 3 | 10 s quemás todo a la vez: un 25 % más en todo y la vida no te baja de 1. |
