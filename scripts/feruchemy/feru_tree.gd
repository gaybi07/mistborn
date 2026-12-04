class_name FeruTree
## Catálogo de la feruquimia (L14-L15, diseño en docs/arbol-de-feruquimia.md): los poderes, su rama en el árbol (K) y
## sus textos. SkillTree los suma a los de la alomancia (all_skills, LAYOUTS[&"feruchemy"], DESCRIPTIONS); lo que
## hacen está en Feruchemy. Cada metal: su Mente (guardar y sacar) junto a la raíz, una rama arriba, otra abajo y el
## final a la derecha, que pide las dos.

## Metales que solo son de feruquimia (no se queman ni van en F1-F9): nombre y color, como Allomancy.METALS.
const ONLY_METALS := {
	&"gold": {"label": "Oro", "color": Color(1.0, 0.78, 0.22)},
}
## Orden de los metales en K y en la sala de pruebas.
const METALS: Array[StringName] = [&"steel", &"iron", &"pewter", &"atium", &"zinc", &"copper", &"bronze", &"tin", &"brass", &"gold"]
## Qué guarda cada uno (lo que dice K debajo del nombre).
const ATTRIBUTE := {
	&"steel": "Velocidad", &"iron": "Peso", &"pewter": "Fuerza", &"atium": "Edad", &"zinc": "Rapidez mental",
	&"copper": "Recuerdos", &"bronze": "Vigilia", &"tin": "Sentidos", &"brass": "Calor", &"gold": "Salud",
}

## [metal, clave, tipo, nombre, lugar]. Lugar: "mind" junto a la raíz; "a1", "a2" rama de arriba; "b1", "b2" rama de
## abajo; "end" el final (pide la última de cada rama).
const _SPEC := [
	[&"iron", "mind", 1, "Mente de hierro", "mind"], [&"iron", "feather", 1, "Pluma", "a1"], [&"iron", "lead", 1, "Caída de plomo", "a2"],
	[&"iron", "anvil", 1, "Golpe de yunque", "b1"], [&"iron", "anchor", 1, "Ancla", "b2"], [&"iron", "juggernaut", 1, "Masa imparable", "end"],
	[&"steel", "mind", 1, "Mente de acero", "mind"], [&"steel", "dash", 1, "Paso veloz", "a1"], [&"steel", "wallrun", 0, "Correr por paredes", "a2"],
	[&"steel", "hands", 1, "Manos rápidas", "b1"], [&"steel", "evade", 0, "Esquiva veloz", "b2"], [&"steel", "whirl", 1, "Torbellino", "end"],
	[&"tin", "mind", 1, "Mente de estaño", "mind"], [&"tin", "trail", 1, "Rastro", "a1"], [&"tin", "eavesdrop", 1, "Oído lejano", "a2"],
	[&"tin", "numb", 0, "Insensible", "b1"], [&"tin", "dull", 1, "Sentidos dormidos", "b2"], [&"tin", "echo", 1, "Ecolocación", "end"],
	[&"pewter", "mind", 1, "Mente de peltre", "mind"], [&"pewter", "bull", 0, "Brazos de toro", "a1"], [&"pewter", "grab", 1, "Agarre", "a2"],
	[&"pewter", "shove", 1, "Empujón de gigante", "b1"], [&"pewter", "guardbreak", 0, "Rompeguardias", "b2"], [&"pewter", "colossus", 1, "Coloso", "end"],
	[&"zinc", "mind", 1, "Mente de cinc", "mind"], [&"zinc", "reflex", 0, "Reflejo mental", "a1"], [&"zinc", "instant", 1, "Respuesta inmediata", "a2"],
	[&"zinc", "tactician", 0, "Táctico", "b1"], [&"zinc", "plan", 1, "Plan rápido", "b2"], [&"zinc", "blaze", 1, "Mente en llamas", "end"],
	[&"brass", "mind", 1, "Mente de latón", "mind"], [&"brass", "hand", 1, "Mano ardiente", "a1"], [&"brass", "wave", 1, "Ola de calor", "a2"],
	[&"brass", "kiln", 0, "Piel de horno", "b1"], [&"brass", "furnace", 1, "Horno", "end"],
	[&"copper", "mind", 1, "Mente de cobre", "mind"], [&"copper", "places", 0, "Memoria de lugares", "a1"], [&"copper", "path", 1, "Recordar camino", "a2"],
	[&"copper", "scholar", 0, "Estudioso", "b1"], [&"copper", "faces", 0, "Recordar rostros", "b2"], [&"copper", "archive", 1, "Memoria del guardador", "end"],
	[&"bronze", "mind", 1, "Mente de bronce", "mind"], [&"bronze", "nap", 1, "Siesta", "a1"], [&"bronze", "light_sleep", 0, "Sueño ligero", "a2"],
	[&"bronze", "alert", 0, "Alerta", "b1"], [&"bronze", "wake", 1, "Despertar", "b2"], [&"bronze", "open_eye", 1, "Ojo abierto", "end"],
	[&"atium", "mind", 1, "Mente de atium", "mind"], [&"atium", "young", 0, "Cuerpo joven", "a1"], [&"atium", "shake", 1, "Años de golpe", "b1"],
	[&"atium", "youth", 1, "Juventud plena", "end"],
	[&"gold", "mind", 1, "Mente de oro", "mind"], [&"gold", "mend", 1, "Cerrar heridas", "a1"], [&"gold", "blood", 0, "Sangre de oro", "a2"],
	[&"gold", "reserve", 0, "Reserva de vida", "b1"], [&"gold", "second", 0, "Segunda vida", "end"],
]
## Dónde va cada lugar respecto de la raíz (como el cobre, el bronce y el atium de la alomancia).
const _SPOT := {"mind": Vector2(75, 0), "a1": Vector2(170, -150), "a2": Vector2(320, -220), "b1": Vector2(170, 150),
		"b2": Vector2(320, 220), "end": Vector2(400, 0)}


