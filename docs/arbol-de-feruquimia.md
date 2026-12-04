# Árbol de feruquimia — diseño (L13, borrador)

Diseño de Gabi y Claude, aprobado por Gabi el 2026-12-03: no se suman más metales. Los números son provisorios hasta
programarlo (L14 y L15). El formato de cada metal es el
de `docs/arbol-de-habilidades.md`; la alomancia de Lucho va al lado para que no se pisen. A = activa, P = pasiva.

## Reglas acordadas

| Tema | Regla |
|---|---|
| Quién | Cualquier personaje, con los mismos puntos que la alomancia (pestaña Feruquimia en K, ya está desde L6). |
| Metales | Los 9 de la alomancia más el **oro** (salud), que solo es de feruquimia: no se quema ni va en F1-F9, solo en las ranuras. Cada uno guarda su atributo del canon. |
| Mente de metal | Abstracta: el primer punto en un metal enseña su poder **Mente de X** (guardar y sacar). Más adelante pueden ser objetos (brazaletes, anillos) como botín. |
| Guardar | Mantener la tecla de la ranura de "Mente de X": mientras guardás tenés la contra del atributo y la mente se llena. |
| Sacar | Un toque saca (normal); doble toque saca fuerte (el doble de efecto, se vacía 3 veces más rápido). Otro toque, deja de sacar. No se puede guardar y sacar la misma mente a la vez. |
| Carga | 1 s guardando = 1 s sacando normal. Capacidad inicial de 60 s; cada punto en poderes de ese metal la agranda. Se guarda con la partida y no se pierde al morir. |
| Gasto de los poderes | Los que son **estados** gastan 1 s de carga por cada segundo activos. Los que son **acciones** gastan un porcentaje de la capacidad total. Sin carga suficiente, la ranura se ve gris y dice por qué. Además pueden tener recarga corta. |
| Con alomancia | Alomancia y feruquimia del mismo metal se suman. La **composición** del canon (quemar con alomancia la propia mente de metal para sacar el atributo multiplicado) queda para L18. |
| Árbol | Sin cantidad fija de poderes por metal. Cada metal: Mente → dos ramas → un poder final que pide las dos. En K se dibuja como el cobre, el bronce y el atium de alomancia: la Mente junto a la raíz, una rama arriba, otra abajo y el final a la derecha. |
| Atium | Como en alomancia, cada punto cuesta 2. |

## Metales

Columnas: **#** orden en la rama (1 = se aprende con el primer punto; los demás piden el de arriba), **Gasto**:
"estado" (1 s por s) o porcentaje de la capacidad.

### Hierro — peso
Alomancia (Lucho): Tirón básico · Imán de monedas · Arrastre · Gancho · Desarme · Atracción masiva.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de hierro. Guardar: más liviana (saltás 30 % más alto, caés más lento; los golpes y empujes te mandan más lejos). Sacar: más pesada (más lenta, no te empujan ni te tiran, tus golpes empujan más) | estado |
| 2a | A · Pluma: en el aire planeás despacio y no te hacés daño al caer; liviana, el empuje de acero te lanza mucho más lejos | estado |
| 3a | A · Caída de plomo: en el aire caés en picada; al tocar el piso, onda que aturde y pega en área (crece con la altura) | 15 % |
| 2b | A · Golpe de yunque: el próximo golpe lleva todo tu peso y tumba | 10 % |
| 3b | A · Ancla: 4 s inamovible; tus tirones de hierro arrastran hacia vos lo que antes te arrastraba | 20 % |
| F | A · Masa imparable (pide 3a y 3b): 5 s corriendo muy pesada, atropellás y tirás a todos los que cruzás | 35 % |

### Acero — velocidad
Alomancia (Lucho): Empuje básico · Moneda de combate · Ráfaga de monedas · Escudo de monedas · Campo magnético · Lanza de acero.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de acero. Guardar: te movés y pegás 30 % más lento. Sacar: +30 % al moverte y pegar (fuerte, +60 %) | estado |
| 2a | A · Paso veloz: 8 m casi instantáneos, como un borrón | 10 % |
| 3a | P · Correr por paredes: sacando y corriendo, subís o cruzás unos metros de pared (clip `diagonal_wall_run`) | — |
| 2b | A · Manos rápidas: 4 s con el combo al doble de velocidad | estado |
| 3b | P · Esquiva veloz: sacando, rodar y esquivar recorren el doble y no gastan aguante | — |
| F | A · Torbellino: golpeás uno tras otro a todos los enemigos en 10 m y volvés a tu lugar | 40 % |

