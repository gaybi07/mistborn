class_name Feruchemy
extends Node
## Feruquimia del jugador (L14-L15; diseño en docs/arbol-de-feruquimia.md, catálogo en FeruTree). Cada metal tiene una
## mente que se llena guardando (con la contra del atributo) y se vacía sacando (con el atributo de más). Sus poderes
## van en las ranuras y gastan carga: los estados, 1 s por segundo; las acciones, un porcentaje de la capacidad.
## Player solo pregunta multiplicadores (speed_mult, damage_mult...) y despacha las teclas (press, release).
##   Mente en una ranura: un toque saca, doble toque saca fuerte, mantener guarda (otra vez mantener, deja de guardar).

enum Mode { NONE, STORE, TAP, TAP_STRONG }

## Capacidad de una mente (s de sacar normal) con un punto, y cuánto crece por cada punto más en poderes de ese metal.
const BASE_CAPACITY := 60.0
const PER_POINT := 0.15
const GOLD_RESERVE := 1.5  # Reserva de vida
const HOLD_MS := 350  # mantener la tecla de la Mente: guardar
const DOUBLE_MS := 320  # dos toques: sacar fuerte
const STRONG_DRAIN := 3.0  # sacando fuerte se vacía 3 veces más rápido

## Acciones: fracción de la capacidad que gastan y recarga (s, antes del cinc).
const COST := {
	&"feru_iron_lead": 0.15, &"feru_iron_anvil": 0.10, &"feru_iron_anchor": 0.20, &"feru_iron_juggernaut": 0.35,
	&"feru_steel_dash": 0.10, &"feru_steel_whirl": 0.40, &"feru_tin_echo": 0.30,
	&"feru_pewter_grab": 0.15, &"feru_pewter_shove": 0.12, &"feru_pewter_colossus": 0.40,
	&"feru_zinc_instant": 0.10, &"feru_zinc_plan": 0.15, &"feru_zinc_blaze": 0.40,
	&"feru_brass_wave": 0.25, &"feru_brass_furnace": 0.40, &"feru_copper_archive": 0.40,
	&"feru_bronze_wake": 0.15, &"feru_bronze_open_eye": 0.30, &"feru_atium_shake": 0.20, &"feru_atium_youth": 0.50,
	&"feru_gold_mend": 0.20,
}
const COOLDOWN := {
	&"feru_iron_lead": 4.0, &"feru_iron_anvil": 4.0, &"feru_iron_anchor": 12.0, &"feru_iron_juggernaut": 20.0,
	&"feru_steel_dash": 1.5, &"feru_steel_whirl": 15.0, &"feru_tin_echo": 15.0,
	&"feru_pewter_grab": 6.0, &"feru_pewter_shove": 5.0, &"feru_pewter_colossus": 30.0,
	&"feru_zinc_instant": 3.0, &"feru_zinc_plan": 10.0, &"feru_zinc_blaze": 60.0,
	&"feru_brass_wave": 10.0, &"feru_brass_furnace": 25.0, &"feru_copper_archive": 30.0,
	&"feru_bronze_wake": 8.0, &"feru_bronze_open_eye": 25.0, &"feru_atium_shake": 15.0, &"feru_atium_youth": 60.0,
	&"feru_gold_mend": 10.0,
}
## Las que duran (s) después de usarlas.
const DURATION := {
	&"feru_iron_anchor": 4.0, &"feru_iron_juggernaut": 5.0, &"feru_tin_echo": 8.0, &"feru_pewter_colossus": 8.0,
	&"feru_brass_furnace": 8.0, &"feru_bronze_open_eye": 10.0, &"feru_copper_archive": 10.0,
}
## Estados: se prenden y apagan con la tecla y gastan 1 s de carga por segundo.
const STATES: Array[StringName] = [&"feru_iron_feather", &"feru_steel_hands", &"feru_tin_trail", &"feru_tin_eavesdrop",
		&"feru_tin_dull", &"feru_brass_hand", &"feru_copper_path", &"feru_bronze_nap"]
## Gesto de la parte de arriba de cada poder: [clave de HeroClips.SKILLS, s]. Las mentes, al empezar a guardar o
## sacar. Respuesta inmediata no tiene: corta lo que estés haciendo.
const GESTURE := {
	&"mind": ["burn_focus", 0.6], &"feru_iron_anvil": ["pewter_flex", 0.7], &"feru_iron_juggernaut": ["feru_juggernaut", 0.8],
	&"feru_steel_hands": ["feru_hands", 0.5], &"feru_tin_trail": ["hunter_mark", 1.0], &"feru_tin_eavesdrop": ["feru_eavesdrop", 1.0],
	&"feru_tin_dull": ["feru_dull", 1.0], &"feru_tin_echo": ["zinc_panic", 0.9], &"feru_pewter_colossus": ["feru_colossus", 1.0],
	&"feru_zinc_plan": ["tin_focus", 1.0], &"feru_zinc_blaze": ["clear_mind", 1.2], &"feru_brass_hand": ["pewter_flex", 0.7],
	&"feru_brass_wave": ["zinc_storm", 1.0], &"feru_brass_furnace": ["feru_furnace", 1.0], &"feru_copper_path": ["hunter_mark", 1.0],
	&"feru_copper_archive": ["tin_focus", 1.2], &"feru_bronze_wake": ["feru_wake", 0.8], &"feru_bronze_open_eye": ["feru_open_eye", 0.9],
	&"feru_atium_shake": ["feru_shake", 0.9], &"feru_atium_youth": ["feru_youth", 1.0],
}
## De cuerpo entero (HeroClips.STATES): [estado, s]. El Agarre y el Empujón sincronizan su golpe con el clip.
const BODY := {
	&"feru_iron_anchor": ["feru_anchor", 0.75], &"feru_steel_dash": ["feru_steel_dash", 0.3], &"feru_pewter_grab": ["feru_grab", 1.8],
	&"feru_pewter_shove": ["feru_shove", 0.5], &"feru_bronze_nap": ["feru_nap", 1e9],
}
const SECOND_LIFE_COOLDOWN := 120.0
const SECOND_LIFE_DOWN := 3.0
const STEEL_DASH_SPEED := 55.0
const STEEL_DASH_TIME := 0.15
const FIRE := Color(1.0, 0.5, 0.15)
## Cuántas veces por segundo se refrescan los carteles (Oído lejano, Táctico, Recordar rostros...).
const MARK_EVERY := 1.4

