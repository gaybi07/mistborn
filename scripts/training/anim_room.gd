extends Node3D
## Sala de animaciones (Ctrl+F9): cada personaje del juego con cada clip que tiene resuelto, en bucle y como lo juega el
## juego (tramos de HeroClips.CUTS, velocidades, gestos de poderes en la capa de arriba). En los golpes y los poderes
## que pegan hay un muñeco enfrente que recibe el impacto en el momento en que el juego aplica el daño.
## No guarda nada: el personaje elegido y la velocidad del juego se restauran al salir.
##   ↑ ↓ personaje · ← → animación · Re Pág / Av Pág grupo · 1-4 arma de los héroes · Espacio pausa · L cámara lenta
##   R repetir · arrastrar con el mouse: girar · rueda: acercar · Esc: volver a la ciudad

const PAUSE := 0.6  ## s quieto entre una vuelta y la siguiente
const NATURAL := 5.0  ## duración que se le pide a un clip suelto: más que el clip, así va a su velocidad
const FOREVER := 1e9
const WEAPON_NAMES := ["puños", "dagas", "espada", "espada y escudo"]
const WEAPONS := [HumanoidRig.Weapon.NONE, HumanoidRig.Weapon.DAGGERS, HumanoidRig.Weapon.SWORD, HumanoidRig.Weapon.SWORD]
const REACH := [0.15, 0.35, 0.85, 0.85]  ## m que el arma alarga el brazo (ModelRig.STRIKE_REACH)
## Qué le pasa al muñeco con cada tipo de poder de Champion.KITS y LordPowers.POWERS.
const POWER_REACT := {"cone": "push", "area": "push", "shield": "push", "field": "look", "volley": "hit", "strip": "heavy",
		"pull": "pull", "leap": "heavy", "disarm": "pull", "magnet": "hit", "yank": "pull", "dash": "hit", "heal": ""}
## Gestos de los héroes (HeroClips.SKILLS): qué le hacen al muñeco ("look": está para ver a quién apunta, sin golpe).
const SKILL_REACT := {"steel_push": "push", "field": "push", "coin_shield": "push", "fury": "push", "spear": "heavy",
		"iron_pull": "pull", "pull_heavy": "pull", "iron_drag": "pull", "mass_yank": "pull", "disarm": "pull",
		"coin_magnet": "pull", "coin_flick": "hit", "coin_wave": "hit", "hunter_mark": "look"}
## Cuánto dura cada gesto en el juego (player.gd y scripts/allomancy); los demás, 1 s.
const SKILL_TIME := {"coin_flick": 0.7, "tin_focus": 1.6, "hunter_mark": 1.2, "clear_mind": 1.8, "extreme_senses": 2.4,
		"fury": 2.0, "iron_drag": 2.4, "mass_yank": 1.0, "disarm": 1.0, "coin_magnet": 0.9, "coin_wave": 0.9,
		"coin_shield": 0.9, "field": 1.0, "drink": 1.2, "brass_crowd": 1.2}
## Orden de la lista: por el principio del nombre del estado.
const ORDER := ["idle", "walk", "run", "sprint", "flee", "stop", "crouch", "sad", "carry", "jump", "air", "land",
		"freefall", "fly", "slam", "fall", "climb", "hang", "swim", "slide", "roll", "dash", "dodge", "block", "attack",
		"throw", "coin", "allomancy", "pickup", "hit", "get_up", "down"]