### Estaño — sentidos
Alomancia (Lucho): Sentidos agudos · Foco · Oído agudo · Marca del cazador · Mente despejada · Sentidos extremos.
La alomancia ya muestra gente tras las paredes: la feruquimia va a otros sentidos y a cosas.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de estaño. Guardar: ves y oís peor (pantalla apagada), pero te aturden y encandilan la mitad. Sacar: ves más lejos de día y oís pasos más lejos | estado |
| 2a | A · Rastro: el olor de un NPC deja un rastro en el piso para seguirlo (misiones) | estado |
| 3a | A · Oído lejano: escuchás lo que hablan los NPC hasta 40 m (pistas y secretos) | estado |
| 2b | P · Insensible: guardando, el dolor casi no te frena (mitad de tambaleo) | — |
| 3b | A · Sentidos dormidos: mientras guardes fuerte, inmune a encandilar y al ruido, pero casi no ves ni oís | estado |
| F | A · Ecolocación: 8 s ves trampas, cofres, pasajes y objetos escondidos en 30 m (gente no) | 30 % |

### Peltre — fuerza
Alomancia (Lucho): Resistencia · Embestida · Golpe reforzado · Martillazo · Último aliento · Furia.
La alomancia da aguante y reflejos; la feruquimia, fuerza bruta.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de peltre. Guardar: pegás 30 % menos y cargás menos. Sacar: +30 % de daño y cargás más | estado |
| 2a | P · Brazos de toro: sacando, rompés puertas y cajones y movés carretas | — |
| 3a | A · Agarre: agarrás a un enemigo o un objeto y lo tirás adonde apuntás | 15 % |
| 2b | A · Empujón de gigante: un golpe que lanza lejos; lo que choca recibe daño | 12 % |
| 3b | P · Rompeguardias: sacando, cada golpe rompe bloqueos | — |
| F | A · Coloso: 8 s, 15 % más grande y más lenta (−20 %): cada golpe llega más lejos, tumba y hace el doble de daño; no te aturden pero no podés rodar; después, agotada unos segundos | 40 % |

### Cinc — rapidez mental
Alomancia (Lucho): Ira · Pánico · Avaricia · Domar · Contagio emocional · Tormenta de emociones.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de cinc. Guardar: pensás lento (recargas de tus poderes +30 %). Sacar: recargas −30 % (fuerte, −60 %) | estado |
| 2a | P · Reflejo mental: sacando, la ventana del parry es el doble | — |
| 3a | A · Respuesta inmediata: cortás lo que estás haciendo y actuás al instante | 10 % |
| 2b | P · Táctico: sacando, ves cuándo pueden volver a usar sus poderes los enemigos | — |
| 3b | A · Plan rápido: el próximo poder que uses no tiene recarga | 15 % |
| F | A · Mente en llamas: reinicia la recarga de todos tus poderes | 40 % |

### Latón — calor
Alomancia (Lucho): Calma · Desaliento · Sosiego · Rendición · Sosegar multitud · Paz absoluta.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de latón. Guardar: te enfriás (más lenta, pero tus golpes frenan un poco al enemigo). Sacar: tus golpes queman (daño en el tiempo) | estado |
| 2a | A · Mano ardiente: 6 s, cada golpe prende al enemigo | estado |
| 3a | A · Ola de calor: onda que quema y empuja, como la del Lord | 25 % |
| 2b | P · Piel de horno: sacando, inmune a fuego y brasas (foso de ceniza, campamento koloss) | — |
| F | A · Horno: 8 s, quemás a todos a 6 m | 40 % |

### Cobre — recuerdos
Alomancia (Lucho): Desvanecerse · Señuelo · Golpe a traición · Nube compartida · Mente cerrada · Fantasma.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de cobre. Guardar: olvidás (el mapa y la brújula se apagan). Sacar: +20 % de experiencia | estado |
| 2a | P · Memoria de lugares: sacando, el mapa marca cofres y puertas que ya viste | — |
| 3a | A · Recordar camino: una estela hasta el objetivo marcado | estado |
| 2b | P · Estudioso: sacando, +30 % de experiencia de misiones | — |
| 3b | P · Recordar rostros: los NPC que ya viste muestran nombre y si son peligrosos | — |
| F | A · Memoria del guardador: ves el mapa entero de la zona, con misiones y secretos | 40 % |

### Bronce — vigilia
Alomancia (Lucho): Pulso · Anticipar · Ritmo · Cazar · Resonancia · Contrapulso.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de bronce. Guardar: somnolienta (bordes oscuros, reaccionás más lento). Sacar: despierta (aturdimientos −40 %) | estado |
| 2a | A · Siesta: quieta y guardando fuerte, recuperás vida y aguante rápido | estado |
| 3a | P · Sueño ligero: en la siesta te despertás sola si alguien se acerca | — |
| 2b | P · Alerta: sacando, no te pegan a traición (sin crítico por la espalda) | — |
| 3b | A · Despertar: quitás aturdimiento y encandilado al instante; se puede usar estando aturdida | 15 % |
| F | A · Ojo abierto: 10 s inmune a aturdir y a críticos | 30 % |