static func id_of(metal: StringName, key: String) -> StringName:
	return StringName("feru_%s_%s" % [metal, key])


## La Mente de un metal (guardar y sacar).
static func mind_of(metal: StringName) -> StringName:
	return id_of(metal, "mind")


## Entradas para SkillTree.SKILLS (las arma una vez).
static var _skills: Array = []
static func skills() -> Array:
	if _skills.is_empty():
		for e: Array in _SPEC:
			_skills.append({"id": id_of(e[0], e[1]), "metal": e[0], "legacy_level": 1, "tree": &"feruchemy",
					"kind": SkillTree.Kind.ACTIVE if e[2] == 1 else SkillTree.Kind.PASSIVE, "name": e[3]})
	return _skills


## SkillTree.LAYOUTS[&"feruchemy"]: [id, posición, padres] por metal, los padres antes que los hijos.
static var _layout: Dictionary = {}
static func layout() -> Dictionary:
	if not _layout.is_empty():
		return _layout
	for metal: StringName in METALS:
		var places := {}
		for e: Array in _SPEC:
			if e[0] == metal:
				places[e[4]] = id_of(metal, e[1])
		var mind: StringName = places["mind"]
		var rows: Array = [[mind, _SPOT["mind"], [&"root"]]]
		var ends: Array[StringName] = []
		for branch in ["a", "b"]:
			var prev := mind
			for step in ["1", "2"]:
				var place: String = branch + step
				if places.has(place):
					rows.append([places[place], _SPOT[place], [prev]])
					prev = places[place]
			ends.append(prev)
		if places.has("end"):
			rows.append([places["end"], _SPOT["end"], ends])
		_layout[metal] = rows
	return _layout