## Movimientos de los héroes con el cuerpo moviéndose como en el juego (los clips no lo mueven): saltos, caídas,
## rodadas, vuelo... run: m/s corriendo antes; height: m del salto (Player.JUMP_HEIGHT_*); from: m de altura de la
## caída; act: qué hace además (ver _move).
const MOVES := [
	{"label": "Salto (quieta)", "run": 0.0, "height": Player.JUMP_HEIGHT_STAND},
	{"label": "Salto corriendo", "run": 5.0, "height": Player.JUMP_HEIGHT_RUN},
	{"label": "Salto agachada", "run": 0.0, "height": Player.JUMP_HEIGHT_STAND, "act": "crouch"},
	{"label": "Doble salto", "run": 0.0, "height": Player.JUMP_HEIGHT_STAND, "double": true},
	{"label": "Caída de 3 m", "run": 0.0, "from": 3.0},
	{"label": "Caída de 12 m", "run": 0.0, "from": 12.0},
	{"label": "Caída de 12 m corriendo (rueda al caer)", "run": 5.0, "from": 12.0},
	{"label": "Rodar", "run": 0.0, "act": "roll"},
	{"label": "Rodar corriendo (se desliza)", "run": 5.0, "act": "roll_slide"},
	{"label": "Esquivar a la izquierda", "run": 0.0, "act": "dodge", "side": -1.0},
	{"label": "Esquivar a la derecha", "run": 0.0, "act": "dodge", "side": 1.0},
	{"label": "Dash en el aire", "run": 0.0, "height": Player.JUMP_HEIGHT_STAND, "act": "dash"},
	{"label": "Ataque en el aire (arma elegida)", "run": 0.0, "height": Player.JUMP_HEIGHT_RUN, "act": "air_attack", "react": "hit"},
	{"label": "Salto con acero (5 m, hacia arriba)", "run": 0.0, "height": Player.STEEL_LEAP_UP_HEIGHT, "act": "flight"},
	{"label": "Salto largo con acero", "run": 5.0, "height": Player.STEEL_LEAP_HEIGHT, "act": "flight", "fwd": 8.0},
	{"label": "Colgarse de un borde y subir", "run": 0.0, "act": "ledge"},
	{"label": "Resbalar por una pendiente", "run": 0.0, "act": "slide"},
	{"label": "Nadar", "run": 0.0, "act": "swim"},
]
## Estados que los héroes no muestran sueltos: los MOVES y los combos los juegan en su contexto, o el juego no los usa
## con los héroes (get_up es de la nena skaa; coin_* e idle_armed sin sufijo, de los NPC; fly/fly_launch/slam, de otros).
const HERO_HIDE := ["jump", "jump_crouch", "jump_double", "air", "land", "freefall", "fall_roll", "climb", "hang", "fly",
		"fly_coin", "fly_launch", "fly_rise", "fly_glide", "slam", "get_up", "coin_shield", "coin_wave", "idle_armed", "roll",
		"roll_slide", "dash", "dodge_left", "dodge_right", "slide", "swim", "swim_idle", "attack_air", "attack_air_fist",
		"attack_air_sword", "attack_air_shield"]
const LEDGE_TOP := 2.4  ## m: borde del que se cuelga (Player.HANG_DROP más abajo)
const WATER_Y := 0.55  ## m: superficie del agua al nadar (el cuerpo flota con la cabeza afuera)
const MIN_REACH := 0.6  ## m: el muñeco nunca más cerca (si el golpe se midió en un mal cuadro, quedaba adentro)
const ROLL_TIME := 0.75  ## Player.roll_duration (export, no se lee desde la clase)
const AIR_DASH_SPEED := 8.0  ## Player.air_dash_speed
const RUN_UP := 0.8  ## s corriendo antes de saltar
const BODY := 0.2  ## m del centro del muñeco a su superficie: ahí se lo pone, donde llega el golpe
const COMBO_STATE := "^attack_(fist|sword|shield|daggers)(_\\d)?$"  # los héroes los muestran en el combo entero

var _chars: Array[Dictionary] = []
var _ci := 0
var _anims: Array[Dictionary] = []
var _ai := 0
var _weapon := 0  ## arma de los héroes (índice de WEAPON_NAMES)
var _run := 0  ## cambia al cambiar de animación: corta las vueltas y golpes pendientes
var _old_model := ""
var _old_time_scale := 1.0

var _actor: Node3D  ## lo que se muestra (holder del rig o del animal)
var _rig: ModelRig
var _ap: AnimationPlayer  ## animales: su propio reproductor
var _height := 1.8
var _dummy_holder: Node3D
var _dummy: ModelRig
var _dummy_z := 0.0
var _shove: Tween
var _gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")
var _vel := Vector3.ZERO  ## saltos: velocidad del cuerpo (en el aire o corriendo)
var _airborne := false
var _air_t := 0.0
var _double_at := -1.0  ## s en el aire en que hace el doble salto
var _ledge: Node3D  ## borde para colgarse
var _water: MeshInstance3D
var _w := 0  ## arma de la animación que suena
var _cam: Camera3D
var _yaw := 1.35
var _pitch := -0.12
var _zoom := 1.0
var _title: Label
var _info: Label


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS  # la pausa frena a los personajes, no las teclas
	_old_model = Art.player_model
	_old_time_scale = Engine.time_scale
	Art.player_model = "vin"  # las pruebas sobre Vin (CLAUDE.md); se restaura al salir
	WorldKit.add_environment(self, 0.3, Vector3(40, 20, 40))
	var m := WorldKit.materials()
	add_child(Props.static_box(Vector3(60, 2, 60), Vector3(0, -1, 0), m["ground"]))
	var key := DirectionalLight3D.new()  # luz de frente y de costado: con la de noche Vin (de negro) no se veía
	key.rotation = Vector3(deg_to_rad(-35), deg_to_rad(60), 0)
	key.light_energy = 1.3
	key.shadow_enabled = true
	add_child(key)
	_cam = Camera3D.new()
	_cam.fov = 50.0
	add_child(_cam)
	_dummy_holder = Node3D.new()
	_dummy_holder.process_mode = Node.PROCESS_MODE_PAUSABLE
	_dummy_holder.rotation.y = PI  # mira hacia el personaje
	add_child(_dummy_holder)
	_dummy = Art.meshy_rig("gente/SkaaHombre6")
	_dummy_holder.add_child(_dummy)
	# Borde: la pared queda 0,37 m adelante del cuerpo colgado, como Player._grab_ledge.
	_ledge = Props.static_box(Vector3(3, LEDGE_TOP, 2), Vector3(0, LEDGE_TOP / 2.0, -0.37 - 1.0), m["stone"])
	add_child(_ledge)
	_water = MeshInstance3D.new()
	_water.mesh = PlaneMesh.new()
	(_water.mesh as PlaneMesh).size = Vector2(12, 12)
	var wm := StandardMaterial3D.new()
	wm.albedo_color = Color(0.2, 0.35, 0.45, 0.55)
	wm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_water.material_override = wm
	_water.position.y = WATER_Y
	add_child(_water)
	_build_ui()
	_list_characters()
	_show_character()


