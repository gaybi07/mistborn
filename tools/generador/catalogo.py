# Catálogo del generador de habilidades (G31, ver docs/generador-de-habilidades.md): datos, chequeos (recetas de 10 en
# 10 que suman 100, de 2 a 4 metales, atium hasta 30 %, sin nombres ni recetas repetidos, todos los pares cubiertos) y
# salida: la tabla del documento y tools/generador/catalogo.json (para G32 y la página de prueba).
#   python tools/generador/catalogo.py            -> solo chequea
#   python tools/generador/catalogo.py escribir   -> reescribe el catálogo del documento y el JSON
import json, sys, itertools

M = {"S": "Acero", "I": "Hierro", "P": "Peltre", "T": "Estaño", "Z": "Cinc", "L": "Latón", "C": "Cobre", "B": "Bronce", "A": "Atium"}
ORDER = "SIPTZLCBA"
TYPES = {"A": "Activa", "P": "Pasiva", "Bf": "Buff", "Db": "Debuff"}

def r(s):  # "S50 P50" -> {"S":50,"P":50}
    return {t[0]: int(t[1:]) for t in s.split()}

# [nombre, receta, tipo, qué hace, origen]
C = [
# ---- 2 metales: los 12 pares de L16 (3 cada uno)
["Moneda reforzada", "S50 P50", "P", "La Moneda de combate y la Ráfaga pegan un 40 % más y tumban a quien no se cubre.", "L16"],
["Impulso explosivo", "S40 P60", "A", "Salto de acero que al aterrizar suelta una patada de peltre: aturde y empuja a los que están cerca.", "L16"],
["Lluvia de acero", "S80 P20", "A", "Un anillo de monedas a tu alrededor que sale disparado con fuerza de peltre: el doble de daño que la Ráfaga.", "L16"],
["Balanceo veloz", "I50 P50", "P", "Colgada del Gancho o tirando de un ancla ganás velocidad y no gastás aguante.", "L16"],
["Tirón de fuerza", "I60 P40", "A", "Arrastrás a un enemigo pesado (un koloss) sin que te mueva, y le pegás cuando llega.", "L16"],
["Gancho de titán", "I30 P70", "A", "Tirás de un ancla y salís como proyectil: atropellás y tumbás a todo lo que hay en el camino.", "L16"],
["Vuelo fino", "S50 I50", "P", "Al pasar de empujar a tirar (o al revés) no perdés nada de velocidad.", "L16"],
["Doble ancla", "S60 I40", "A", "Empujás una cosa y tirás de otra a la vez: te quedás quieta en el aire 4 s, apuntando.", "L16"],
["Maestría del cielo", "S40 I60", "Bf", "15 s de vuelo gastando la mitad de acero y hierro.", "L16"],
["Puntería", "S50 T50", "P", "Ves la trayectoria de tus monedas antes de tirarlas.", "L16"],
["Anclas lejanas", "S30 T70", "P", "Las anclas de metal se ven resaltadas hasta 60 m, aun de noche y en la bruma.", "L16"],
["Tiro perfecto", "S70 T30", "A", "Una moneda que siempre va a la cabeza: crítico seguro hasta 60 m.", "L16"],
["Ojo de imán", "I50 T50", "P", "Ves las anclas para tirar hasta 80 m.", "L16"],
["Anclas ocultas", "I30 T70", "P", "Ves el metal escondido: herrajes dentro de las paredes y armas guardadas.", "L16"],
["Mapa de anclas", "I70 T30", "A", "Marca en la brújula todas las anclas útiles a 100 m durante 20 s.", "L16"],
["Reflejos", "P50 T50", "P", "La ventana del parry dura el doble y te recuperás antes de cada golpe.", "L16"],
["Contraataque", "P60 T40", "Bf", "4 s: si te pegan cuerpo a cuerpo, devolvés el golpe al instante.", "L16"],
["Sentidos de guerrero", "P40 T60", "Bf", "10 s: ves venir cada golpe (marca roja) y esquivar te cuesta la mitad de aguante.", "L16"],
["Golpe preciso", "P90 A10", "P", "Tus golpes cuerpo a cuerpo no fallan ni se bloquean.", "L16"],
["Esquiva y contragolpe", "P80 A20", "A", "3 s: esquivás el próximo golpe y respondés con un crítico.", "L16"],
["Danza de batalla", "P70 A30", "Bf", "8 s: cada golpe tuyo es crítico y cada golpe que te tiran lo esquivás.", "L16"],
["Moneda certera", "S90 A10", "P", "La Moneda de combate se corrige sola hacia el enemigo más cercano a la mira.", "L16"],
["Disparo que rebota", "S80 A20", "A", "Una moneda que rebota entre hasta 4 enemigos.", "L16"],
["Tormenta guiada", "S70 A30", "A", "12 monedas, cada una a un enemigo distinto, que no fallan.", "L16"],
["Rastreo fino", "T50 B50", "P", "El pulso de bronce te dice a qué distancia y a qué altura está cada alomántico.", "L16"],
["Seguir a un alomante", "T40 B60", "A", "Marcás a un alomántico: 30 s ves su rastro aunque deje de quemar.", "L16"],
["Caza", "T60 B40", "Bf", "20 s: vas más rápido hacia el último alomántico que sentiste y le pegás un 25 % más.", "L16"],
["Escudo y rastreo", "C50 B50", "P", "Con cobre encendido seguís sintiendo los pulsos de bronce.", "L16"],
["Nube con alarma", "C60 B40", "P", "Si un alomántico entra en tu nube, te avisa y lo marca.", "L16"],
["Nube invisible", "C70 B30", "Bf", "15 s: tu nube no la encuentra nadie, ni con Cazar.", "L16"],
["Mano doble", "Z50 L50", "A", "A un NPC le apagás el miedo y le encendés la ira: se lanza contra el enemigo que elijas.", "L16"],
["Emociones encadenadas", "Z60 L40", "Db", "Lo que le hacés a uno (ira o calma) salta a los 3 más cercanos.", "L16"],
["Dominio total", "Z40 L60", "A", "Un NPC (no un jefe) queda a tus órdenes 60 s: pelea, se rinde o huye cuando digas.", "L16"],
["Paso de humo", "C50 T50", "P", "Tus pasos no hacen ruido: los guardias no te oyen llegar.", "L16"],
["Sigilo silencioso", "C60 T40", "Bf", "15 s: oís a todos a 30 m y nadie te oye a vos.", "L16"],
["Sombra", "C70 T30", "Bf", "10 s: en la oscuridad o la bruma nadie te ve a más de 4 m.", "L16"],
# ---- 2 metales: los otros 24 pares (2 cada uno)
["Provocación de acero", "S50 Z50", "Db", "La moneda que pega enardece: el golpeado viene a buscarte sin cubrirse (recibe un 25 % más).", ""],
["Disparo de furia", "S70 Z30", "A", "Empujás a un enemigo contra otro: quedan peleándose entre ellos 6 s.", ""],
["Empujón calmante", "S60 L40", "A", "Un empujón suave que aleja a un enemigo y lo deja calmo 8 s.", ""],
["Disuasión", "S40 L60", "P", "Los enemigos que empujaste tardan más en volver a atacarte (un 30 % menos seguido).", ""],
["Disparo fantasma", "S60 C40", "A", "Una moneda que no se oye: el golpeado no sabe de dónde vino y no te busca.", ""],
["Empuje oculto", "S30 C70", "P", "Tus empujes y tus monedas no los siente el bronce ajeno.", ""],
["Contraempuje", "S50 B50", "P", "Cuando sentís que un alomántico empuja, tu próximo empujón sale el doble de fuerte.", ""],
["Golpe al pulso", "S70 B30", "A", "Una moneda al alomántico que estás sintiendo, aunque esté detrás de una pared.", ""],
["Arrastre furioso", "I60 Z40", "A", "Traés a un enemigo y llega enardecido contra el más cercano de los suyos.", ""],
["Señuelo de metal", "I40 Z60", "Db", "Tirás de las armas de un grupo y las dejás en el piso: se pelean por ellas.", ""],
["Desarme manso", "I50 L50", "A", "Le sacás el arma a un enemigo y queda calmo: no va a buscarla.", ""],
["Tirón sereno", "I30 L70", "P", "Lo que arrastrás con el hierro llega aplacado: no te ataca enseguida.", ""],
["Tirón sigiloso", "I60 C40", "A", "Un arrastre que el enemigo no siente venir: llega aturdido el doble de tiempo.", ""],
["Gancho en sombra", "I40 C60", "P", "Usar el Gancho no te saca de la nube ni te delata.", ""],
["Imán de alomantes", "I50 B50", "A", "Traés hacia vos al alomántico que estás sintiendo, aunque esté tras una pared.", ""],
["Lectura del tirón", "I30 B70", "P", "Sentís cuándo alguien va a tirar de tu metal y te soltás solo.", ""],
["Tirón certero", "I90 A10", "P", "El Tirón básico agarra siempre lo que querías, aunque esté medio tapado.", ""],
["Ancla del futuro", "I70 A30", "A", "Tirás de donde va a estar un enemigo: lo traés aunque esté corriendo, y llega aturdido.", ""],
["Rugido de guerra", "P60 Z40", "Bf", "10 s: vos y tus aliados cercanos pegan un 20 % más y no se asustan.", ""],
["Furia contagiosa", "P40 Z60", "Db", "Los enemigos a 8 m se enardecen y bajan la guardia (reciben un 30 % más).", ""],
["Calma de hierro", "P50 L50", "P", "Lo emocional ajeno no te saca del combate: tambaleás la mitad.", ""],
["Golpe sedante", "P40 L60", "A", "Un golpe que aturde y deja calmo al enemigo 6 s.", ""],
["Golpe callado", "P50 C50", "P", "Tus golpes cuerpo a cuerpo no alertan a los NPC cercanos.", ""],
["Embestida fantasma", "P60 C40", "A", "Una embestida desde tu nube: el golpeado no te ve venir (crítico).", ""],
["Instinto del cazador", "P50 B50", "P", "Sentís cuándo un alomántico aviva peltre: su próximo golpe te hace la mitad.", ""],
["Golpe al quemar", "P70 B30", "A", "Un golpe que, si el enemigo está quemando metales, se los apaga 3 s.", ""],
["Leer la ira", "T60 Z40", "P", "Ves sobre cada NPC qué emoción tiene: ira, miedo o calma.", ""],
["Ira encendida", "T40 Z60", "Db", "Un NPC encandilado y enardecido a la vez: ataca a lo que tenga más cerca.", ""],
["Calma atenta", "T50 L50", "Bf", "15 s: los NPC que te ven no se alarman y vos los oís a todos.", ""],
["Ojos cansados", "T40 L60", "Db", "Aplacás los sentidos de un NPC: te detecta desde la mitad de distancia 20 s.", ""],
["Visión del instante", "T80 A20", "Bf", "5 s: ves la trayectoria de cada proyectil y golpe que viene hacia vos.", ""],
["Ojo del futuro", "T90 A10", "P", "Ves una sombra de dónde va a estar el enemigo que mirás.", ""],
["Ira sin origen", "Z50 C50", "Db", "Enardecés a un grupo sin que sepan que fuiste vos: se pelean entre ellos.", ""],
["Calor oculto", "Z40 C60", "P", "Tu cinc no lo siente el bronce ajeno.", ""],
["Pulso de furia", "Z50 B50", "Db", "Enardecés a todos los alománticos que sentís (40 m).", ""],
["Lectura del pulso", "Z40 B60", "P", "Ves qué emoción quiere provocarte un Aplacador o un Enardecedor y te dura la mitad.", ""],
["Ira guiada", "Z80 A20", "A", "El NPC enardecido ataca al enemigo exacto que marcás.", ""],
["Furia del instante", "Z70 A30", "Bf", "6 s: cada golpe enardece al golpeado, que se descubre (recibe un 50 % más).", ""],
["Calma invisible", "L60 C40", "Db", "Aplacás a un grupo sin que el bronce lo sienta ni sepan que fuiste vos.", ""],
["Nube serena", "L50 C50", "P", "Los enemigos que entran a tu nube se calman: atacan más lento.", ""],
["Calmar alomantes", "L50 B50", "Db", "Aplacás a todos los alománticos que sentís: no pueden avivar 8 s.", ""],
["Paz en el pulso", "L40 B60", "P", "Los alománticos que sentís quemar no se enojan con vos al verte.", ""],
["Calma del futuro", "L80 A20", "A", "Calmás al enemigo justo antes de que ataque: su golpe no sale.", ""],
["Rendición segura", "L70 A30", "A", "Hacés rendirse a un enemigo con menos de la mitad de la vida.", ""],
["Nube del futuro", "C80 A20", "P", "Tu nube también tapa tu atium: nadie ve tus sombras del futuro.", ""],
["Paso adelantado", "C70 A30", "A", "Desaparecés de la vista y aparecés 6 m más adelante, donde nadie te esperaba.", ""],
["Pulso del futuro", "B80 A20", "P", "El bronce te avisa de un poder un segundo antes (el doble que Anticipar).", ""],
["Romper el atium", "B70 A30", "Db", "Un pulso que anula el atium de los enemigos a 15 m durante 6 s.", ""],
# ---- 3 metales
["Lluvia de anclas", "S40 I40 P20", "A", "Empujás y tirás de todas las monedas a 10 m a la vez: giran a tu alrededor y salen disparadas.", ""],
["Meteoro", "S50 I30 P20", "A", "Desde lo alto te tirás contra un ancla del piso: impacto en área que crece con la altura.", ""],
["Ojo de tirador", "S50 I20 T30", "P", "Ves las trayectorias de tus monedas y de las ajenas, a tiempo para empujarlas.", ""],
["Francotiradora", "S60 P20 T20", "Bf", "10 s quieta: tus monedas llegan el doble de lejos y pegan un 50 % más.", ""],
["Brutal precisión", "I20 P50 T30", "Bf", "10 s: tus golpes buscan el punto débil: un 30 % más y rompen la guardia.", ""],
["Remolino de metal", "S40 I40 A20", "A", "8 monedas que te orbitan y salen solas contra quien se acerca, sin fallar.", ""],
["Cometa", "S30 P50 A20", "A", "Te lanzás con acero y caés con peltre justo donde va a estar el enemigo.", ""],
["Bailarina de sombras", "P40 T40 A20", "Bf", "6 s: esquivás todo lo cuerpo a cuerpo y contestás cada esquive.", ""],
["Titiritera", "Z40 L40 C20", "A", "Tomás a un NPC desde tu nube: nadie sabe que lo manejás (60 s).", ""],
["Pánico en el pulso", "Z40 L30 B30", "Db", "A todos los alománticos que sentís: el miedo les apaga los metales 4 s.", ""],
["Lectura de multitudes", "T40 Z30 L30", "P", "Ves las emociones de toda la gente a 30 m y quién es fácil de domar.", ""],
["Velo perfecto", "T30 C40 B30", "Bf", "15 s: nadie te detecta, ni con bronce, ni con estaño, ni con Cazar.", ""],
["Vigía oculta", "L20 C40 B40", "P", "Dentro de tu nube tus aliados no se asustan ni se enojan.", ""],
["Cazadora de humos", "Z20 C30 B50", "A", "Rompés la nube de un Humeador y lo enardecés contra sus aliados.", ""],
["Bala silenciosa", "S50 C30 B20", "A", "Una moneda al alomántico que sentís: no la siente venir y no puede esquivarla.", ""],
["Garfio fantasma", "I50 C30 B20", "A", "Tirás de un alomántico escondido y lo sacás de su nube.", ""],
["Asesina", "P40 T20 C40", "P", "Con cobre y estaño encendidos, un 80 % más contra quien no te ve.", ""],
["Empujón del berserker", "S40 P20 Z40", "A", "Empujás a un enemigo enardecido: vuela el doble y cae aturdido.", ""],
["Abrazo de hierro", "I40 P30 L30", "A", "Traés a un enemigo, lo sujetás y se calma: queda rendido 4 s.", ""],
["Disparo de seda", "S40 L40 C20", "A", "Una moneda que no hiere: calma al que toca y lo deja confundido 6 s.", ""],
["Enjambre furioso", "I40 Z40 B20", "Db", "Tirás del metal de los alománticos que sentís: llegan enardecidos entre ellos.", ""],
["Guardia de hierro", "P40 Z30 L30", "Bf", "10 s: los enemigos cerca se enardecen contra vos y vos aguantás el doble.", ""],
["Rastro del futuro", "T40 B40 A20", "P", "Ves por dónde va a pasar un alomántico que sentís.", ""],
["Sombra adelantada", "T30 C50 A20", "Bf", "8 s: cada vez que te ven, ya no estás: te corrés sola un paso.", ""],
["Instinto de enjambre", "Z40 B40 A20", "Db", "Los alománticos que sentís atacan antes de tiempo y fallan.", ""],
["Ojo del halcón", "S40 T40 B20", "P", "Ves a los Lanzamonedas por su pulso, y tus monedas ganan contra las suyas.", ""],
["Red de anclas", "I40 T40 B20", "A", "Marcás las anclas cerca de un alomántico: lo podés arrastrar contra ellas.", ""],
["Cuerpo atento", "P40 T30 B30", "P", "Sentís cada golpe que viene por la espalda y te das vuelta a tiempo.", ""],
["Huida invisible", "S30 I30 C40", "A", "Un salto de acero desde tu nube: los que te seguían te pierden.", ""],
["Golpe sin rastro", "P40 Z20 C40", "A", "Un golpe que enardece y nadie sabe de dónde vino: el golpeado ataca a un compañero.", ""],
["Susurro", "T30 L40 C30", "A", "Calmás a un guardia en silencio: deja su puesto sin dar la alarma.", ""],
["Marca de acero", "S40 I20 T40", "Db", "Marcás a un enemigo: tus monedas lo buscan solas 15 s.", ""],
["Coraza de monedas", "S40 I20 P40", "Bf", "Monedas pegadas al cuerpo: 10 s recibís un 40 % menos de los golpes.", ""],
["Martillo de hierro", "S20 I50 P30", "A", "Traés una farola o una reja y la usás para golpear en área.", ""],
["Pulso de acero", "S40 T20 B40", "A", "Un empujón que sale contra todos los alománticos que sentís a la vez.", ""],
["Desarme del futuro", "I60 T20 A20", "A", "Le sacás el arma justo cuando va a pegar: el golpe no sale.", ""],
["Sangre fría", "P30 T20 L50", "Bf", "10 s sin miedo, sin ira y sin tambaleo.", ""],
["Ola de miedo", "S20 Z50 L30", "Db", "Un empujón que asusta: los NPC a 10 m huyen 6 s.", ""],
["Calma de la bruma", "Z20 L40 C40", "Db", "Los enemigos a 12 m pierden las ganas de pelear: pegan un 40 % menos.", ""],
["Oler el miedo", "T40 Z30 B30", "P", "Los NPC asustados se ven marcados y les pegás crítico.", ""],
["Lectura del combate", "P20 T40 B40", "P", "Ves qué metal va a usar cada alomántico antes de que lo use.", ""],
["Golpe del instante", "S20 P60 A20", "A", "Un golpe que llega antes de que el enemigo termine de moverse: no se esquiva.", ""],
["Monedas de cristal", "S50 T30 C20", "A", "Monedas que no se ven ni se oyen: el blanco no las esquiva.", ""],
["Carga del koloss", "I20 P60 Z20", "A", "Corrés y tirás de todo lo metálico cerca: llegás con una lluvia de metal.", ""],
["Vínculo de hierro", "I40 Z40 L20", "Bf", "Tu domado queda unido a vos 30 s: viene cuando tirás y se cura al calmarlo.", ""],
["Detectar amenaza", "T30 L20 B50", "P", "El que te va a atacar se marca en rojo y se calma un poco al verte.", ""],
["Ancla serena", "I40 L40 C20", "P", "Los NPC que arrastrás llegan calmos y no alertan a nadie.", ""],
["Pulso protector", "P20 C30 B50", "Bf", "10 s: tus aliados a 8 m sienten los ataques y esquivan mejor.", ""],
["Ira de acero", "S30 Z40 B30", "Db", "Los Lanzamonedas que sentís les disparan a sus aliados.", ""],
["Golpe de bruma", "P40 L30 C30", "A", "Un golpe que deja al enemigo sin verte ni querer pelear 4 s.", ""],
["Visión total", "T50 B30 A20", "Bf", "10 s: ves gente, alománticos, anclas y la sombra del futuro de cada uno.", ""],
["Escudo del futuro", "S40 P40 A20", "Bf", "6 s: el Escudo de monedas desvía todo, también las monedas y los proyectiles.", ""],
["Cadena", "S40 I40 Z20", "A", "Tirás de un enemigo y empujás a otro contra él: chocan y se enojan entre sí.", ""],
["Mente fortaleza", "T20 L30 C50", "P", "Lo emocional ajeno no te toca y el estaño ajeno no te encuentra.", ""],
# ---- 4 metales
["Tormenta de Kelsier", "S30 I30 P20 A20", "A", "Todo el metal a 15 m gira a tu alrededor y sale contra cada enemigo, guiado por el atium.", ""],
["Ascensión", "S30 I30 P20 T20", "Bf", "20 s de vuelo perfecto: no gastás aguante, no te caés y ves todas las anclas.", ""],
["Señora de la bruma", "S20 I20 T30 C30", "Bf", "20 s invisible en la bruma, sin ruido, moviéndote con monedas.", ""],
["Rebelión", "Z30 L30 C20 B20", "A", "Los NPC a 20 m se rebelan contra sus jefes o se van (los jefes no).", ""],
["Guerrera total", "S20 P30 T30 A20", "Bf", "10 s de todo: más fuerte, ves venir los golpes, esquivás y tus monedas no fallan.", ""],
["Fantasma de acero", "S30 P20 T20 C30", "A", "Salís de tu nube con una lluvia de monedas, golpeás a todos y volvés a desaparecer.", ""],
["Juicio del Inquisidor", "Z20 L20 B30 A30", "Db", "A los alománticos que sentís: 6 s sin metales, sin emociones y sin atium.", ""],
["Puño de Luthadel", "S20 I20 P40 Z20", "A", "Un golpe al piso que levanta todo el metal y enardece a los que caen.", ""],
["Paz de Elend", "T20 Z20 L40 C20", "A", "Calmás a una multitud y nadie la puede enardecer durante 30 s.", ""],
["Sombra del Lord", "T20 L20 C30 B30", "P", "Ni el bronce ni el latón del Lord Legislador te encuentran ni te frenan.", ""],
["Cazadora de Inquisidores", "S20 P20 T30 B30", "Bf", "15 s: un 40 % más contra alománticos, ves sus pulsos y esquivás sus monedas.", ""],
["Danza de Vin", "S30 P30 C20 A20", "Bf", "8 s: esquivás todo, pegás críticos y nadie te sigue con bronce.", ""],
["Ancla del mundo", "S20 I40 P20 T20", "A", "Quedás fija en el aire 6 s y tirás de todo lo que se acerque.", ""],
["Coro de emociones", "T20 Z30 L30 B20", "Db", "Cada alomántico a 20 m siente a la vez miedo y furia: queda 4 s sin hacer nada.", ""],
["Mano invisible", "I30 Z20 L20 C30", "A", "Movés a un NPC con hierro desde tu nube y lo hacés pelear o hablar, sin que sepa que fuiste vos.", ""],
["Ojo que todo ve", "T30 C20 B30 A20", "P", "Ves todo lo que se mueve a 40 m, aunque esté dentro de una nube.", ""],
["Pulso de acero total", "S30 P20 Z20 B30", "A", "Un pulso que empuja a todos los alománticos y los deja enardecidos contra vos.", ""],
["Última moneda", "S40 P10 T20 A30", "A", "Una moneda que atraviesa todo y da en el punto exacto: daño enorme, recarga larga.", ""],
["Refugio", "P20 L30 C30 B20", "Bf", "20 s: tu grupo es invisible para el bronce, está calmo y aguanta más.", ""],
["Furia del koloss", "S10 I20 P40 Z30", "Bf", "10 s: te agrandás y tirás del metal de todo lo que golpeás.", ""],
["Tejido de bruma", "I20 T20 L20 C40", "A", "Dejás 3 nubes falsas que se mueven solas: los enemigos las persiguen.", ""],
["Martillo del herrero", "S20 I30 P30 B20", "A", "Arrastrás a todos los alománticos a 12 m a un punto y los golpeás con peltre.", ""],
["Tiempo robado", "P30 T20 Z20 A30", "Bf", "5 s: tus enemigos dudan y se mueven lento, enardecidos y confundidos.", ""],
["Corona de la Superviviente", "S20 I20 P30 A30", "Bf", "10 s quemás todo a la vez: un 25 % más en todo y la vida no te baja de 1.", ""],
]