var player: Player
var mode := {}  ## metal -> Mode
var _on := {}  ## estado o acción con duración -> hasta cuándo (ms); los estados, INF
var _ready_ms := {}
var _press_ms := {}
var _held := {}  ## Mente con la tecla apretada (para mantener = guardar)
var _last_tap_ms := {}
var _free_cast := false  ## Plan rápido
var _anvil_until := 0
var _lead := false
var _lead_from := 0.0
var _dash_until := 0
var _dash_dir := Vector3.ZERO
var _wall_t := 0.0
var _down_until := 0  ## Segunda vida: en el piso hasta
var _rise_until := 0  ## y levantándose hasta
var _napping := false
var _second_ready := 0
var _burning := {}  ## Npc -> [hasta (ms), daño por s, próximo tic (ms)]
var _ticking := false
var _trampled := {}
var _trail_npc: Npc
var _mark_t := 0.0
var _trail_t := 0.0
var _fire_t := 0.0
var _base := {}  ## valores del jugador que se tocan y se devuelven (vida máxima, aguante, fov, voltereta)
var _overlay: ColorRect
var _compass_hidden := false


func _ready() -> void:
	_base = {"max_health": player.max_health, "regen_rate": player.regen_rate, "max_stamina": player.max_stamina,
			"base_fov": player.base_fov, "roll_speed": player.roll_speed}
	var layer := CanvasLayer.new()
	layer.layer = 5
	add_child(layer)
	_overlay = ColorRect.new()
	_overlay.color = Color(0.02, 0.02, 0.04, 0.0)
	_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	layer.add_child(_overlay)


# ---------------------------------------------------------------- Carga

static func handles(skill: StringName) -> bool:
	return String(skill).begins_with("feru_")


static func points_in(metal: StringName) -> int:
	var total := 0
	for s: Dictionary in SkillTree.skills_of(metal, &"feruchemy"):
		total += Progression.skill_level(s["id"])
	return total


static func capacity(metal: StringName) -> float:
	var cap := BASE_CAPACITY * (1.0 + PER_POINT * maxi(points_in(metal) - 1, 0))
	if metal == &"gold" and Progression.skill_level(&"feru_gold_reserve") > 0:
		cap *= GOLD_RESERVE
	return cap


static func charge(metal: StringName) -> float:
	return float(Progression.feru_charge.get(metal, 0.0))


static func charge_frac(metal: StringName) -> float:
	return clampf(charge(metal) / capacity(metal), 0.0, 1.0)


static func _set_charge(metal: StringName, value: float) -> void:
	Progression.feru_charge[metal] = clampf(value, 0.0, capacity(metal))


## Todas las mentes llenas (sala de pruebas).
static func fill_all() -> void:
	for metal: StringName in FeruTree.METALS:
		_set_charge(metal, capacity(metal))


## Cuánto saca de un metal: −1 guardando, 1 sacando, 2 sacando fuerte, 0 nada.
func s(metal: StringName) -> float:
	match mode.get(metal, Mode.NONE):
		Mode.STORE:
			return -1.0
		Mode.TAP:
			return 1.0
		Mode.TAP_STRONG:
			return 2.0
	return 0.0


func tapping(metal: StringName) -> bool:
	return s(metal) > 0.0


func has(id: StringName) -> bool:
	return Progression.skill_level(id) > 0


func is_on(id: StringName) -> bool:
	return Time.get_ticks_msec() < float(_on.get(id, 0))


static func _metal(id: StringName) -> StringName:
	return SkillTree.find(id).get("metal", &"")


func _label(id: StringName) -> String:
	return String(SkillTree.find(id).get("name", id))


func _say(text: String) -> void:
	player.notice.emit(text)


# ---------------------------------------------------------------- Teclas

func press(skill: StringName) -> void:
	if player.dead or not has(skill):
		return
	var metal := _metal(skill)
	if skill == FeruTree.mind_of(metal):
		_press_ms[skill] = Time.get_ticks_msec()
		_held[skill] = true
		return
	if skill in STATES:
		_toggle_state(skill, metal)
		return
	if SkillTree.find(skill).get("kind") == SkillTree.Kind.ACTIVE:
		_use(skill, metal)


func release(skill: StringName) -> void:
	if not _held.get(skill, false):
		return
	_held[skill] = false
	var metal := _metal(skill)
	var now := Time.get_ticks_msec()
	if now - int(_press_ms.get(skill, now)) >= HOLD_MS:
		return  # fue mantener: ya cambió el guardado (_physics_process)
	var m: Mode = mode.get(metal, Mode.NONE)
	if m == Mode.TAP and now - int(_last_tap_ms.get(metal, 0)) <= DOUBLE_MS:
		_set_mode(metal, Mode.TAP_STRONG)
	elif m == Mode.TAP or m == Mode.TAP_STRONG:
		_set_mode(metal, Mode.NONE)
	elif charge(metal) <= 0.0:
		_say("%s está vacía: mantené la tecla para guardar" % _label(skill))
	else:
		_set_mode(metal, Mode.TAP)
	_last_tap_ms[metal] = now


func _set_mode(metal: StringName, m: Mode) -> void:
	if mode.get(metal, Mode.NONE) == m:
		return
	mode[metal] = m
	if m == Mode.STORE:
		for id: StringName in STATES:
			if _metal(id) == metal:
				_on.erase(id)
	var color: Color = SkillTree.metal_info(metal)["color"]
	if m != Mode.NONE:
		AirFx.wave(get_tree().current_scene, player.chest_position(), 2.2 if m == Mode.TAP_STRONG else 1.5, Color(color, 0.25), 0.5, 0.03, null, m == Mode.STORE)
		_animate(&"mind")
	var what: String = FeruTree.ATTRIBUTE.get(metal, "").to_lower()
	match m:
		Mode.STORE:
			_say("Guardando %s" % what)
		Mode.TAP:
			_say("Sacando %s" % what)
		Mode.TAP_STRONG:
			_say("Sacando %s (fuerte)" % what)