### Atium — edad (cada punto cuesta 2)
Alomancia (Lucho): Sombras del futuro · Esquiva perfecta · Desarme · Monedas guiadas · Leer la pelea · Momento eterno.

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de atium. Guardar: envejecés (menos aguante máximo, más lenta). Sacar: rejuvenecés (más aguante, te recuperás antes de los aturdimientos) | estado |
| 2a | P · Cuerpo joven: sacando, el aguante se recupera el doble | — |
| 2b | A · Años de golpe: te sacudís todo lo negativo (veneno, quemadura, desaliento) | 20 % |
| F | A · Juventud plena: curás la mitad de la vida y el aguante entero | 50 % |

### Oro — salud (solo feruquimia)

| # | Habilidad | Gasto |
|---|---|---|
| 1 | A · Mente de oro. Guardar: vida máxima −30 % y te curás la mitad. Sacar: regenerás vida (2 %/s; fuerte, 6 %/s) | estado |
| 2a | A · Cerrar heridas: curás un 25 % al instante | 20 % |
| 3a | P · Sangre de oro: sacando, el veneno y las quemaduras no te hacen nada | — |
| 2b | P · Reserva de vida: la mente de oro guarda 50 % más | — |
| F | P · Segunda vida: si caés con la mitad de la mente llena, quedás 3 s en el piso (te pueden rematar) y te levantás con la mitad de la vida (gasta 50 %; una vez cada 2 min) | 50 % |

### Fuera por ahora

Decidido (2026-12-03): la feruquimia usa los 9 metales de la alomancia más el oro. Quedan afuera cadmio (aliento),
bendaleo (alimento), electro (determinación), cromo (suerte), nicrosil (investidura), aluminio (identidad) y
duraluminio (conexión); sus ideas (Grito, Banquete, Inquebrantable, Fortuna, Desbordar, Nadie, Volver a casa) se pueden
rescatar si algún día entran.

## Parecidas a la alomancia: la diferencia clave

Se quedan las dos, pero cada par se distingue en una cosa. La regla de fondo: la alomancia es gratis y rápida (metal y
recarga); la feruquimia la pagaste antes, guardando, y por eso puede ser más grande o durar más.

| Feruquimia | Alomancia | Diferencia clave |
|---|---|---|
| Coloso (peltre) | Furia (peltre) | Furia te hace rápida y aguantadora; Coloso, grande y lenta: más alcance, tumba con cada golpe, sin rodar |
| Segunda vida (oro) | Último aliento (peltre) | Último aliento evita que caigas, gratis; Segunda vida es después de caer, 3 s en el piso, y solo si guardaste salud antes |
| Caída de plomo (hierro) | Martillazo (peltre) | El Martillazo es en el piso cuando quieras; la Caída solo cayendo, y desde alto pega más que el Martillazo |
| Ola de calor (latón) | Martillazo (peltre) | El Martillazo aturde en el lugar; la Ola es un anillo que se agranda y quema con el tiempo, sin aturdir |
| Paso veloz (acero) | Embestida (peltre) | La Embestida choca y aturde; el Paso veloz no pega: pasás entre los enemigos para esquivar o ponerte detrás |
| Ancla (hierro) | Resistencia (peltre) | Resistencia baja el empuje siempre; Ancla lo anula del todo 4 s y da vuelta los tirones a tu favor |
| Ecolocación (estaño) | Sentidos extremos (estaño) | Sentidos extremos muestra gente; Ecolocación, cosas: trampas, cofres, pasajes |
| Oído lejano (estaño) | Oído agudo (estaño) | Oído agudo te deja ver a la gente tras las paredes; Oído lejano no la muestra, te deja escuchar lo que dice |
| Rastro (estaño) | Marca del cazador (estaño) | La Marca muestra dónde está ahora; el Rastro, por dónde pasó, aunque ya se haya ido |
| Sentidos dormidos (estaño) | Mente despejada (estaño) | Mente despejada protege la mente, sin costo; Sentidos dormidos protege los sentidos mientras guardás, y casi no ves |
| Ojo abierto (bronce) | Mente despejada (estaño) | Mente despejada: no te manipulan (emociones, empujones); Ojo abierto: no te sorprenden (aturdir, críticos) |
| Despertar (bronce) | Mente despejada (estaño) | Mente despejada se usa antes; Despertar se usa ya aturdida |

## Programado (L14 y L15, 2026-12-03, sin commitear)