# ---- chequeos
names = set(); recipes = set(); bad = []
for n, rec, t, d, o in C:
    rr = r(rec)
    if sum(rr.values()) != 100: bad.append(f"{n}: suma {sum(rr.values())}")
    if any(v % 10 for v in rr.values()): bad.append(f"{n}: no es de 10 en 10")
    if not 2 <= len(rr) <= 4: bad.append(f"{n}: {len(rr)} metales")
    if rr.get("A", 0) > 30: bad.append(f"{n}: atium {rr['A']}")
    if n in names: bad.append(f"nombre repetido {n}")
    key = tuple(sorted(rr.items()))
    if key in recipes: bad.append(f"receta repetida {n}")
    names.add(n); recipes.add(key)
pairs = {tuple(sorted(r(x[1]).keys())) for x in C if len(r(x[1])) == 2}
missing = [p for p in itertools.combinations(sorted(ORDER), 2) if p not in pairs]
print("total", len(C), "| 2:", sum(len(r(x[1])) == 2 for x in C), "3:", sum(len(r(x[1])) == 3 for x in C), "4:", sum(len(r(x[1])) == 4 for x in C))
print("tipos", {TYPES[k]: sum(x[2] == k for x in C) for k in TYPES})
print("pares sin receta", missing, "| problemas", bad)