func _toggle_state(id: StringName, metal: StringName) -> void:
	if is_on(id):
		_on.erase(id)
		return
	if charge(metal) <= 0.5:
		_say("%s: la mente de %s está vacía" % [_label(id), String(SkillTree.metal_info(metal)["label"]).to_lower()])
		return
	match id:
		&"feru_iron_feather":
			if player.is_on_floor():
				_say("Pluma: solo en el aire")
				return
		&"feru_tin_trail":
			_trail_npc = player._aim_npc(40.0)
			if _trail_npc == null:
				_trail_npc = _front_npc(15.0)  # sin nadie en la mira: el más cercano adelante
			if _trail_npc == null:
				_say("Rastro: apuntá a alguien")
				return
		&"feru_bronze_nap":
			if not player.is_on_floor():
				return
			_say("Siesta: quedate quieta")
	if mode.get(metal, Mode.NONE) == Mode.STORE:
		_set_mode(metal, Mode.NONE)  # no se guarda y se saca a la vez
	_on[id] = INF
	_animate(id)


## Usa una acción: comprueba recarga y carga, la cobra y la hace.
func _use(id: StringName, metal: StringName) -> void:
	var now := Time.get_ticks_msec()
	if now < int(_ready_ms.get(id, 0)):
		_say("%s recargando (%d s)" % [_label(id), ceili((int(_ready_ms[id]) - now) / 1000.0)])
		return
	var cost := float(COST.get(id, 0.1)) * capacity(metal)
	if charge(metal) < cost:
		_say("%s: falta carga en la mente (%d %%)" % [_label(id), roundi(COST.get(id, 0.1) * 100.0)])
		return
	if not _act(id):
		return
	if not id in [&"feru_pewter_grab", &"feru_pewter_shove"]:  # esos dos animan solos, para sincronizar el golpe
		_animate(id)
	if mode.get(metal, Mode.NONE) == Mode.STORE:
		_set_mode(metal, Mode.NONE)
	_set_charge(metal, charge(metal) - cost)
	_ready_ms[id] = now + int(float(COOLDOWN.get(id, 1.0)) * cooldown_mult() * 1000.0)
	if DURATION.has(id):
		_on[id] = now + int(DURATION[id] * 1000.0)
	if _free_cast and id != &"feru_zinc_plan":
		_free_cast = false
		_ready_ms[id] = now


## Lo que hace cada acción; devuelve si se pudo usar.
func _act(id: StringName) -> bool:
	var scene := get_tree().current_scene
	match id:
		&"feru_iron_lead":
			if player.is_on_floor():
				_say("Caída de plomo: solo en el aire")
				return false
			_lead = true
			_lead_from = player.global_position.y
		&"feru_iron_anvil":
			_anvil_until = Time.get_ticks_msec() + 5000
			AirFx.shell(player, AirFx.IRON, 0.8, func() -> bool: return Time.get_ticks_msec() < _anvil_until, 1.0, 3)
		&"feru_iron_anchor", &"feru_iron_juggernaut":
			_trampled.clear()
			AirFx.wave(scene, player.global_position + Vector3.UP * 0.2, 3.0, AirFx.IRON, 0.5, 0.05)
		&"feru_steel_dash":
			var input := player._move_vector()
			var dir := player.yaw_pivot.global_basis * Vector3(input.x, 0, input.y)
			if input == Vector2.ZERO:
				dir = -player.visual.global_basis.z
			dir.y = 0.0
			_dash_dir = dir.normalized()
			_dash_until = Time.get_ticks_msec() + int(STEEL_DASH_TIME * 1000.0)
			player._evade_t = maxf(player._evade_t, STEEL_DASH_TIME + 0.1)
			AirFx.trail(player, Color(SkillTree.metal_info(&"steel")["color"], 0.3), 1.0, func() -> bool: return Time.get_ticks_msec() < _dash_until)
		&"feru_steel_whirl":
			var foes := _foes(player.global_position, 10.0)
			if foes.is_empty():
				_say("Torbellino: no hay nadie cerca")
				return false
			_whirl(foes.slice(0, 6))
		&"feru_tin_echo", &"feru_copper_archive":
			_mark_t = 0.0  # marca enseguida
		&"feru_pewter_grab":
			var npc := _front_npc(4.0)
			if npc == null:
				_say("Agarre: no hay nadie adelante")
				return false
			_grab(npc)
		&"feru_pewter_shove":
			var npc := _front_npc(3.0)
			if npc == null:
				_say("Empujón de gigante: no hay nadie adelante")
				return false
			_shove(npc)
		&"feru_pewter_colossus":
			AirFx.wave(scene, player.chest_position(), 4.0, AirFx.PEWTER, 0.6, 0.06)
			player.add_trauma(0.4)
		&"feru_zinc_instant":
			player._cancel_action()
			player._attack_cd = 0.0
			player._commit_t = 0.0
			player.rig.cancel_action()
		&"feru_zinc_plan":
			_free_cast = true
			_say("El próximo poder sale sin recarga")
		&"feru_zinc_blaze":
			_reset_cooldowns()
			AirFx.wave(scene, player.chest_position(), 3.0, Color(SkillTree.metal_info(&"zinc")["color"], 0.3), 0.5, 0.04)
		&"feru_brass_wave":
			_heat_wave()
		&"feru_brass_furnace":
			_fire_t = 0.0
		&"feru_bronze_wake":
			_clear_dazed()
		&"feru_bronze_open_eye":
			_clear_dazed()
		&"feru_atium_shake":
			_clear_dazed()
			player._soothed_ms = 0
			player._rioted_ms = 0
			player._exhausted = false
			player._pewter_drag = 0.0
			player.stamina = maxf(player.stamina, 30.0)
		&"feru_atium_youth":
			player.health = minf(player.health + player.max_health * 0.5, player.max_health)
			player.stamina = player.max_stamina
			Fx.burst(scene, player.chest_position(), Color(SkillTree.metal_info(&"atium")["color"], 0.6), 30, 3.0, 0.8)
		&"feru_gold_mend":
			if player.is_on_floor() and player._move_vector() == Vector2.ZERO:
				_body("feru_mend", 1.2)  # quieta: agachada recuperando el aire (si te movés, solo se cura)
			player.health = minf(player.health + player.max_health * 0.25, player.max_health)
			Fx.burst(scene, player.chest_position(), Color(1.0, 0.8, 0.3, 0.7), 24, 2.5, 0.7)
	return true