func _exit_tree() -> void:
	Art.player_model = _old_model
	Engine.time_scale = _old_time_scale
	get_tree().paused = false


## shortcut: por ahora solo Vin (pedido de Gabi, 21/11); poner false para revisar a todos.
const ONLY_VIN := true


func _list_characters() -> void:
	for id in ["vin"] if ONLY_VIN else ["vin", "kelsier", "encapuchado", "terrisano"]:
		_chars.append({"name": Art.HEROES[id]["name"], "group": "Héroes", "hero": id})
	if ONLY_VIN:
		return
	for kit: String in Champion.KITS:
		_chars.append({"name": kit, "group": "Peleadores", "kit": kit})
	_chars.append({"name": "Koloss con espadón", "group": "Peleadores", "koloss": false})
	_chars.append({"name": "Koloss con hachas", "group": "Peleadores", "koloss": true})
	for model: String in Art.CIVILIANS:
		_chars.append({"name": model, "group": "Gente", "civil": model})
	for path: String in Art.SKAA_MODELS:
		_chars.append({"name": path.get_file().get_basename() + " (cuadrillas)", "group": "Gente", "skaa": path})
	_chars.append({"name": "Nena skaa (cuadrillas)", "group": "Gente", "girl": true})
	for kind: String in FarmAnimal.PACE:
		_chars.append({"name": kind, "group": "Animales", "animal": kind})


# ---------------------------------------------------------------- Personaje y su lista

func _show_character() -> void:
	_run += 1
	if _actor:
		_actor.queue_free()
	_rig = null
	_ap = null
	_actor = Node3D.new()
	_actor.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(_actor)
	var c: Dictionary = _chars[_ci]
	_anims.clear()
	if c.has("animal"):
		var model := (load(FarmAnimal.MODEL % c["animal"]) as PackedScene).instantiate() as Node3D
		_actor.add_child(model)  # el pack ya mira hacia -Z, como los rigs
		_ap = model.find_children("*", "AnimationPlayer", true, false)[0] as AnimationPlayer
		_height = 1.5
		for a in _ap.get_animation_list():
			if a != "RESET":
				_anims.append({"label": a, "kind": "animal", "anim": a, "react": ""})
	else:
		_rig = _make_rig(c)
		_actor.add_child(_rig)
		_height = _rig.target_height * _actor.scale.y
		if c.has("hero"):
			_rig.set_equipment(false, false, false, true)  # sin capa: tapa el cuerpo
			_list_hero(c["hero"])
		elif c.has("kit"):
			_list_kit(c["kit"])
		elif c.has("koloss"):
			var blows: Array = Koloss.AXE_BLOWS if c["koloss"] else Koloss.SWORD_BLOWS + [Koloss.SWORD_KICK, Koloss.SWORD_COMBO]
			for b: Dictionary in blows:
				_anims.append(_blow(b, "golpe", "hit", 2))
		_list_states(c.has("hero"))
	_ai = 0
	_start()


func _make_rig(c: Dictionary) -> ModelRig:
	if c.has("hero"):
		Art.player_model = c["hero"]
		var hero := Art.hero_rig()
		Art.player_model = "vin"
		return hero
	if c.has("kit"):
		return Art.champion_rig(c["kit"])
	if c.has("koloss"):
		return Art.koloss_fighter_rig(c["koloss"])
	if c.has("civil"):
		var rig := Art.meshy_rig(c["civil"])
		if c["civil"] in Art.RIGIFY_WORKERS:
			rig.anim_overrides.merge(Art.WORK_CLIPS, true)  # como en las cuadrillas (SkaaWorker)
		return rig
	if c.has("skaa"):
		return Art.skaa_rig(c["skaa"])
	_actor.scale = Vector3.ONE * SkaaGirl.SIZE
	return Art.skaa_girl_rig()