const DESCRIPTIONS := {
	# Hierro: peso.
	&"feru_iron_mind": "Mente de hierro: guarda tu peso.\nMantené la tecla para guardar: quedás más liviana (saltás más alto y caés más lento, pero los golpes y empujes te mandan más lejos).\nUn toque saca (doble toque, saca fuerte): quedás más pesada, más lenta, casi no te empujan y tus golpes empujan más.",
	&"feru_iron_feather": "En el aire: te volvés muy liviana, planeás despacio y no te hacés daño al caer. Liviana, el empuje de acero te lanza más lejos.\nGasta 1 s de carga por segundo; termina al tocar el piso.",
	&"feru_iron_lead": "En el aire: te volvés muy pesada y caés en picada. Al tocar el piso, una onda aturde y pega en área; daño y radio crecen con la altura de la caída.\nGasta el 15 % de la mente.",
	&"feru_iron_anvil": "Tu próximo golpe (en 5 s) lleva todo tu peso: hace la mitad más de daño, empuja el triple y tumba.\nGasta el 10 % de la mente.",
	&"feru_iron_anchor": "4 s inamovible: ningún golpe, empuje ni tirón te mueve, y tus tirones de hierro arrastran hacia vos lo que antes te arrastraba a vos.\nGasta el 20 % de la mente.",
	&"feru_iron_juggernaut": "5 s corriendo muy pesada: atropellás y tirás a todos los que cruzás, y nada te frena.\nGasta el 35 % de la mente.",
	# Acero: velocidad.
	&"feru_steel_mind": "Mente de acero: guarda tu velocidad.\nGuardando, te movés un 30 % más lento. Sacando, un 30 % más rápido (sacando fuerte, un 60 %).",
	&"feru_steel_dash": "8 m casi instantáneos hacia donde vas, como un borrón; mientras dura, los golpes te pasan de largo. No pega: sirve para esquivar o ponerte detrás.\nGasta el 10 % de la mente.",
	&"feru_steel_wallrun": "Pasiva: sacando y corriendo, si llegás a una pared la subís corriendo unos metros.",
	&"feru_steel_hands": "Tu combo encadena el doble de rápido mientras dure.\nGasta 1 s de carga por segundo (4 s).",
	&"feru_steel_evade": "Pasiva: sacando, la voltereta recorre casi el doble.",
	&"feru_steel_whirl": "Golpeás uno tras otro a todos los enemigos a 10 m (hasta 6), a toda velocidad, y volvés a tu lugar.\nGasta el 40 % de la mente.",
	# Estaño: sentidos.
	&"feru_tin_mind": "Mente de estaño: guarda tus sentidos.\nGuardando, ves apagado, pero te encandilan y te sacuden la mitad. Sacando, ves más lejos (la vista se cierra un poco hacia adelante).",
	&"feru_tin_trail": "Apuntá a alguien: mientras dure, va dejando un rastro brillante en el piso para seguirlo (aunque se vaya).\nGasta 1 s de carga por segundo.",
	&"feru_tin_eavesdrop": "Mientras dure, sabés qué piensan hacer los que están a 40 m: aparece sobre cada uno.\nGasta 1 s de carga por segundo.",
	&"feru_tin_numb": "Pasiva: guardando, los golpes casi no te sacuden.",
	&"feru_tin_dull": "Mientras dure, no te encandilan ni te sacuden, pero casi no ves.\nGasta 1 s de carga por segundo.",
	&"feru_tin_echo": "8 s: ves monedas, objetos de metal, puertas y cosas para usar a 30 m, a través de las paredes. Gente no: eso es la alomancia del estaño.\nGasta el 30 % de la mente.",
	# Peltre: fuerza.
	&"feru_pewter_mind": "Mente de peltre: guarda tu fuerza.\nGuardando, pegás un 30 % menos. Sacando, un 30 % más y empujás más (sacando fuerte, un 60 %).",
	&"feru_pewter_bull": "Pasiva: sacando, tus golpes empujan mucho más a la gente y a las cosas.",
	&"feru_pewter_grab": "Agarrás a quien tengas adelante (4 m), lo levantás y lo tirás adonde apuntás; queda aturdido.\nGasta el 15 % de la mente.",
	&"feru_pewter_shove": "Un golpe que lanza lejos a quien tengas adelante; los que estén donde cae también reciben daño.\nGasta el 12 % de la mente.",
	&"feru_pewter_guardbreak": "Pasiva: sacando, cada golpe rompe la guardia y deja un instante aturdido.",
	&"feru_pewter_colossus": "8 s: te agrandás, pegás el doble y empujás el doble, y nada te sacude; pero vas más lenta. Al terminar quedás sin aliento.\nGasta el 40 % de la mente.",
	# Cinc: rapidez mental.
	&"feru_zinc_mind": "Mente de cinc: guarda tu rapidez mental.\nGuardando, las recargas de tus poderes van un 30 % más lentas. Sacando, un 30 % más rápidas (sacando fuerte, un 60 %).",
	&"feru_zinc_reflex": "Pasiva: sacando, tenés el doble de tiempo para el parry.",
	&"feru_zinc_instant": "Cortás lo que estés haciendo (golpe, poder) y quedás libre para actuar al instante.\nGasta el 10 % de la mente.",
	&"feru_zinc_tactician": "Pasiva: sacando, ves sobre cada enemigo a 25 m si está por atacar.",
	&"feru_zinc_plan": "El próximo poder de alomancia o feruquimia que uses no tiene recarga.\nGasta el 15 % de la mente.",
	&"feru_zinc_blaze": "Todas tus recargas vuelven a cero.\nGasta el 40 % de la mente.",
	# Latón: calor.
	&"feru_brass_mind": "Mente de latón: guarda tu calor.\nGuardando, te enfriás: vas un poco más lenta, pero tus golpes enfrían y frenan al enemigo. Sacando, tus golpes queman.",
	&"feru_brass_hand": "Cada golpe prende fuego al enemigo: quema más fuerte y más rato.\nGasta 1 s de carga por segundo.",
	&"feru_brass_wave": "Un anillo de calor sale de vos y se agranda hasta 12 m: quema y empuja a los que alcanza, sin aturdir.\nGasta el 25 % de la mente.",
	&"feru_brass_kiln": "Pasiva: sacando, el fuego y los poderes de área te hacen la mitad.",
	&"feru_brass_furnace": "8 s: quemás a todos los que estén a 6 m.\nGasta el 40 % de la mente.",
	# Cobre: recuerdos.
	&"feru_copper_mind": "Mente de cobre: guarda recuerdos.\nGuardando, olvidás por dónde vas: la brújula se apaga. Sacando, aprendés más: +20 % de experiencia.",
	&"feru_copper_places": "Pasiva: sacando, ves de lejos las puertas y las cosas para usar que tenés cerca (40 m).",
	&"feru_copper_path": "Mientras dure, una estela en el piso te lleva a tu objetivo.\nGasta 1 s de carga por segundo.",
	&"feru_copper_scholar": "Pasiva: sacando, otro +20 % de experiencia.",
	&"feru_copper_faces": "Pasiva: sacando, sobre la gente a 20 m aparece quién es y si es peligrosa.",
	&"feru_copper_archive": "Ves todo lo que hay para encontrar cerca (60 m): puertas, monedas y objetos de metal, y el camino a tu objetivo.\nGasta el 40 % de la mente.",
	# Bronce: vigilia.
	&"feru_bronze_mind": "Mente de bronce: guarda tu vigilia.\nGuardando, te da sueño: ves con los bordes oscuros y vas un poco más lenta. Sacando, bien despierta: los golpes te sacuden menos.",
	&"feru_bronze_nap": "Quieta: dormís una siesta y recuperás vida y aguante rápido. Moverte la corta.\nGasta 1 s de carga por segundo.",
	&"feru_bronze_light_sleep": "Pasiva: en la siesta te despertás sola si un enemigo se acerca a 12 m.",
	&"feru_bronze_alert": "Pasiva: sacando, los golpes por la espalda te hacen la mitad.",
	&"feru_bronze_wake": "Te sacás de encima el encandilamiento y la sacudida al instante; se puede usar ya aturdida.\nGasta el 15 % de la mente.",
	&"feru_bronze_open_eye": "10 s: no te encandilan ni te sacuden, y los golpes por la espalda te hacen la mitad.\nGasta el 30 % de la mente.",
	# Atium: edad.
	&"feru_atium_mind": "Mente de atium: guarda años.\nGuardando, envejecés: menos aguante máximo y un poco más lenta. Sacando, rejuvenecés: recuperás el aguante más rápido y te sacuden menos.",
	&"feru_atium_young": "Pasiva: sacando, recuperás el aguante el doble de rápido.",
	&"feru_atium_shake": "Te sacudís todo lo malo: encandilado, aplacado, enardecido, sin aliento y el arrastre del peltre.\nGasta el 20 % de la mente.",
	&"feru_atium_youth": "Te curás la mitad de la vida y todo el aguante.\nGasta el 50 % de la mente.",
	# Oro: salud.
	&"feru_gold_mind": "Mente de oro: guarda salud.\nGuardando, tu vida máxima baja un 30 % y te curás la mitad de rápido. Sacando, regenerás vida (2 % por segundo; sacando fuerte, 6 %).",
	&"feru_gold_mend": "Te curás un 25 % de la vida al instante.\nGasta el 20 % de la mente.",
	&"feru_gold_blood": "Pasiva: sacando, te curás aunque te acaben de pegar (sin esperar).",
	&"feru_gold_reserve": "Pasiva: la mente de oro guarda un 50 % más.",
	&"feru_gold_second": "Pasiva: si caés con la mente de oro por la mitad o más, quedás 3 s en el piso y te levantás con la mitad de la vida. Gasta el 50 % de la mente; una vez cada 2 minutos.",
}