## El próximo poder de alomancia (Player._skill_press) después de Plan rápido: se le borra la recarga.
func after_press(_skill: StringName) -> void:
	if _free_cast:
		_free_cast = false
		_reset_cooldowns.call_deferred()


const PLAYER_COOLDOWNS := [&"_anchor_ready_ms", &"_focus_ready_ms", &"_mark_ready_ms", &"_clear_ready_ms", &"_extreme_ready_ms",
		&"_charge_ready_ms", &"_slam_ready_ms", &"_fury_ready_ms", &"_drag_ready_ms", &"_hook_ready_ms", &"_disarm_ready_ms",
		&"_yank_ready_ms", &"_spear_ready_ms", &"_field_ready_ms", &"_leap_ready_ms"]


func _reset_cooldowns() -> void:
	for v: StringName in PLAYER_COOLDOWNS:
		player.set(v, 0)
	for mp: MetalPowers in player.metal_powers:
		mp._ready_ms.clear()
	_ready_ms.clear()


func _clear_dazed() -> void:
	if player.senses:
		player.senses.blinded = 0.0
	player.rig.stagger = 0.0


## El gesto o la animación de cuerpo entero de un poder (GESTURE, BODY).
func _animate(id: StringName) -> void:
	if BODY.has(id):
		_body(BODY[id][0], BODY[id][1])
		if id == &"feru_bronze_nap":
			_napping = true
	elif GESTURE.has(id):
		player.rig.play_skill(GESTURE[id][0], GESTURE[id][1])


## Cuerpo entero: devuelve cuánto dura de verdad (play_spell acelera hasta un tope).
func _body(state: String, dur: float) -> float:
	if not player.rig is ModelRig:
		return dur
	var rig := player.rig as ModelRig
	rig.play_spell(state, dur)
	return rig._spell


## En qué fracción de un tramo de HeroClips.CUTS cae su golpe (tercer valor).
static func _impact_frac(state: String) -> float:
	var cut: Array = HeroClips.CUTS.get(state, [0.0, 1.0, 1.0])
	return clampf((float(cut[2]) - float(cut[0])) / maxf(float(cut[1]) - float(cut[0]), 0.01), 0.0, 1.0) if cut.size() > 2 else 0.5


# ---------------------------------------------------------------- Lo que pregunta Player

func cooldown(skill: StringName) -> float:
	if not COOLDOWN.has(skill):
		return 0.0
	return clampf(float(int(_ready_ms.get(skill, 0)) - Time.get_ticks_msec()) / (float(COOLDOWN[skill]) * 1000.0), 0.0, 1.0)


func active(skill: StringName) -> bool:
	var metal := _metal(skill)
	if skill == FeruTree.mind_of(metal):
		return mode.get(metal, Mode.NONE) != Mode.NONE
	return is_on(skill)


## Si la ranura se puede usar ahora (con carga para su costo).
func can_use(skill: StringName) -> bool:
	var metal := _metal(skill)
	if skill == FeruTree.mind_of(metal):
		return true
	if skill in STATES:
		return charge(metal) > 0.5
	return charge(metal) >= float(COST.get(skill, 0.0)) * capacity(metal)


func speed_mult() -> float:
	if Time.get_ticks_msec() < maxi(_down_until, _rise_until) or is_on(&"feru_bronze_nap"):
		return 0.0
	var m := 1.0
	var iron := s(&"iron")
	if iron > 0.0:
		m *= 1.0 - 0.15 * iron
	var steel := s(&"steel")
	m *= 0.7 if steel < 0.0 else 1.0 + 0.3 * steel
	if s(&"brass") < 0.0:
		m *= 0.9
	if s(&"bronze") < 0.0:
		m *= 0.95
	if s(&"atium") < 0.0:
		m *= 0.9
	if is_on(&"feru_pewter_colossus"):
		m *= 0.8
	if is_on(&"feru_iron_juggernaut"):
		m *= 1.3
	return m


func jump_mult() -> float:
	return 1.14 if s(&"iron") < 0.0 else 1.0  # 30 % más alto (la altura va con el cuadrado)


func gravity_mult() -> float:
	if _lead:
		return 3.0
	if is_on(&"feru_iron_feather"):
		return 0.2
	var iron := s(&"iron")
	return 0.7 if iron < 0.0 else 1.0 + 0.1 * iron


## Empujones y golpes que te mueven.
func knock_taken_mult() -> float:
	if is_on(&"feru_iron_anchor") or is_on(&"feru_iron_juggernaut"):
		return 0.0
	var m := 1.0
	var iron := s(&"iron")
	if iron < 0.0:
		m *= 1.5
	elif iron > 0.0:
		m *= 0.3 if iron < 2.0 else 0.0
	if is_on(&"feru_pewter_colossus"):
		m *= 0.3
	return m


## Daño de tus golpes cuerpo a cuerpo.
func damage_mult() -> float:
	var m := 1.0
	var pewter := s(&"pewter")
	m *= 0.7 if pewter < 0.0 else 1.0 + 0.3 * pewter
	if is_on(&"feru_pewter_colossus"):
		m *= 2.0
	if Time.get_ticks_msec() < _anvil_until:
		m *= 1.5
	return m


## Cuánto empujan tus golpes.
func knock_mult() -> float:
	var m := 1.0
	var iron := s(&"iron")
	if iron > 0.0:
		m *= 1.0 + 0.5 * iron
	var pewter := s(&"pewter")
	if pewter > 0.0:
		m *= (2.0 if has(&"feru_pewter_bull") else 1.0) * (1.0 + 0.2 * pewter)
	if is_on(&"feru_pewter_colossus"):
		m *= 2.0
	if Time.get_ticks_msec() < _anvil_until:
		m *= 3.0
	return m


