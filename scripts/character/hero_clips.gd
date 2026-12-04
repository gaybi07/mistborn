class_name HeroClips
## Qué clip de Meshy (MistbornHood.glb, y si no Vin.glb) usa cada acción de los personajes elegibles. Ningún otro movimiento:
## un estado que no está acá se queda en la guardia (ver ModelRig.clips_only).
## Falta un clip de subir un borde: "climb" sigue siendo un tramo de salto.

## Postura y caminata según lo que tenga en las manos (ver ModelRig.stance_suffix). Los puños van en guardia solo peleando.
const STANCES := {
	"idle_armed_sword": ["Alert"], "walk_sword": ["Spear_Walk"],  # Combat_Stance es de puños: la espada colgaba hacia atrás
	"idle_armed_shield": ["Alert"], "walk_shield": ["Spear_Walk"],  # Walk_Fight_Forward pisa 0,64 m: a 1,6 m/s pedía 2,5× y el pie patinaba
	# Dagas: "Knife Idle" de Mixamo (HeroMixamoXBot), en guardia con el cuchillo al revés; respira y se balancea.
	# Lower_Weapon_Look_Raise era un gesto de bajar y subir el arma (las manos recorrían 60 cm).
	"idle_armed_daggers": ["knife_idle_mx"],
  # con dagas camina normal (walk)
}
## Puños en guardia: "Fighting Idle" de Mixamo (HeroMixamoXBot): puños arriba, respira y se balancea. Antes era el
## primer cuadro de punch_cross congelado (una estatua).
const FISTS := {"idle_armed_fist": ["fight_idle_mx"], "walk_fist": ["Walking"]}
## A toda velocidad (peltre avivado), con cualquier arma. Ver ModelRig.stance_suffix.
const TOP_SPEED := {"sprint_top": ["RunFast"]}  # Lean_Forward_Sprint va a 2,5 m/s: a 11 m/s el pie patinaba 5 m/s
## Clip del que sale la mano cerrada para caminar y correr sin arma (ver ModelRig.fist_clip).
const FIST_HAND := "Punch_Pose"


## Recibir un golpe: sirven para cualquier personaje de Meshy, también NPC y enemigos.
const HITS := {
	"hit": ["Hit_Reaction"], "hit_head": ["Hit_Reaction_to_Waist"], "hit_knockback": ["Step_Back"],
	"hit_front": ["Step_Back"], "hit_back": ["Slap_Reaction"], "hit_left": ["Slap_Reaction"], "hit_right": ["Slap_Reaction"],
	"get_up": ["Arise"],
}
const HIT_CUTS := {
	"hit": [0.0, 0.7], "hit_head": [0.0, 0.7],
	"hit_back": [0.1, 0.5], "hit_left": [0.1, 0.5], "hit_right": [0.1, 0.5],
}