## Héroes: el combo de cada arma con los tiempos del jugador, y cada gesto de poder.
func _list_hero(id: String) -> void:
	var pace: float = Art.HEROES[id].get("pace", 1.0)
	for w in WEAPON_NAMES.size():
		var combo: Array = Player.SHIELD_COMBO if w == 3 else Player.WEAPONS[w]["combo"]
		var times: Array = []
		for step: Array in combo:
			times.append(step[0] / pace)
		_anims.append({"label": "Combo con " + WEAPON_NAMES[w], "kind": "combo", "times": times, "weapon": w, "react": "hit"})
	for mv: Dictionary in MOVES:
		_anims.append(mv.merged({"kind": "move", "react": ""}))
	for skill: String in HeroClips.SKILLS:
		if skill.begins_with("feru_"):
			continue  # van abajo, con el nombre del poder de feruquimia
		var react: String = SKILL_REACT.get(skill, "look" if skill.begins_with("zinc_") or skill.begins_with("brass_") else "")
		_anims.append({"label": "Poder: " + skill, "kind": "skill", "skill": skill, "clip": HeroClips.SKILLS[skill][0],
				"time": SKILL_TIME.get(skill, 1.0), "react": react, "far": true})
	# Feruquimia: el gesto o el cuerpo entero de cada poder, como lo pone Feruchemy (el Agarre y el Empujón, al muñeco).
	for fid: StringName in Feruchemy.GESTURE.keys() + Feruchemy.BODY.keys():
		var spec: Array = Feruchemy.BODY.get(fid, Feruchemy.GESTURE.get(fid))
		var what := "las mentes (guardar y sacar)" if fid == &"mind" else String(SkillTree.find(fid).get("name", fid))
		var react: String = {&"feru_pewter_grab": "pull", &"feru_pewter_shove": "push"}.get(fid, "")
		_anims.append({"label": "Feruquimia: " + what, "kind": "feru", "id": fid, "body": Feruchemy.BODY.has(fid), "anim": spec[0],
				"clip": HeroClips.STATES[spec[0]][0] if Feruchemy.BODY.has(fid) else HeroClips.SKILLS.get(spec[0], [spec[0]])[0],
				"time": spec[1], "react": react})
	_anims.append({"label": "Feruquimia: Caída de plomo", "kind": "move", "run": 0.0, "from": 6.0, "act": "lead", "react": ""})
	_anims.append({"label": "Feruquimia: Pluma (planea)", "kind": "move", "run": 3.0, "from": 6.0, "act": "feather", "react": ""})
	_anims.append({"label": "Feruquimia: Cerrar heridas", "kind": "feru", "id": &"mend", "body": true, "anim": "feru_mend",
			"clip": "Catching_Breath", "time": 1.2, "react": ""})
	_anims.append({"label": "Feruquimia: Segunda vida (cae y se levanta)", "kind": "feru", "id": &"rise", "body": true,
			"anim": "feru_rise", "clip": "push_up_to_idle", "time": 1.8, "react": ""})


## Peleadores de Champion.KITS: sus golpes, sus poderes y los del Lord.
func _list_kit(kit: String) -> void:
	var spec: Dictionary = Champion.KITS[kit]
	var armed := 0 if spec["weapons"].is_empty() else 2
	for b: Dictionary in spec["blows"]:
		_anims.append(_blow(b, "golpe", "hit", armed))
	if armed:
		for b: Dictionary in Champion.FIST_BLOWS:
			_anims.append(_blow(b, "golpe sin arma", "hit", 0))
	for p: Dictionary in spec["powers"] + (LordPowers.POWERS if spec.get("lord", false) else []):
		var e := _blow(p, "poder " + p["name"], POWER_REACT.get(p["kind"], "hit"), armed)
		if p.has("at"):
			e["hits"] = [p["at"][-1]]  # el salto pega al caer
		elif p.has("warn") and not p.has("hits"):
			e["hits"] = [p["warn"] / p["dur"]]  # LordPowers: warn es cuándo pega la mano
		e["far"] = p["kind"] in ["cone", "volley", "strip", "pull", "disarm", "magnet", "yank", "field", "leap", "dash"]
		_anims.append(e)


func _blow(b: Dictionary, what: String, react: String, weapon: int) -> Dictionary:
	return {"label": "%s (%s)" % [b["anim"], what], "kind": "blow", "anim": b["anim"], "clip": b["anim"], "dur": b["dur"],
			"hits": b.get("hits", []), "react": react, "weapon": weapon}