## Daño que recibís (después de bloqueos): por la espalda (Alerta, Ojo abierto) y de lejos o de área (Piel de horno).
func damage_taken_mult(attacker: Node3D, ranged: bool) -> float:
	var m := 1.0
	if attacker and ((tapping(&"bronze") and has(&"feru_bronze_alert")) or is_on(&"feru_bronze_open_eye")):
		var to := attacker.global_position - player.global_position
		if (-player.visual.global_basis.z).dot(Vector3(to.x, 0, to.z).normalized()) < -0.2:
			m *= 0.5
	if ranged and tapping(&"brass") and has(&"feru_brass_kiln"):
		m *= 0.5
	return m


## Cuánto te sacude un golpe.
func stagger_mult() -> float:
	if is_on(&"feru_tin_dull") or is_on(&"feru_pewter_colossus") or is_on(&"feru_bronze_open_eye"):
		return 0.0
	var m := 1.0
	if s(&"tin") < 0.0:
		m *= 0.25 if has(&"feru_tin_numb") else 0.5
	if tapping(&"bronze"):
		m *= 0.6
	if tapping(&"atium"):
		m *= 0.7
	return m


func parry_mult() -> float:
	return 2.0 if tapping(&"zinc") and has(&"feru_zinc_reflex") else 1.0


func xp_mult() -> float:
	if not tapping(&"copper"):
		return 1.0
	return 1.4 if has(&"feru_copper_scholar") else 1.2


## Recargas de tus poderes (cinc): guardando, más lentas; sacando, más rápidas.
func cooldown_mult() -> float:
	var zinc := s(&"zinc")
	return 1.3 if zinc < 0.0 else 1.0 - 0.3 * zinc


func fall_damage_mult() -> float:
	return 0.0 if _lead or is_on(&"feru_iron_feather") else 1.0


## Masa con la que te mueve la alomancia (empujes y tirones): liviana guardando hierro, pesada sacando, fija con el Ancla.
func mass_mult() -> float:
	if is_on(&"feru_iron_anchor"):
		return 100.0
	var iron := s(&"iron")
	return 0.5 if iron < 0.0 else 1.0 + 1.5 * iron


## Golpe cuerpo a cuerpo que acaba de entrar (Player._resolve_hit).
func on_melee_hit(npc: Npc) -> void:
	if _ticking or npc == null:
		return
	var now := Time.get_ticks_msec()
	if now < _anvil_until:
		_anvil_until = 0
		npc.stun(1.5, player.global_position)
		AirFx.impact(get_tree().current_scene, npc.global_position + Vector3.UP, AirFx.IRON, 1.6)
	elif tapping(&"pewter") and has(&"feru_pewter_guardbreak"):
		npc.stun(0.4, player.global_position)
	var brass := s(&"brass")
	if is_on(&"feru_brass_hand"):
		ignite(npc, 4.0, 6.0)
	elif brass > 0.0:
		ignite(npc, 3.0, 3.0 * brass)
	elif brass < 0.0:
		npc.dishearten_for(1.5)  # enfría: más lento y pega menos


## Segunda vida (oro): un golpe mortal te deja en el piso unos segundos y te levantás. Devuelve si te salvó.
func second_life() -> bool:
	var now := Time.get_ticks_msec()
	if not has(&"feru_gold_second") or now < _second_ready or charge_frac(&"gold") < 0.5:
		return false
	_set_charge(&"gold", charge(&"gold") - 0.5 * capacity(&"gold"))
	_second_ready = now + int(SECOND_LIFE_COOLDOWN * 1000.0)
	_down_until = now + int(SECOND_LIFE_DOWN * 1000.0)
	player.health = 1.0
	player.dead = true  # en el piso: no te movés ni te pegan
	for m: StringName in mode:
		mode[m] = Mode.NONE
	_say("¡Segunda vida!")
	return true


## Efectos para la barra de arriba del HUD (como Player.active_effects).
func effects() -> Array:
	var out: Array = []
	for metal: StringName in mode:
		var v := s(metal)
		if v != 0.0:
			var what: String = FeruTree.ATTRIBUTE.get(metal, "").to_lower()
			out.append({"id": StringName("feru_" + metal), "name": ("Guardando " if v < 0.0 else "Sacando ") + what,
					"buff": v > 0.0, "left": charge(metal), "total": capacity(metal), "metal": metal})
	var now := Time.get_ticks_msec()
	for id: StringName in _on:
		if is_on(id) and DURATION.has(id):
			out.append({"id": id, "name": _label(id), "buff": true, "left": (float(_on[id]) - now) / 1000.0, "total": DURATION[id], "metal": _metal(id)})
	return out


# ---------------------------------------------------------------- Cada cuadro

func _physics_process(delta: float) -> void:
	if player == null:
		return
	var rd := player.real_delta(delta)
	var now := Time.get_ticks_msec()
	if _down_until > 0 and now >= _down_until:
		_down_until = 0
		player.dead = false
		player.health = player.max_health * 0.5
		_rise_until = now + int(_body("feru_rise", 1.8) * 1000.0)  # se levanta del piso
		AirFx.wave(get_tree().current_scene, player.chest_position(), 4.0, Color(1.0, 0.8, 0.3, 0.3), 0.6, 0.05)
	if player.dead:
		for m: StringName in mode:
			mode[m] = Mode.NONE
		_on.clear()
		_lead = false
		_restore()
		return
	_update_holds(now)
	_update_charge(rd)
	_update_body(rd, now)
	_update_marks(rd)
	_update_fire(now)


func _update_holds(now: int) -> void:
	for skill: StringName in _held:
		if _held[skill] and now - int(_press_ms.get(skill, now)) >= HOLD_MS:
			_held[skill] = false
			var metal := _metal(skill)
			_set_mode(metal, Mode.NONE if mode.get(metal, Mode.NONE) == Mode.STORE else Mode.STORE)