const STATES := {
	"idle": ["Idle_11"], "idle_armed": ["Combat_Stance"],
	"walk": ["Walking"], "run": ["Running"], "sprint": ["RunFast"], "flee": ["Running"],
	# Agachado quieto: Crouch Idle Loop de ActionForge (AFCrouch.glb) con Adjust pecho -20° y cabeza +25° (iba encorvado
	# mirando al piso). Respira y se balancea. El "Crouch Idle" de Mixamo cruzaba los brazos sobre el pecho.
	"crouch_idle": ["crouch_idle_af"],
	 "crouch_walk": ["Cautious_Crouch_Walk_Forward_inplace"],
	"jump": ["Regular_Jump"], "air": ["Regular_Jump"], "land": ["Regular_Jump"], "hang": ["Bar_Hang_Idle"], "climb": ["Regular_Jump"],
	"freefall": ["Dive_Down_and_Land"], "fly": ["Vuelo_B"], "fly_rise": ["idle_loop_adjusted"], "fly_coin": ["Vuelo_Moneda"], "fly_glide": ["Fall2"], "fly_launch": ["Vuelo_A"], "slam": ["Charged_Ground_Slam"], "fall_roll": ["Roll_Dodge_1"],
	"roll": ["Roll_Dodge"], "dodge_left": ["Stand_Dodge"], "dodge_right": ["Stand_Dodge"],
	"slide": ["slide_light"], "swim": ["Swim_Forward"], "swim_idle": ["Swim_Idle"], "down": ["Dead"],
	"block": ["Block5"], "block_shield": ["Block3"], "block_shield_hit": ["Block3"],  # Block5 dejaba el escudo al costado
	# Puños: jab izquierdo y cross derecho (Punch_Combo), otro jab izquierdo (punch_jab de ActionForge) y remate con una
	# patada alta (Step_in_High_Kick). El tercero era un tramo de Punch_Combo_2: la mano no pasaba de la guardia
	# (33-46 cm adelante contra 37 de la guardia), revoleaba el brazo por encima de la cabeza y daba un paso largo;
	# se veía como una ráfaga de manotazos (pedido de Gabi, 21/11).
	"attack_fist": ["Punch_Combo"], "attack_fist_1": ["Punch_Combo"], "attack_fist_2": ["punch_jab"],
	"attack_fist_3": ["Step_in_High_Kick"],
	"attack_sword": ["Weapon_Combo"], "attack_sword_1": ["Weapon_Combo"], "attack_sword_2": ["Weapon_Combo_2"], "attack_sword_3": ["Charged_Slash"], "attack_sword_4": ["Weapon_Combo"],
	"attack_shield": ["Weapon_Combo_1"], "attack_shield_1": ["Weapon_Combo_1"], "attack_shield_2": ["Shield_Push_Left"],
	"attack_daggers": ["Right_Hand_Sword_Slash"], "attack_daggers_1": ["Triple_Combo_Attack"], "attack_daggers_2": ["Triple_Combo_Attack"],
	"attack_daggers_3": ["Double_Blade_Spin"],
	"attack_air": ["Double_Blade_Spin"], "attack_air_fist": ["Rising_Flying_Kick"], "attack_air_sword": ["Charged_Upward_Slash"], "attack_air_shield": ["Sword_Judgment"],
	"throw": ["mage_soell_cast_4"], "allomancy": ["mage_soell_cast_3"],
	"coin_wave": ["mage_soell_cast_2"], "coin_shield": ["Charged_Spell_Cast"],
	"pickup": ["Collect_Object"],
	"jump_crouch": ["Jump_and_Grab_Wall"], "jump_double": ["Parkour_Vault_3"],
	
	"roll_slide": ["slide_light"], "dash": ["Roll_Dodge"],
	"stop": ["Sprint_and_Sudden_Stop"],  # frenar desde la carrera con el pie que toca (ver ModelRig._start_stop)
	# Feruquimia (L14-L15, ver Feruchemy): los poderes de cuerpo entero, con clips de Vin.glb y HeroMixamoXBot elegidos
	# en hojas de cuadros sobre Vin (03/12).
	# Caída de plomo: "Dive Down and Land 2", desde que toca el piso (17 %, aterrizaje de héroe con el brazo arriba)
	# hasta que se termina de parar (62 %).
	"feru_lead_land": ["Dive_Down_and_Land_2"],
	# Ancla: "Angry Ground Stomp 2", se planta con un pisotón (pie derecho al 36 %).
	"feru_anchor": ["Angry_Ground_Stomp_2"],
	# Paso veloz: "Pull Heavy Start" de Mixamo, el cuerpo inclinado hacia adelante como arrancando un pique.
	"feru_steel_dash": ["pull_heavy_start_mx"],
	# Agarre: "Over Shoulder Throw": con el brazo ya estirado agarrando (25 %), lo sube por encima del hombro y lo tira
	# (76 %). Desde el 15 % y en 1,2 s iba al tope (2,4×) y la mano saltaba a 10 m/s: ahora en 1,8 s. Termina al 79 %:
	# después se agacha y la suela se hundía 8 cm. El pie apoyado patina ~0,4 m/s (el paso del clip; feet_check).
	"feru_grab": ["Over_Shoulder_Throw"],
	# Empujón de gigante: "Skill 02": las dos manos adelante de golpe (pico de la mano al 75 %).
	"feru_shove": ["Skill_02"],
	# Siesta: "Sit Cross Legged on Floor", sentada con las piernas cruzadas (se queda en el último cuadro).
	"feru_nap": ["Sit_Cross_Legged_on_Floor"],
	# Segunda vida (oro): "Push Up to Idle", se levanta del piso boca abajo (después de "down") hasta pararse.
	"feru_rise": ["push_up_to_idle"],
	# Cerrar heridas: el final de "Catching Breath", agachada con las manos en las rodillas, recuperando el aire.
	"feru_mend": ["Catching_Breath"],
}

## fly_rise (subiendo): Idle Loop de ActionForge retocado (brazos -48° afuera y -18° atrás, cabeza +25°, postura -8°),
## pose tipo Ironman: derecho, brazos abajo y un poco abiertos. Piernas juntas y estiradas con una capa de rotaciones
## en el cuadro 1 (ejes globales): thigh_l (10, 0, 12), thigh_r (-19, -25, -15), foot_l X 30, foot_r X 42 (puntas abajo).