Los 10 metales con sus 49 poderes. Código: `scripts/feruchemy/feru_tree.gd` (catálogo, árbol y textos) y
`scripts/feruchemy/feruchemy.gd` (guardar, sacar, carga y efectos); en `player.gd` solo enganches de una línea. Se
prueba en la sala de pruebas (Ctrl+F8, F10: sección Feruquimia, con las mentes llenas) y con
`tools/feruchemy/feru_check.gd` (usa cada poder; no guarda nada).

**HUD:** la ranura de cada poder muestra arriba la carga de su mente y se ve gris si no alcanza; arriba de la barra,
"Guardando…" o "Sacando…" con la carga que queda. **K:** pestaña Feruquimia en lista y en árbol.

Lo que quedó distinto del diseño, porque el juego no tiene todavía con qué hacerlo:

| Poder | Diseño | Cómo quedó |
|---|---|---|
| Acero: Manos rápidas | 4 s con el combo al doble | Estado: el combo encadena el doble de rápido mientras lo tengas prendido |
| Acero: Esquiva veloz | Rodar el doble y sin aguante | Solo la voltereta recorre casi el doble (sigue gastando aguante) |
| Estaño: Oído lejano | Escuchar lo que hablan | Sobre cada uno a 40 m aparece qué piensa hacer (pelear, seguirte, tranquilo...) |
| Estaño: Ecolocación | Trampas, cofres, pasajes | Monedas, objetos de metal, puertas y cosas para usar a 30 m (no hay trampas ni pasajes) |
| Peltre: Brazos de toro | Romper puertas y mover carretas | Tus golpes empujan el doble a gente y cosas |
| Peltre: Rompeguardias | Rompe bloqueos | Cada golpe deja un instante aturdido (los NPC no bloquean) |
| Peltre: Coloso | Sin rodar | Se puede rodar |
| Cinc: Táctico | Cuándo vuelven a usar poderes | Sobre cada enemigo a 25 m, si está por atacar |
| Latón: Piel de horno | Inmune a fuego y brasas | Lo de lejos y de área te hace la mitad (no hay daño de fuego en el mapa) |
| Latón: Mano ardiente | 6 s | Estado, mientras lo tengas prendido |
| Cobre: Memoria de lugares | Marcar en el mapa lo que viste | Ves de lejos las puertas y cosas para usar a 40 m |
| Cobre: Memoria del guardador | Ver el mapa entero | 10 s: todo lo que hay para encontrar a 60 m y el camino a tu objetivo |
| Oro: Sangre de oro | Veneno y quemaduras no te hacen nada | Sacando, te curás aunque te acaben de pegar (no hay veneno) |
| Oro: Segunda vida | En el piso te pueden rematar | En el piso no te pegan |
| Atium: Años de golpe | Veneno, quemadura, desaliento | Encandilado, aplacado, enardecido, sin aliento y arrastre del peltre |

**Animaciones (03/12):** cada poder tiene la suya, con clips reales elegidos en hojas de cuadros sobre Vin
(`Feruchemy.GESTURE` y `BODY`; tramos y por qué, en `scripts/character/hero_clips.gd`). Cuerpo entero: Caída de plomo
(aterrizaje de héroe, `Dive_Down_and_Land_2`), Ancla (pisotón), Paso veloz (arranque de pique), Agarre (`Over_Shoulder_Throw`,
tira en el cuadro del lanzamiento), Empujón de gigante (`Skill_02`, pega cuando las manos llegan adelante), Siesta
(sentada con las piernas cruzadas), Cerrar heridas (agachada recuperando el aire), Segunda vida (se levanta del piso con
`push_up_to_idle`) y Pluma (la pose de planear del vuelo). Los demás, un gesto arriba sin cortar el caminar; los que se
parecen a uno de alomancia usan ese mismo. Se ven en la sala de animaciones (Ctrl+F9, "Feruquimia: …").
Medido: sin saltos de pose salvo la entrada a cada gesto y el impacto del aterrizaje; pies a ±2 cm. Patinan más de
0,3 m/s el Agarre y la levantada de la Segunda vida (~0,4: el paso y el reacomodo de los pies de esos clips).

Falta: sonidos, y balancear los números jugando.

## Para decidir

- Valores (30 %, porcentajes, 60 s de capacidad): provisorios hasta balancear, como `METAL_SCALING` (D7).
- Qué se ve en pantalla al guardar y al sacar de cada metal (anillo en la lista de metales y un efecto en el cuerpo).
- Orden para programar (L14): propuesta hierro, peltre, acero y oro primero (L14) (los más jugables), el resto en L15.
- Pedidos de animación: cada activa con gesto necesita su clip (Caída de plomo puede usar `Dive_Down_and_Land_2`).