func _update_charge(rd: float) -> void:
	for metal: StringName in mode:
		match mode[metal]:
			Mode.STORE:
				_set_charge(metal, charge(metal) + rd)
			Mode.TAP, Mode.TAP_STRONG:
				_set_charge(metal, charge(metal) - rd * (STRONG_DRAIN if mode[metal] == Mode.TAP_STRONG else 1.0))
				if charge(metal) <= 0.0:
					_set_mode(metal, Mode.NONE)
					_say("La mente de %s se vació" % String(SkillTree.metal_info(metal)["label"]).to_lower())
	for id: StringName in STATES:
		if is_on(id):
			var metal := _metal(id)
			_set_charge(metal, charge(metal) - rd)
			if charge(metal) <= 0.0:
				_on.erase(id)


func _update_body(rd: float, now: int) -> void:
	var p := player
	var grounded := p.is_on_floor()
	# Hierro: masa ante la alomancia; Pluma y Caída de plomo.
	p.allomantic_mass = p.body_mass * mass_mult()
	if is_on(&"feru_iron_feather"):
		if grounded:
			_on.erase(&"feru_iron_feather")
		else:
			p.velocity.y = maxf(p.velocity.y, -3.0)
			p.rig.flying = true  # la pose de planear del vuelo con acero (Fall2), brazos abiertos
	if _lead:
		p.velocity.y = minf(p.velocity.y, -25.0)
		if grounded:
			_lead = false
			_body("feru_lead_land", 0.9)  # aterrizaje de héroe
			_lead_slam(maxf(_lead_from - p.global_position.y, 0.0))
	if is_on(&"feru_iron_juggernaut"):
		for npc in _foes(p.global_position, 1.7):
			if not _trampled.has(npc):
				_trampled[npc] = true
				var dir := (npc.global_position - p.global_position).normalized()
				npc.take_hit(dir * 12.0, 15.0, p)
				npc.stun(1.0, p.global_position)
	# Acero: Paso veloz, Manos rápidas, Correr por paredes y Esquiva veloz.
	if now < _dash_until:
		p.velocity.x = _dash_dir.x * STEEL_DASH_SPEED
		p.velocity.z = _dash_dir.z * STEEL_DASH_SPEED
		p._shoved = 0.05
	if is_on(&"feru_steel_hands"):
		p._attack_cd = maxf(p._attack_cd - rd, 0.0)
	_wall_t = (_wall_t + rd) if p.is_on_wall() and not grounded else 0.0
	if tapping(&"steel") and has(&"feru_steel_wallrun") and p.is_on_wall() and _wall_t < 1.2 \
			and Vector2(p.velocity.x, p.velocity.z).length() > 3.0 and p._move_vector().y < -0.5:
		p.velocity.y = maxf(p.velocity.y, 6.0)
	p.roll_speed = _base["roll_speed"] * (1.8 if tapping(&"steel") and has(&"feru_steel_evade") else 1.0)
	# Peltre: Coloso.
	var big := 1.15 if is_on(&"feru_pewter_colossus") else 1.0
	if absf(p.visual.scale.x - big) > 0.001:
		var was_big := p.visual.scale.x > 1.05
		p.visual.scale = p.visual.scale.lerp(Vector3.ONE * big, minf(6.0 * rd, 1.0))
		if was_big and big == 1.0 and p.visual.scale.x < 1.06:
			p.stamina = 0.0
			p._exhausted = true
	# Oro: vida máxima, regeneración.
	var gold := s(&"gold")
	p.max_health = _base["max_health"] * (0.7 if gold < 0.0 else 1.0)
	p.regen_rate = _base["regen_rate"] * (0.5 if gold < 0.0 else 1.0)
	p.health = minf(p.health, p.max_health)
	if gold > 0.0 and (has(&"feru_gold_blood") or p._since_damage > 2.0):
		p.health = minf(p.health + p.max_health * (0.02 if gold < 2.0 else 0.06) * rd, p.max_health)
	# Atium: aguante.
	var atium := s(&"atium")
	p.max_stamina = _base["max_stamina"] * (0.7 if atium < 0.0 else 1.0)
	if atium > 0.0:
		p.stamina = minf(p.stamina + 7.0 * atium * (2.0 if has(&"feru_atium_young") else 1.0) * rd, p.max_stamina)
	p.stamina = minf(p.stamina, p.max_stamina)
	# Estaño: la vista; Sentidos dormidos y Ojo abierto no dejan que te encandilen.
	var tin := s(&"tin")
	p.base_fov = _base["base_fov"] - (8.0 * tin if tin > 0.0 else 0.0)
	if p.senses and (tin < 0.0 or is_on(&"feru_tin_dull") or is_on(&"feru_bronze_open_eye")):
		p.senses.blinded = maxf(p.senses.blinded - rd * (10.0 if tin >= 0.0 else 1.0), 0.0)
	# Bronce: siesta (al cortarse, se levanta: vuelve a la guardia).
	if _napping and not is_on(&"feru_bronze_nap"):
		_napping = false
		if p.rig is ModelRig:
			(p.rig as ModelRig)._spell = 0.0
	if is_on(&"feru_bronze_nap"):
		if p._move_vector().length() > 0.1 or not grounded:
			_on.erase(&"feru_bronze_nap")
		else:
			p.health = minf(p.health + p.max_health * 0.05 * rd, p.max_health)
			p.stamina = minf(p.stamina + 25.0 * rd, p.max_stamina)
			if has(&"feru_bronze_light_sleep") and not _foes(p.global_position, 12.0).is_empty():
				_on.erase(&"feru_bronze_nap")
				_say("¡Alguien se acerca!")
	# Pantalla: estaño guardado (apagada), bronce guardado (sueño), siesta, Sentidos dormidos.
	var dark := 0.0
	if tin < 0.0:
		dark = 0.3
	if s(&"bronze") < 0.0:
		dark = maxf(dark, 0.25)
	if is_on(&"feru_tin_dull"):
		dark = 0.75
	if is_on(&"feru_bronze_nap"):
		dark = 0.6
	_overlay.color.a = move_toward(_overlay.color.a, dark, 2.0 * rd)
	# Cobre guardado: olvidás el camino (la brújula se apaga).
	var forget := s(&"copper") < 0.0
	if forget != _compass_hidden:
		_compass_hidden = forget
		for c in get_tree().root.find_children("*", "CompassBar", true, false):
			(c as CanvasItem).visible = not forget