## Todos los estados con clip (ModelRig._resolved), sin repetir clip y tramo.
func _list_states(hero: bool) -> void:
	var shown := {}
	for e in _anims:
		shown[e.get("anim", "")] = true
	var combo := RegEx.create_from_string(COMBO_STATE)
	var states: Array = []
	for state: String in _rig._resolved:
		var clip: String = _rig._resolved[state]["name"]
		if clip == "" or shown.has(state) or (hero and (combo.search(state) or state in HERO_HIDE)):
			continue
		states.append(state)
	states.sort_custom(func(a: String, b: String) -> bool:
		var ka := _rank(a)
		var kb := _rank(b)
		return ka < kb or (ka == kb and a < b))
	var seen := {}
	for state: String in states:
		var clip: String = _rig._resolved[state]["name"]
		var key := "%s %s %s" % [clip, _rig.state_cuts.get(state, []), _rig.clip_holds.get(state, -1.0)]
		if seen.has(key):
			var first: Dictionary = seen[key]
			first["also"].append(state)
			continue
		var e := {"label": state, "kind": "state", "state": state, "clip": clip, "also": [],
				"react": "hit" if state.begins_with("attack") else "", "weapon": _weapon_in(state)}
		seen[key] = e
		_anims.append(e)


static func _rank(state: String) -> int:
	for i in ORDER.size():
		if state.begins_with(ORDER[i]):
			return i
	return ORDER.size()


## El arma que pide el nombre del estado (walk_sword, block_shield...); -1: la elegida con 1-4.
static func _weapon_in(state: String) -> int:
	if "shield" in state:
		return 3
	if "sword" in state:
		return 2
	if "dagger" in state or "knife" in state:
		return 1
	if state.ends_with("_fist"):
		return 0
	return -1


# ---------------------------------------------------------------- Reproducir

func _start() -> void:
	_run += 1
	_reset_body()
	_loop(_run)
	_update_ui()


func _loop(id: int) -> void:
	var e: Dictionary = _anims[_ai]
	if _ap:
		_ap.get_animation(e["anim"]).loop_mode = Animation.LOOP_LINEAR
		_ap.play(e["anim"], 0.3)
		_place_dummy(e)
		return
	var w: int = e.get("weapon", -1)
	if w < 0:
		w = _weapon if _chars[_ci].has("hero") else (2 if not _rig.held_weapons.is_empty() else 0)
	_w = w
	_dummy_z = 0.0
	_rig.shield_owned = w == 3
	_rig.set_weapon(WEAPONS[w])
	_place_dummy(e, w)
	while id == _run:
		_reset_body()
		_place_dummy(e, w)
		_rig.cancel_action()
		var total: float = await _play(e, id)
		if total < 0.0 or id != _run:
			return  # en bucle: sigue solo
		await get_tree().create_timer(total + PAUSE, false).timeout


## Arranca la animación y agenda los golpes al muñeco. Devuelve cuánto falta para que termine (-1: se repite sola).
func _play(e: Dictionary, id: int) -> float:
	match e["kind"]:
		"combo":
			var times: Array = e["times"]
			for i in times.size():
				var dur := _rig.play_attack(1 if e["weapon"] != 1 else i % 2, times[i], i)
				var impact := _rig.impact_delay()
				_hit_at(impact, "heavy" if i == times.size() - 1 else "hit", id)
				if i == times.size() - 1:
					return dur
				# Como si apretaras apenas se puede encadenar (Player._attack_cd).
				await get_tree().create_timer(maxf(impact + 0.1, dur * 0.6), false).timeout
				if id != _run:
					return 0.0
		"move":
			return await _move(e, id)
		"feru":
			if e["id"] == &"rise":  # cae (down) y se levanta, como la Segunda vida
				_rig.down = true
				await get_tree().create_timer(2.0, false).timeout
				_rig.down = false
				if id != _run:
					return 0.0
			if not e["body"]:
				var gesture := _rig.play_skill(e["anim"], e["time"])
				return gesture
			_rig.play_spell(e["anim"], e["time"])
			if e["time"] > 1e6:
				return -1.0
			_hit_at(_rig._spell * Feruchemy._impact_frac(e["anim"]), e["react"], id)
			return _rig._spell
		"skill":
			var total := _rig.play_skill(e["skill"], e["time"])
			_hit_at(_rig.impact_delay(), e["react"], id)
			return total
		"blow":
			_rig.play_spell(e["anim"], e["dur"])
			var total := _rig._spell
			for h: float in e["hits"]:
				_hit_at(h * total, e["react"], id)
			return total
		"state":
			var state: String = e["state"]
			_rig.play_spell(state, NATURAL)
			if state in ModelRig.LOOPING or state in ModelRig.LOCOMOTION or _rig.clip_holds.has(state):
				_rig._spell = FOREVER
				return -1.0
			if e["react"] != "":
				_hit_at(_rig.impact_delay(), e["react"], id)
			return _rig._spell
	return -1.0


func _hit_at(delay: float, react: String, id: int) -> void:
	if react in ["", "look"]:
		return
	var e: Dictionary = _anims[_ai]
	get_tree().create_timer(delay, false).timeout.connect(func() -> void:
		if id != _run:
			return
		if not e.get("far", false):  # el golpe más corto de la vuelta: así le llegan todos
			e["reach_now"] = minf(e.get("reach_now", INF), _reach())
		_react(react))