## Tramo de un clip que usa cada estado: [desde, hasta, golpe]. "golpe" es el pico de velocidad de la mano, medido en el clip;
## en los tajos anchos de espada, cuando la hoja cruza por delante (medido en Vin con tools/anim_check).
## Los combos se reparten entre los pasos del combo.
const CUTS := {
	"jump": [0.12, 0.6], "land": [0.62, 1.0], "climb": [0.2, 0.5],
	"attack_fist": [0.1, 0.38, 0.27], "attack_fist_1": [0.38, 0.7, 0.51], "attack_fist_2": [0.1, 0.6, 0.23],
	# Patada: el pie llega a 72 cm adelante y 1,2 m de alto al 40 %; corta al 62 % (antes 80 %): después baja la pierna
	# saltando en un pie con los brazos abiertos, y el fundido a la guardia ya la baja.
	"attack_fist_3": [0.0, 0.62, 0.38],
	"attack_sword": [0.05, 0.27, 0.18], "attack_sword_1": [0.27, 0.47, 0.35], "attack_sword_2": [0.12, 0.38, 0.245], "attack_sword_3": [0.2, 0.8, 0.55], "attack_sword_4": [0.47, 0.9, 0.61],
	"attack_shield": [0.08, 0.35, 0.23], "attack_shield_1": [0.35, 0.58, 0.48], "attack_shield_2": [0.1, 0.6, 0.3],
	"attack_daggers": [0.05, 0.7, 0.35], "attack_daggers_1": [0.27, 0.44, 0.35], "attack_daggers_2": [0.44, 0.75, 0.52],
	"attack_daggers_3": [0.05, 0.32, 0.27],  # después del 32 % el giro se queda quieto agachado
	"attack_air": [0.05, 0.32, 0.27], "attack_air_fist": [0.0, 0.8, 0.35], "attack_air_sword": [0.1, 0.6, 0.32], "attack_air_shield": [0.1, 0.4, 0.23],
	"throw": [0.1, 0.7, 0.24], "coin_wave": [0.0, 0.7, 0.41], "coin_shield": [0.1, 0.8, 0.65],
	"pickup": [0.2, 0.7],
	"jump_crouch": [0.12, 0.55], "jump_double": [0.12, 0.8], "fly_launch": [0.1, 0.45], "slam": [0.1, 0.95, 0.55],
	"roll_slide": [0.05, 0.85], "dash": [0.25, 0.8],
	# Feruquimia (ver STATES).
	"feru_lead_land": [0.17, 0.62], "feru_anchor": [0.15, 0.55, 0.36], "feru_steel_dash": [0.45, 0.75],
	"feru_grab": [0.25, 0.79, 0.76], "feru_shove": [0.45, 0.82, 0.75], "feru_rise": [0.0, 0.85], "feru_mend": [0.62, 0.95],
}

## Estados que se quedan quietos en un cuadro del clip: el aire no tiene un clip que se repita. Fracción del clip.
const HOLDS := {"fly_glide": 0.95, "air": 0.55, "freefall": 0.8, "slide": 0.25, "allomancy": 0.5}

## Cuánto puede girar el pecho siguiendo al clip en cada poder (grados; si no está, ModelRig.CHEST_TWIST_MAX).
## Encender metal: el clip gira el cuerpo de -43° a +44° y Vin quedaba de espaldas en un gesto de concentración.
const CHEST_TWIST := {"burn_focus": 20.0}