## Devuelve lo que se tocó del jugador (al morir o al salir).
func _restore() -> void:
	player.max_health = _base["max_health"]
	player.regen_rate = _base["regen_rate"]
	player.max_stamina = _base["max_stamina"]
	player.base_fov = _base["base_fov"]
	player.roll_speed = _base["roll_speed"]
	player.allomantic_mass = player.body_mass
	player.visual.scale = Vector3.ONE
	_overlay.color.a = 0.0


# ---------------------------------------------------------------- Acciones con tiempo

func _lead_slam(height: float) -> void:
	var p := player
	var radius := clampf(3.0 + height * 0.25, 3.0, 9.0)
	var damage := minf(12.0 + height * 1.5, 45.0)
	var scene := get_tree().current_scene
	AirFx.wave(scene, p.global_position + Vector3.UP * 0.2, radius, AirFx.IRON, 0.6, 0.08)
	Fx.dust(scene, p.global_position, 2.0)
	p.add_trauma(clampf(0.3 + height * 0.03, 0.3, 0.9))
	Sfx.play("land_heavy", p.global_position)
	for npc in _foes(p.global_position, radius):
		var dir := npc.global_position - p.global_position
		dir.y = 0.0
		npc.take_hit(dir.normalized() * 10.0, damage, p)
		npc.stun(1.5, p.global_position)


func _whirl(foes: Array) -> void:
	var p := player
	var home := p.global_position
	for npc in foes:
		if not is_instance_valid(npc) or (npc as Npc).down or p.dead:
			continue
		var dir: Vector3 = npc.global_position - p.global_position
		dir.y = 0.0
		dir = dir.normalized()
		p.global_position = npc.global_position - dir * 1.1
		p.visual.rotation.y = atan2(-dir.x, -dir.z)
		npc.take_hit(dir * 8.0, 18.0, p)
		npc.stun(0.6, p.global_position)
		AirFx.impact(get_tree().current_scene, npc.global_position + Vector3.UP, Color(SkillTree.metal_info(&"steel")["color"], 0.3), 1.2)
		p.rig.play_attack(1, 0.14, 0)
		await get_tree().create_timer(0.14, false).timeout
	if is_instance_valid(p) and not p.dead:
		p.global_position = home
		p.velocity = Vector3.ZERO


func _grab(npc: Npc) -> void:
	var p := player
	var throw_at := _body("feru_grab", BODY[&"feru_pewter_grab"][1]) * _impact_frac("feru_grab")
	npc.stun(throw_at + 1.0, p.global_position)
	var t := 0.0
	while t < throw_at and is_instance_valid(npc) and not p.dead:
		var hold := p.global_position - p.visual.global_basis.z * 1.0 + Vector3.UP * 1.3
		npc.global_position = npc.global_position.lerp(hold, 0.35)
		npc.velocity = Vector3.ZERO
		await get_tree().physics_frame
		t += get_physics_process_delta_time()
	if not is_instance_valid(npc) or p.dead:
		return
	var dir := p.aim_direction()
	dir.y = maxf(dir.y, 0.15)
	npc.take_hit(dir.normalized() * 22.0 + Vector3.UP * 4.0, 15.0, p)
	npc.stun(1.5, p.global_position)
	p.add_trauma(0.3)


func _shove(npc: Npc) -> void:
	var p := player
	await get_tree().create_timer(_body("feru_shove", BODY[&"feru_pewter_shove"][1]) * _impact_frac("feru_shove"), false).timeout
	if not is_instance_valid(npc) or p.dead:
		return
	var dir := npc.global_position - p.global_position
	dir.y = 0.0
	dir = dir.normalized()
	npc.take_hit(dir * 26.0, 20.0, p)
	npc.stun(1.2, p.global_position)
	AirFx.impact(get_tree().current_scene, npc.global_position + Vector3.UP, AirFx.PEWTER, 1.8)
	p.add_trauma(0.35)
	await get_tree().create_timer(0.5, false).timeout
	if not is_instance_valid(npc):
		return
	for other in _foes(npc.global_position, 2.0):
		if other != npc:
			other.take_hit(dir * 8.0, 10.0, p)


func _heat_wave() -> void:
	var p := player
	var center := p.global_position
	var scene := get_tree().current_scene
	AirFx.wave(scene, center + Vector3.UP * 0.6, 12.0, Color(FIRE, 0.3), 1.0, 0.06)
	var hit := {}
	var t := 0.0
	while t < 1.0:
		var r := 12.0 * t
		for npc in _foes(center, r):
			if not hit.has(npc):
				hit[npc] = true
				var dir := npc.global_position - center
				dir.y = 0.0
				npc.take_hit(dir.normalized() * 8.0, 12.0, p)
				ignite(npc, 3.0, 4.0)
		await get_tree().create_timer(0.05, false).timeout
		t += 0.05


## Prende fuego a un NPC: `dps` de daño por segundo durante `time` s (un tic por segundo).
func ignite(npc: Npc, time: float, dps: float) -> void:
	var now := Time.get_ticks_msec()
	var old: Array = _burning.get(npc, [0, 0.0, now + 1000])
	_burning[npc] = [maxi(int(old[0]), now + int(time * 1000.0)), maxf(float(old[1]), dps), int(old[2])]


func _update_fire(now: int) -> void:
	var scene := get_tree().current_scene
	if is_on(&"feru_brass_furnace") and now >= _fire_t:
		_fire_t = now + 500
		AirFx.wave(scene, player.global_position + Vector3.UP * 0.5, 6.0, Color(FIRE, 0.2), 0.45, 0.03)
		for npc in _foes(player.global_position, 6.0):
			ignite(npc, 2.0, 8.0)
	for key in _burning.keys():
		var b: Array = _burning[key]
		if not is_instance_valid(key) or (key as Npc).down or now > int(b[0]):
			_burning.erase(key)
			continue
		var npc := key as Npc
		Fx.burst(scene, npc.global_position + Vector3.UP * randf_range(0.4, 1.6), Color(FIRE, 0.7), 2, 1.2, 0.4, 0.1, 2.0)
		if now >= int(b[2]):
			b[2] = now + 1000
			_ticking = true
			npc.take_hit(Vector3.ZERO, float(b[1]), player)
			_ticking = false