## Salto o caída: corre un momento si corresponde, salta (o arranca arriba) y _process mueve el cuerpo hasta que cae.
func _move(e: Dictionary, id: int) -> float:
	var run: float = e["run"]
	var act: String = e.get("act", "")
	_vel = Vector3(0, 0, -run)
	if run > 0.0 and not e.has("from"):
		await _wait(RUN_UP)
		if id != _run:
			return 0.0
	match act:
		"roll", "roll_slide":  # Player._start_roll: roll_speed durante roll_duration
			_rig.play_roll(ROLL_TIME, act == "roll_slide")
			_vel = Vector3(0, 0, -7.5)
			await _wait(ROLL_TIME)
			_vel = Vector3.ZERO
			return 0.6
		"dodge":  # Player._start_dodge: paso al costado mirando adelante
			_rig.play_spell("dodge_right" if e["side"] > 0.0 else "dodge_left", Player.DODGE_TIME)
			_vel = Vector3(e["side"] * 4.0, 0, 0)
			await _wait(Player.DODGE_TIME)
			_vel = Vector3.ZERO
			return 0.4
		"ledge":  # Player._grab_ledge y _update_ledge: colgada, después sube y entra sobre el borde
			_ledge.visible = true
			_actor.position = Vector3(0, LEDGE_TOP - Player.HANG_DROP, 0)
			_rig.on_floor = false
			_rig.hanging = true
			await _wait(1.5)
			if id != _run:
				return 0.0
			_rig.hanging = false
			var dur := _rig.play_climb(Player.CLIMB_TIME)
			var from := _actor.position
			var t := 0.0
			while t < 1.0:
				await get_tree().process_frame
				if id != _run:
					return 0.0
				if not get_tree().paused:
					t += get_process_delta_time() / dur
				var k := clampf(t, 0.0, 1.0)
				var high := Vector3(0, LEDGE_TOP + 0.05, 0)
				var over := Vector3(0, LEDGE_TOP + 0.05, -0.37 - 0.6)
				_actor.position = from.lerp(high, smoothstep(0.0, 1.0, k / 0.6)).lerp(over, smoothstep(0.0, 1.0, (k - 0.5) / 0.5))
			_rig.on_floor = true
			return 0.8
		"slide":  # Player: pendiente de más de 45°, resbala con los pies adelante
			_rig.sliding = true
			_vel = Vector3(0, 0, -4.0)
			await _wait(1.5)
			_rig.sliding = false
			_vel = Vector3.ZERO
			return 0.6
		"swim":
			_water.visible = true
			_rig.swimming = true
			_vel = Vector3(0, 0, -2.0)
			await _wait(2.5)
			_vel = Vector3.ZERO
			await _wait(2.0)  # quieta en el agua
			return 0.0
	_air_t = 0.0
	_double_at = -1.0
	if e.has("from"):
		_actor.position.y = e["from"]
		_vel.y = -25.0 if act == "lead" else 0.0  # Caída de plomo: en picada (Feruchemy)
	else:
		_vel.y = sqrt(2.0 * _gravity * e["height"])
		_vel.z = -e.get("fwd", run)
		if act == "crouch":
			_rig.next_jump = "_crouch"
		_rig.flying = act == "flight"
		_rig.play_jump()
		if e.get("double", false):
			_double_at = _vel.y / _gravity  # en lo más alto
	_airborne = true
	if act in ["dash", "air_attack"]:  # en lo más alto, como si apretaras ahí
		await _wait(_vel.y / _gravity)
		if id != _run:
			return 0.0
		if act == "dash":  # Player: air_dash_speed durante DASH_TIME
			_rig.play_dash(0.45)
			_vel = Vector3(0, 0, -AIR_DASH_SPEED)
			await _wait(Player.DASH_TIME)
			_vel.z = 0.0
		else:
			_rig.play_air_attack(Player.AIR_ATTACK_TIME)
			_hit_at(_rig.impact_delay(), e["react"], id)
	while _airborne:
		await get_tree().process_frame
		if id != _run:
			return 0.0
	_rig.flying = false
	await _wait(0.4)  # sigue corriendo un poco después de caer
	_vel = Vector3.ZERO
	return 1.0


func _wait(s: float) -> void:
	await get_tree().create_timer(s, false).timeout


func _reset_body() -> void:
	_airborne = false
	_vel = Vector3.ZERO
	if _actor:
		_actor.position = Vector3.ZERO
	if _ledge:
		_ledge.visible = false
		_water.visible = false
	if _rig:
		_rig.hanging = false
		_rig.sliding = false
		_rig.swimming = false
		_rig.flying = false
		_rig.on_floor = true
		_rig.near_ground = false
		_rig.move_speed = 0.0
		_rig.vertical_speed = 0.0
		_rig.body_velocity = Vector3.ZERO


