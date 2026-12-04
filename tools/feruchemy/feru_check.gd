extends SceneTree
## Prueba de la feruquimia en la sala de pruebas (Ctrl+F8): por cada metal arma su prueba, usa la Mente (sacar, sacar
## fuerte, guardar) y cada poder, y anota si gastó carga o quedó en recarga. Imprime "FERU <poder> ok|NO <motivo>".
## Godot --path . -s tools/feruchemy/feru_check.gd [-- metal,...]. No guarda nada (devuelve progression.cfg).

var _room: Node
var _p: Player


func _initialize() -> void:
	var prog := FileAccess.get_file_as_bytes("user://progression.cfg")
	Art.player_model = "vin"
	var only := OS.get_cmdline_user_args()[0].split(",") if OS.get_cmdline_user_args().size() > 0 else PackedStringArray()
	_room = (load("res://scenes/skill_room.tscn") as PackedScene).instantiate()
	_room.set(&"open_menu", false)
	root.add_child(_room)
	current_scene = _room
	await _wait(1.0)
	_p = _room.get(&"player")
	_p.notice.connect(func(t: String) -> void: print("   aviso: ", t))
	var bad := 0
	for metal: StringName in FeruTree.METALS:
		if not only.is_empty() and not String(metal) in only:
			continue
		_room.call(&"setup", metal, &"feruchemy")
		await _wait(0.6)
		bad += await _check_mind(metal)
		for s: Dictionary in SkillTree.skills_of(metal, &"feruchemy"):
			if s["kind"] == SkillTree.Kind.ACTIVE and s["id"] != FeruTree.mind_of(metal):
				bad += await _check_skill(s["id"], metal)
	bad += await _check_window()
	bad += _check_save()
	print("FERU total: %d con problemas" % bad)
	if not prog.is_empty():
		FileAccess.open("user://progression.cfg", FileAccess.WRITE).store_buffer(prog)
	quit()


func _wait(s: float) -> void:
	await create_timer(s).timeout


func _tap(id: StringName) -> void:
	_p._skill_press(id)
	_p._skill_release(id)


func _check_mind(metal: StringName) -> int:
	var id := FeruTree.mind_of(metal)
	var f := _p.feru
	var c0 := Feruchemy.charge(metal)
	_tap(id)
	await _wait(0.5)
	var tap_ok: bool = f.mode.get(metal, 0) == Feruchemy.Mode.TAP and Feruchemy.charge(metal) < c0
	_tap(id)  # otro toque (lento): deja de sacar
	await _wait(0.5)
	_tap(id)  # dos toques rápidos: sacar fuerte
	await _wait(0.05)
	_tap(id)
	await _wait(0.05)
	var strong_ok: bool = f.mode.get(metal, 0) == Feruchemy.Mode.TAP_STRONG
	_tap(id)
	await _wait(0.5)
	_p._skill_press(id)
	await _wait(0.5)
	_p._skill_release(id)
	var c1 := Feruchemy.charge(metal)
	_set_charge_low(metal)
	await _wait(0.5)
	var store_ok: bool = f.mode.get(metal, 0) == Feruchemy.Mode.STORE and Feruchemy.charge(metal) > 0.5 * Feruchemy.capacity(metal) - 0.01
	_p._skill_press(id)
	await _wait(0.5)
	_p._skill_release(id)
	var off_ok: bool = f.mode.get(metal, 0) == Feruchemy.Mode.NONE
	Feruchemy.fill_all()
	var ok := tap_ok and strong_ok and store_ok and off_ok
	print("FERU %s %s  (saca %s, fuerte %s, guarda %s, deja %s; carga %.1f -> %.1f)" % [id, "ok" if ok else "NO", tap_ok, strong_ok, store_ok, off_ok, c0, c1])
	return 0 if ok else 1


func _set_charge_low(metal: StringName) -> void:
	Progression.feru_charge[metal] = 0.5 * Feruchemy.capacity(metal)


## Usa un poder como en el juego (en el aire los que lo piden, con alguien adelante los que pegan).
func _check_skill(id: StringName, metal: StringName, retry := true) -> int:
	var f := _p.feru
	while _p.dead:  # los koloss de la sala pegan: la Segunda vida (oro) la deja 3 s en el piso
		await _wait(0.2)
	Feruchemy.fill_all()
	_p.health = _p.max_health * 0.6
	_put_npc_in_front()
	if id in [&"feru_iron_feather", &"feru_iron_lead"]:
		_p.velocity.y = 9.0
		await _wait(0.35)
		while _p.dead:
			await _wait(0.2)
		if _p.is_on_floor():
			_p.velocity.y = 9.0
			await _wait(0.3)
	var c0 := Feruchemy.charge(metal)
	_p._skill_press(id)
	_p._skill_release(id)
	await _wait(0.8)
	var spent := Feruchemy.charge(metal) < c0 - 0.01
	var ok := spent or f.cooldown(id) > 0.0 or f.active(id)
	if not ok and retry and _p.dead:  # la tumbaron justo (koloss de la sala): otra vez
		return await _check_skill(id, metal, false)
	if id in Feruchemy.STATES and f.is_on(id):
		_p._skill_press(id)  # apagarlo
	await _wait(0.6 if id != &"feru_steel_whirl" else 1.4)
	print("FERU %s %s  (carga %.1f -> %.1f, recarga %.2f)" % [id, "ok" if ok else "NO", c0, Feruchemy.charge(metal), f.cooldown(id)])
	return 0 if ok else 1


func _put_npc_in_front() -> void:
	var fwd := -_p.visual.global_basis.z
	fwd.y = 0.0
	var k := 0
	for n in get_nodes_in_group(&"npc"):
		var npc := n as Npc
		if npc and not npc.down:
			npc.global_position = _p.global_position + fwd.normalized() * (1.8 + 1.2 * k) + Vector3.UP * 0.2
			k += 1
			if k >= 3:
				return


## La ventana K en la pestaña Feruquimia, en lista y en árbol.
func _check_window() -> int:
	var w := SkillTreeWindow.new()
	root.add_child(w)
	await process_frame
	w.set(&"_tree", &"feruchemy")
	w.get(&"_canvas").set_tree(&"feruchemy")
	w.call(&"_refresh")
	w.call(&"_set_mode", true)
	await process_frame
	w.call(&"_set_mode", false)
	await process_frame
	var nodes: int = (w.get(&"_canvas").get(&"_nodes") as Array).size()
	print("FERU ventana K: %d poderes en el árbol de feruquimia" % nodes)
	w.queue_free()
	return 0 if nodes == FeruTree.skills().size() else 1


## La carga se guarda y se vuelve a leer (en un archivo aparte).
func _check_save() -> int:
	var path := Progression.save_path
	Progression.save_path = "user://feru_check.cfg"
	Progression.feru_charge = {&"iron": 12.5, &"gold": 40.0}
	Progression.save()
	Progression.feru_charge = {}
	Progression._loaded = false
	Progression.load_progress()
	var ok := is_equal_approx(Feruchemy.charge(&"iron"), 12.5) and is_equal_approx(Feruchemy.charge(&"gold"), 40.0)
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://feru_check.cfg"))
	Progression.save_path = path
	print("FERU guardado de la carga: %s" % ("ok" if ok else "NO"))
	return 0 if ok else 1