## Carteles y marcas: Rastro, Oído lejano, Táctico, Recordar rostros, Memoria de lugares, Ecolocación, Recordar camino,
## Memoria del guardador.
func _update_marks(rd: float) -> void:
	var scene := get_tree().current_scene
	var here := player.global_position
	_trail_t -= rd
	if is_on(&"feru_tin_trail") and _trail_t <= 0.0:
		_trail_t = 0.4
		if is_instance_valid(_trail_npc) and not _trail_npc.down:
			_drop_mark(_trail_npc.global_position + Vector3.UP * 0.05, Color(0.9, 0.85, 0.6), 20.0)
		else:
			_on.erase(&"feru_tin_trail")
	if (is_on(&"feru_copper_path") or is_on(&"feru_copper_archive")) and _trail_t <= 0.0:
		_trail_t = 0.5
		var guide := QuestLog.guide(Vector2(here.x, here.z))
		if guide.has("xz"):
			var to := Vector3(guide["xz"].x, here.y, guide["xz"].y) - here
			to.y = 0.0
			for k in 6:
				_drop_mark(here + to.normalized() * (2.0 + 2.0 * k) + Vector3.UP * 0.05, SkillTree.metal_info(&"copper")["color"], 1.2)
	_mark_t -= rd
	if _mark_t > 0.0:
		return
	_mark_t = MARK_EVERY
	if is_on(&"feru_tin_eavesdrop"):
		for npc in _near(here, 40.0):
			Fx.popup(scene, npc.global_position + Vector3.UP * (npc.head_y() + 0.6), _intent(npc), Color(0.95, 0.9, 0.7), 0.8)
	if tapping(&"zinc") and has(&"feru_zinc_tactician"):
		for npc in _foes(here, 25.0):
			if npc.in_combat():
				Fx.popup(scene, npc.global_position + Vector3.UP * (npc.head_y() + 0.9), "¡va a atacar!" if not npc.is_stunned() else "aturdido", Color(1.0, 0.5, 0.4), 0.8)
	if tapping(&"copper") and has(&"feru_copper_faces"):
		for npc in _near(here, 20.0):
			var danger := npc is Koloss or npc is AllomancerNpc or npc.in_combat()
			Fx.popup(scene, npc.global_position + Vector3.UP * (npc.head_y() + 0.3), _who(npc) + (" · peligroso" if danger else ""), Color(1.0, 0.55, 0.45) if danger else Color(0.8, 0.9, 1.0), 0.75)
	var things := 0.0
	if is_on(&"feru_tin_echo"):
		things = 30.0
	if tapping(&"copper") and has(&"feru_copper_places"):
		things = maxf(things, 40.0)
	if is_on(&"feru_copper_archive"):
		things = 60.0
	if things > 0.0:
		for n in get_tree().root.find_children("*", "Interactable", true, false):
			var it := n as Interactable
			if it.prompt != "" and it.global_position.distance_to(here) <= things:
				Fx.popup(scene, it.global_position + Vector3.UP * 1.2, "◆ " + it.prompt, Color(0.75, 0.95, 0.8), 0.7)
		if things != 40.0:
			for group in [&"coin", &"metal"]:
				for n in get_tree().get_nodes_in_group(group):
					var node := n as Node3D
					if node and not node is Npc and node.global_position.distance_to(here) <= things:
						Fx.popup(scene, node.global_position + Vector3.UP * 0.5, "•", Color(0.85, 0.9, 1.0), 0.9)


## Lo que piensa hacer un NPC (Oído lejano).
func _intent(npc: Npc) -> String:
	if npc.is_tamed():
		return "te sigue"
	if npc.is_stunned():
		return "no entiende nada"
	if npc.is_rioted():
		return "busca pelea"
	if npc.is_soothed():
		return "está tranquilo"
	if npc.in_combat():
		return "va a pelear"
	return "sigue con lo suyo"


func _who(npc: Npc) -> String:
	if npc is Koloss:
		return "koloss"
	if npc is AllomancerNpc:
		return "alomántico"
	if npc is Guard:
		return "guardia"
	return "ciudadano"


func _drop_mark(at: Vector3, color: Color, life: float) -> void:
	var m := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.07
	mesh.height = 0.14
	m.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = color
	mat.emission_enabled = true
	mat.emission = color
	m.material_override = mat
	get_tree().current_scene.add_child(m)
	m.global_position = at
	get_tree().create_timer(life, false).timeout.connect(m.queue_free)


# ---------------------------------------------------------------- A quién

func _near(center: Vector3, radius: float) -> Array[Npc]:
	var out: Array[Npc] = []
	for n in get_tree().get_nodes_in_group(&"npc"):
		var npc := n as Npc
		if npc and not npc.down and npc.global_position.distance_to(center) <= radius:
			out.append(npc)
	return out


## Los que se pueden golpear: todos menos tu domado.
func _foes(center: Vector3, radius: float) -> Array[Npc]:
	var out := _near(center, radius).filter(func(n: Npc) -> bool: return not n.is_tamed())
	out.sort_custom(func(a: Npc, b: Npc) -> bool: return a.global_position.distance_to(center) < b.global_position.distance_to(center))
	var typed: Array[Npc] = []
	typed.assign(out)
	return typed


## El más cercano adelante (cono de 60°), o el de la mira.
func _front_npc(range_m: float) -> Npc:
	var fwd := -player.visual.global_basis.z
	fwd.y = 0.0
	for npc in _foes(player.global_position, range_m):
		var to := npc.global_position - player.global_position
		to.y = 0.0
		if fwd.normalized().angle_to(to) < 1.05:
			return npc
	return player._aim_npc(range_m)