def cost(rr): return len(rr) + (1 if "A" in rr else 0)
def rec_text(rr): return " · ".join(f"{v} % {M[k].lower()}" for k, v in sorted(rr.items(), key=lambda kv: (-kv[1], ORDER.index(kv[0]))))
def req_text(rr): return ", ".join(f"{M[k].lower()} {v // 10}" for k, v in sorted(rr.items(), key=lambda kv: ORDER.index(kv[0])))

if len(sys.argv) > 1 and sys.argv[1] == "escribir":
    import os
    here = os.path.dirname(os.path.abspath(__file__))
    data = [{"n": n, "r": r(rec), "t": t, "d": d, "o": o} for n, rec, t, d, o in C]
    json.dump(data, open(os.path.join(here, "catalogo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    rows = ["<!-- catálogo: lo escribe tools/generador/catalogo.py; no editar a mano -->"]
    for size, title in [(2, "Dos metales"), (3, "Tres metales"), (4, "Cuatro metales")]:
        rows.append(f"\n### {title}\n\n| # | Habilidad | Receta | Tipo | Cuesta | Pide (nivel del metal) | Qué hace |\n|---|---|---|---|---|---|---|")
        k = 0
        for n, rec, t, d, o in C:
            rr = r(rec)
            if len(rr) != size: continue
            k += 1
            rows.append(f"| {k} | {n}{' (L16)' if o else ''} | {rec_text(rr)} | {TYPES[t]} | {cost(rr)} | {req_text(rr)} | {d} |")
    doc = os.path.join(here, "..", "..", "docs", "generador-de-habilidades.md")
    text = open(doc, encoding="utf-8").read()
    mark = "<!-- catálogo: lo escribe tools/generador/catalogo.py; no editar a mano -->"
    text = text[:text.index(mark)] if mark in text else text
    open(doc, "w", encoding="utf-8").write(text + "\n".join(rows) + "\n")
    print("escrito", doc)
    # El catálogo para el juego (G32): scripts/progression/mix_catalog.gd, lo lee SkillMixer.
    GD = {"S": "steel", "I": "iron", "P": "pewter", "T": "tin", "Z": "zinc", "L": "brass", "C": "copper", "B": "bronze", "A": "atium"}
    import unicodedata, re
    def slug(n):
        n = unicodedata.normalize("NFD", n.lower()).encode("ascii", "ignore").decode()
        return "mix_" + re.sub(r"[^a-z0-9]+", "_", n).strip("_")
    ids = [slug(n) for n, *_ in C]
    assert len(set(ids)) == len(ids), "ids repetidos"
    lines = ["class_name MixCatalog", "## Las habilidades del generador (G31, docs/generador-de-habilidades.md). Lo escribe tools/generador/catalogo.py:",
             "## no editar a mano. kind: A activa, P pasiva, Bf buff, Db debuff. recipe: metal -> porcentaje.", "", "const SKILLS := ["]
    for (n, rec, t, d, o), i in zip(C, ids):
        rr = ", ".join(f'&"{GD[k]}": {v}' for k, v in sorted(r(rec).items(), key=lambda kv: ORDER.index(kv[0])))
        nd = d.replace('"', '\\"')
        lines.append(f'	{{"id": &"{i}", "name": "{n}", "recipe": {{{rr}}}, "kind": "{t}", "l16": {str(bool(o)).lower()},')
        lines.append(f'			"desc": "{nd}"}},')
    lines.append("]")
    gd = os.path.join(here, "..", "..", "scripts", "progression", "mix_catalog.gd")
    open(gd, "w", encoding="utf-8", newline="\n").write("\n".join(lines) + "\n")
    print("escrito", gd)