func _step_body(dt: float) -> void:
	if _rig == null or get_tree().paused or _rig.hanging or _ledge.visible:
		return  # colgada o subiendo: lo mueve _move
	if _airborne:
		_air_t += dt
		if _double_at >= 0.0 and _air_t >= _double_at:
			_double_at = -1.0
			_vel.y = sqrt(2.0 * _gravity * Player.JUMP_HEIGHT_STAND)
			_rig.play_jump(true)
		_vel.y -= _gravity * dt
		if _anims[_ai].get("act", "") == "feather":
			_vel.y = maxf(_vel.y, -3.0)  # Pluma (Feruchemy): cae despacio, con la pose de planear
			_rig.flying = true
	_actor.position += _vel * dt
	if _airborne and _actor.position.y <= 0.0:
		_actor.position.y = 0.0
		_airborne = false
		if _anims[_ai].get("act", "") == "lead":
			_rig.play_spell("feru_lead_land", 0.9)  # Caída de plomo: aterrizaje de héroe (Feruchemy)
		else:
			_rig.play_land(clampf(-_vel.y / 15.0, 0.3, 1.0))  # como Player al tocar el piso
		_vel.y = 0.0
	_rig.on_floor = not _airborne
	_rig.near_ground = _airborne and _actor.position.y < 1.5 and _vel.y < 0.0
	_rig.body_velocity = _vel
	_rig.vertical_speed = _vel.y
	_rig.move_speed = Vector2(_vel.x, _vel.z).length()


# ---------------------------------------------------------------- Muñeco

func _place_dummy(e: Dictionary, w := 0) -> void:
	var react: String = e.get("react", "")
	_dummy_holder.visible = react != ""
	var grow := _height / 1.8
	if e.get("far", false):
		_dummy_z = -4.0 * maxf(grow, 1.0)
	elif e.get("reach_now", INF) < INF:
		_dummy_z = -(maxf(e["reach_now"], MIN_REACH) + BODY)  # medido en la vuelta anterior: hasta donde llegó el golpe
		e["reach_now"] = INF
	elif _dummy_z == 0.0 or not _dummy_holder.visible:
		_dummy_z = -(0.62 * _height + REACH[w] * maxf(grow, 1.0) + BODY)  # primera vuelta, a ojo
	_reset_dummy()


## Hasta dónde llega ahora lo que pega, adelante del personaje (que mira hacia -Z desde el origen): la mano más el
## arma en la dirección del antebrazo (como ModelRig._track_strike), o el pie.
func _reach() -> float:
	var best := 0.0
	for side in ["_l", "_r"]:
		var hand: int = _rig._bones.get("hand" + side, -1)
		var elbow: int = _rig._bones.get("lower" + side, -1)
		if hand >= 0 and elbow >= 0:
			var p := BoneTools.bone_world_pos(_rig._skel, hand)
			p += (p - BoneTools.bone_world_pos(_rig._skel, elbow)).normalized() * REACH[_w]
			best = maxf(best, -p.z)
		var foot: int = _rig._bones.get("foot" + side, -1)
		if foot >= 0:
			best = maxf(best, -BoneTools.bone_world_pos(_rig._skel, foot).z)
	return best


func _reset_dummy() -> void:
	if _shove:
		_shove.kill()
	_dummy_holder.position = Vector3(0, 0, _dummy_z)
	_dummy.cancel_action()


func _react(kind: String) -> void:
	var from := Vector3(0, 1, 0)
	var shove := 0.0
	match kind:
		"hit":
			_dummy.play_hit(from, false)
			shove = 0.1  # los golpes del combo casi no empujan (Player.COMBO_KNOCK): queda a tiro del siguiente
		"heavy":
			_dummy.play_hit(from, true)
			shove = 0.9
		"push":
			_dummy.play_hit(from, false, true)
			shove = 3.0
		"pull":
			_dummy.play_hit(from, false)
			shove = -maxf(-_dummy_z - 1.2, 0.0)  # hacia el que tira
	if _shove:
		_shove.kill()
	_shove = _dummy_holder.create_tween()
	_shove.tween_property(_dummy_holder, "position:z", _dummy_holder.position.z - shove, 0.5 if shove < 0.0 else 0.35) \
			.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)


# ---------------------------------------------------------------- Cámara, teclas y carteles