## Gestos de poderes en la mitad de arriba del cuerpo: nombre en el juego -> [clip, desde, hasta, golpe].
const SKILLS := {
	# Empuje: los dos brazos derecho adelante a la altura del hombro (el de antes bajaba los brazos a los costados).
	"steel_push": ["Punch_Forward_with_Both_Fists", 0.3, 0.6, 0.45],
	"iron_pull": ["mage_soell_cast_3", 0.1, 0.6, 0.27],
	"pull_heavy": ["mage_soell_cast_3", 0.1, 0.6, 0.27],
	# ActionForge: Overhandthrow con el pecho y la cabeza enderezados (Adjust: pecho -20°, cabeza +20°), desde lo alto
	# del armado hasta que termina el tirón (después se encorva mucho), a menos de la mitad de velocidad: entero va demasiado rápido.
	# Suelta en el cuadro 12 (29 %). Al terminar se funde en 0,5 s con la pose de empujar la moneda.
	# Armado más rápido (séptimo valor: velocidad hasta el tiro) y brazo izquierdo con 0,18 s de retraso (octavo).
	"coin_flick": ["overhandthrow_adjusted", 0.12, 0.36, 0.29, 0.47, 0.5, 0.81, 0.18],
	## Ráfaga: gesto lento que se frena al final (quinto valor: velocidad fija del clip; sexto, si está: se queda en el
	## último cuadro y se funde en esos segundos, sin la pausa de SLOW_SKILL_HOLD).
	# Ráfaga: lanzamiento de revés tipo kunai: "Frisbee Throw" de Mixamo (HeroMixamoXBot). La mano derecha va al lado
	# izquierdo del pecho (codo ~105°, 30-37 %) y barre paralela al piso hacia afuera estirando el codo hasta ~166°;
	# las monedas salen al 44 %. A su velocidad. Termina al 47 %: hasta el 50 % el brazo quedaba estirado y colgando.
	# El clip gira todo el cuerpo; el pecho lo acompaña con ModelRig._twist_chest (si no, la mano pasaba por la espalda).
	"coin_wave": ["frisbee_throw_mx", 0.27, 0.47, 0.44, 1.0, 0.25],
	"field": ["mage_soell_cast_1", 0.2, 0.65, 0.5],
	"coin_shield": ["mage_soell_cast_6", 0.1, 0.7, 0.4],
	"coin_magnet": ["mage_soell_cast_7", 0.3, 0.9, 0.55],
	"spear": ["mage_soell_cast_3", 0.1, 0.6, 0.27],
	"burn_focus": ["mage_soell_cast_6", 0.1, 0.45, 0.35],
	"pewter_flex": ["Charged_Spell_Cast", 0.1, 0.45, 0.23],
	"drink": ["Stand_and_Drink", 0.2, 0.6, 0.55],  # hasta que la mano llega a la boca (57 %)
	# Poderes que no tenían gesto: clips de Mixamo bajados sobre CH36 (HeroMixamoXBot), medidos con arm_measure.
	# Marca del cazador: "Pointing Forward"; la mano izquierda señala adelante a la altura del pecho (45 %).
	"hunter_mark": ["pointing_forward_mx", 0.25, 0.62, 0.45],
	# Foco: "Thinking"; la mano derecha va al mentón (25 %) y se queda pensando hasta el 66 %.
	"tin_focus": ["thinking_mx", 0.10, 0.66, 0.25],
	# Mente despejada: "Focus" (se saca el dolor de cabeza): manos en la cabeza y las suelta abriendo los brazos (55 %).
	"clear_mind": ["focus_mx", 0.20, 0.80, 0.55],
	# Sentidos extremos: "Looking Around": gira el torso y la cabeza a un lado y al otro.
	"extreme_senses": ["looking_around_mx", 0.05, 0.85, 0.35],
	# Arrastre: "Pulling A Rope": dos tirones mano sobre mano (la derecha estirada al 20 % y al 40 %).
	"iron_drag": ["rope_pull_mx", 0.15, 0.52, 0.30],
	# Desarme: un solo tirón del mismo clip: el brazo estirado (codo 149°) vuelve al pecho (82°) al 30 %.
	"disarm": ["rope_pull_mx", 0.17, 0.32, 0.28],
	# Atracción masiva: "Standing 2H Magic Area Attack 02": abre los brazos y los junta adelante hasta el pecho (48 %);
	# corta antes de la explosión hacia afuera.
	"mass_yank": ["magic_pull_blast_mx", 0.15, 0.52, 0.48],
	# Furia: "Roar": se encorva, abre los brazos hacia atrás y ruge (pecho 34° adelante).
	"fury": ["roar_mx", 0.15, 0.85, 0.35],
	# G19: los pedidos de Lucho para cinc y latón (tabla en docs/TAREAS.md), con clips que ya estaban, medidos con
	# arm_measure (mano: -z es adelante). El cuarto valor es el pico de la mano, cuando sale el efecto.
	# Ira: "Angry Point": el brazo derecho doblado y tenso adelante, a la altura del pecho (20 %).
	"zinc_fury": ["angry_point_mx", 0.05, 0.45, 0.2],
	# Pánico: "Magic Pull Clap": sube los brazos abiertos y los tira juntos adelante de golpe (60 %).
	"zinc_panic": ["magic_pull_clap_mx", 0.4, 0.75, 0.6],
	# Avaricia: el principio de "Over Shoulder Throw" (10-35 %): estira el brazo adelante y suelta la moneda, derecha y
	# despreocupada (pico de la mano al 20 %, 4,4 m/s), a su velocidad. Antes era "Coin Throw" de ActionForge (un tajo de
	# espada retocado): se doblaba casi 90° con la cabeza a la cintura y la mano llegaba a 13 m/s. "Female Crouch Pick
	# Throw Forward" también se doblaba (el clip agacha las rodillas y el gesto solo copia la espalda) (03/12).
	"zinc_greed": ["Over_Shoulder_Throw", 0.1, 0.35, 0.2, 1.0],
	# Domar: "Reaching Out": la mano derecha se estira hacia adelante y sube hasta el pecho, ofreciendo (70 %).
	"zinc_tame": ["reaching_out_mx", 0.2, 0.9, 0.7],
	# Tormenta de emociones: "Burst Open": cierra los brazos y los abre de golpe hasta los costados (50 %).
	"zinc_storm": ["burst_open_mx", 0.05, 0.65, 0.5],
	# Calma: el mismo "Reaching Out", hasta que la palma queda adelante (no hay uno que la baje despacio).
	"brass_calm": ["reaching_out_mx", 0.2, 0.8, 0.6],
	# Desaliento: "Grip and Throw Down": levanta la mano y la tira hacia abajo y atrás, con desdén (78 %). A 1,3× fijo:
	# en 1,2 s iba a 1,76× y la mano saltaba a 9-10 m/s contra 4 de los cuadros vecinos (03/12).
	"brass_dishearten": ["Grip_and_Throw_Down", 0.45, 0.9, 0.78, 1.3],
	# Rendición: "Spell Simple Enter" de ActionForge: el brazo izquierdo se estira firme adelante (80 %), a 0,7.
	"brass_yield": ["spell_simple_enter", 0.0, 1.0, 0.8, 0.7],
	# Sosegar multitud: "Push Forward and Stop": las dos manos adelante y después bajan (80 %).
	"brass_crowd": ["Push_Forward_and_Stop", 0.1, 0.9, 0.8],
	# Feruquimia (L14-L15, ver Feruchemy). Los que se parecen a uno que ya estaba usan ese mismo (Feruchemy.GESTURE):
	# las mentes, encender metal; Golpe de yunque y Mano ardiente, apretar el puño (pewter_flex); Rastro y Recordar
	# camino, señalar (hunter_mark); Ecolocación, el aplauso (zinc_panic); Plan rápido y Memoria del guardador, pensar
	# (tin_focus); Mente en llamas, las manos a la cabeza (clear_mind); Ola de calor, abrir los brazos (zinc_storm).
	# Los demás, clips de HeroMixamoXBot y Vin.glb medidos con peaks (pico de la mano) sobre Vin:
	# Sentidos dormidos: "Standing Yell": se tapa los oídos con las dos manos (20-50 %).
	"feru_dull": ["standing_yell_mx", 0.2, 0.5, 0.3],
	# Oído lejano: "Look Around Body": se lleva la mano a la oreja (15-33 %); el clip es lento (13 s), va acelerado.
	"feru_eavesdrop": ["look_around_body_mx", 0.15, 0.33, 0.25],
	# Masa imparable: "Sword Shout": levanta el brazo como para cargar (pico al 19 %).
	"feru_juggernaut": ["Sword_Shout", 0.12, 0.35, 0.19],
	# Coloso: "Taunt Flex": abre los brazos y saca músculo (36 %).
	"feru_colossus": ["taunt_flex_mx", 0.2, 0.6, 0.36],
	# Manos rápidas: "Fighting Idle": sube los puños a la guardia.
	"feru_hands": ["fight_idle_mx", 0.0, 0.3, 0.1],
	# Horno: "Yelling Out": se inclina y grita con los brazos atrás.
	"feru_furnace": ["yelling_out_mx", 0.15, 0.5, 0.3],
	# Despertar: "Shaking It Off": se sacude.
	"feru_wake": ["shaking_it_off_mx", 0.25, 0.6, 0.4],
	# Ojo abierto: "Alert Quick Turn Right": gira alerta (36 %).
	"feru_open_eye": ["Alert_Quick_Turn_Right", 0.3, 0.8, 0.36],
	# Años de golpe: el principio de "Catching Breath": se acomoda los hombros y los brazos. Del 15 al 45 % iba 2,3×
	# más rápido y la mano saltaba a 8 m/s (vecinos 3): un tramo más corto, a 1,2×.
	"feru_shake": ["Catching_Breath", 0.18, 0.34, 0.27],
	# Juventud plena: "Motivational Cheer": los dos brazos arriba (52 %).
	"feru_youth": ["Motivational_Cheer", 0.4, 0.62, 0.52],
}
