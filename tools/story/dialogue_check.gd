extends SceneTree
## Prueba de G30: hablar no frena el juego. Con el cartel abierto el jugador no queda con ui_open, 1-4 y Enter eligen
## sin disparar la ranura, Esc cierra sin abrir la pausa y alejarse más de 8 m cierra la conversación.
## Godot --headless --path . -s tools/story/dialogue_check.gd. Usa la partida 9 y la borra; restaura la progresión.

const SLOT := 9
var _fails := 0
var _p: Player
var _box: DialogueBox


func _initialize() -> void:
	var prog := FileAccess.get_file_as_bytes("user://progression.cfg")
	QuestLog.reset()
	Art.player_model = "vin"
	SaveSlots.current = SLOT
	var main: Node = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	current_scene = main
	await create_timer(6.0).timeout
	_p = get_first_node_in_group(&"player") as Player
	_box = get_first_node_in_group(&"dialogue_box") as DialogueBox
	var sazed: Vector2 = QuestLog.npc_spot("terrisano")
	await _go(sazed + Vector2(0, 2))
	await create_timer(2.0).timeout
	_open("terrisano")
	_ok(_box.visible and not _p.ui_open, "con el cartel abierto el jugador sigue jugando (sin ui_open)")
	_ok(DialogueBox.talking(self), "DialogueBox.talking lo sabe")
	_ok(is_instance_valid(_box._with), "sabe con quién hablás")
	var skill: StringName = Progression.slot_skills[Progression.slot_for_key(KEY_2)] if Progression.slot_for_key(KEY_2) >= 0 else &""
	await _key(KEY_2)  # "¿Por qué le intereso?": sigue la charla
	_ok(_box.visible and _box._text.text != Dialogues.LINES["terrisano"]["nodes"]["ofrece"]["text"], "2 elige la segunda opción")
	_ok(skill == &"" or not _p._skill_started.get(skill, false), "2 no dispara la ranura")
	await _key(KEY_ESCAPE)
	_ok(not _box.visible, "Esc cierra")
	var pause := root.find_children("*", "CanvasLayer", true, false).filter(func(n: Node) -> bool: return n.get("_panel") != null and n.has_method("open"))
	_ok(pause.is_empty() or not ((pause[0].get("_root") as Control).visible or paused), "Esc no abre la pausa")
	_open("terrisano")
	var before := _box._text.text
	await _key(KEY_ENTER)
	_ok(not _box.visible or _box._text.text != before, "Enter elige la primera")
	_box._close()
	_open("terrisano")
	_ok(_box.visible, "se vuelve a abrir")
	await _go(sazed + Vector2(0, 12))
	await create_timer(0.3).timeout
	_ok(not _box.visible, "alejarse más de 8 m la cierra")
	SaveSlots.erase(SLOT)
	if not prog.is_empty():
		FileAccess.open("user://progression.cfg", FileAccess.WRITE).store_buffer(prog)
	print("FALLAS %d" % _fails)
	quit(1 if _fails > 0 else 0)


func _open(npc: String) -> void:
	_box._close()
	DialogueBox.open(self, npc)


func _key(code: Key) -> void:
	for down in [true, false]:
		var e := InputEventKey.new()
		e.keycode = code
		e.physical_keycode = code
		e.pressed = down
		Input.parse_input_event(e)
		await process_frame
		await process_frame


func _go(xz: Vector2) -> void:
	_p.global_position = Vector3(xz.x, CityPlan.ground(xz) + 1.0, xz.y)
	_p.velocity = Vector3.ZERO
	await create_timer(1.0).timeout


func _ok(cond: bool, what: String) -> void:
	print(("ok   " if cond else "FALLA ") + what)
	if not cond:
		_fails += 1