func _process(delta: float) -> void:
	_step_body(delta)
	var focus := Vector3(0, _height * 0.55, 0)
	if _actor and not _dummy_holder.visible:
		focus += _actor.position  # saltos y caídas: la cámara la sigue
	var span := _height
	if _dummy_holder.visible:
		focus.z = _dummy_z * 0.5
		span = maxf(_height, -_dummy_z)
	var dist := clampf(span * 1.9 * _zoom, 1.5, 11.0)  # a más de 12 m ModelRig anima cada dos cuadros
	var dir := Vector3(sin(_yaw) * cos(_pitch), -sin(_pitch), cos(_yaw) * cos(_pitch))
	_cam.position = focus + dir * dist
	_cam.look_at(focus)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & (MOUSE_BUTTON_MASK_LEFT | MOUSE_BUTTON_MASK_RIGHT):
		_yaw -= event.relative.x * 0.008
		_pitch = clampf(_pitch + event.relative.y * 0.006, -1.2, 0.5)
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			_zoom = maxf(_zoom * 0.9, 0.3)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_zoom = minf(_zoom * 1.1, 3.0)
	if not (event is InputEventKey and event.pressed) or event.ctrl_pressed:
		return
	match event.keycode:
		KEY_UP, KEY_DOWN:
			_ci = posmod(_ci + (1 if event.keycode == KEY_DOWN else -1), _chars.size())
			_show_character()
		KEY_PAGEDOWN, KEY_PAGEUP:
			_next_group(1 if event.keycode == KEY_PAGEDOWN else -1)
		KEY_RIGHT, KEY_LEFT:
			_ai = posmod(_ai + (1 if event.keycode == KEY_RIGHT else -1), _anims.size())
			_start()
		KEY_1, KEY_2, KEY_3, KEY_4:
			_weapon = event.keycode - KEY_1
			_start()
		KEY_R:
			_start()
		KEY_SPACE:
			get_tree().paused = not get_tree().paused
			_update_ui()
		KEY_L:
			Engine.time_scale = 0.5 if Engine.time_scale == 1.0 else (0.25 if Engine.time_scale == 0.5 else 1.0)
			_update_ui()
		KEY_ESCAPE:
			get_tree().paused = false
			get_tree().change_scene_to_file("res://scenes/main.tscn")
	get_viewport().set_input_as_handled()


func _next_group(dir: int) -> void:
	var group: String = _chars[_ci]["group"]
	var i := _ci
	while _chars[i]["group"] == group:
		i = posmod(i + dir, _chars.size())
	if dir < 0:  # al principio de ese grupo
		var g: String = _chars[i]["group"]
		while _chars[posmod(i - 1, _chars.size())]["group"] == g:
			i -= 1
	_ci = posmod(i, _chars.size())
	_show_character()


func _build_ui() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	_title = _label(28, Control.PRESET_CENTER_TOP, 18)
	_info = _label(20, Control.PRESET_CENTER_TOP, 60)
	var help := _label(16, Control.PRESET_CENTER_BOTTOM, -40)
	help.text = "↑ ↓ personaje · Re Pág / Av Pág grupo · ← → animación · 1-4 arma · Espacio pausa · L lento · R repetir · mouse: girar y acercar · Esc: ciudad"
	help.modulate.a = 0.75
	for l in [_title, _info, help]:
		layer.add_child(l)


func _label(size: int, preset: Control.LayoutPreset, y: float) -> Label:
	var l := Label.new()
	l.set_anchors_preset(preset)
	l.grow_horizontal = Control.GROW_DIRECTION_BOTH
	l.offset_top = y
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_constant_override("outline_size", 6)
	l.add_theme_color_override("font_outline_color", Color.BLACK)
	return l


func _update_ui() -> void:
	var c: Dictionary = _chars[_ci]
	_title.text = "%s · %s  (%d/%d)" % [c["group"], c["name"], _ci + 1, _chars.size()]
	if _anims.is_empty():
		_info.text = "sin animaciones"
		return
	var e: Dictionary = _anims[_ai]
	var lines := ["← %d/%d →   %s" % [_ai + 1, _anims.size(), e["label"]]]
	var detail: Array = []
	if e.has("clip") and e["clip"] != e["label"]:
		detail.append("clip " + e["clip"])
	if e.get("state", "") != "" and _rig:
		var cut: Array = _rig.state_cuts.get(e["state"], [])
		if cut.size() >= 2:
			detail.append("tramo %d–%d %%" % [cut[0] * 100, cut[1] * 100] + (", golpe %d %%" % [cut[2] * 100] if cut.size() > 2 else ""))
		if _rig.clip_holds.has(e["state"]):
			detail.append("quieto en el %d %%" % [_rig.clip_holds[e["state"]] * 100])
	if not (e.get("also", []) as Array).is_empty():
		detail.append("también: " + ", ".join(e["also"]))
	if c.has("hero") and e.get("weapon", -1) < 0:
		detail.append("arma: " + WEAPON_NAMES[_weapon])
	match e.get("react", ""):
		"hit", "heavy":
			detail.append("golpea al muñeco")
		"push":
			detail.append("empuja al muñeco")
		"pull":
			detail.append("tira del muñeco")
		"look":
			detail.append("apunta al muñeco (sin golpe)")
	if Engine.time_scale < 1.0:
		detail.append("lento ×%s" % Engine.time_scale)
	if get_tree().paused:
		detail.append("PAUSA")
	if not detail.is_empty():
		lines.append(" · ".join(detail))
	_info.text = "\n".join(lines)
