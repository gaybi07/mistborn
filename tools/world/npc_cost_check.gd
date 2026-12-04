extends SceneTree
## Cuánto cuesta la gente en la Plaza Central: FPS reales (sin vsync, que en esta PC traba en 32,7) con la gente
## entera, sin su física, sin su animación y apagada del todo. Alterna 3 veces cada prueba.
## Con ventana: Godot --path . -s tools/world/npc_cost_check.gd. Usa la partida 9 y no guarda nada.

func _initialize() -> void:
	var prog := FileAccess.get_file_as_bytes("user://progression.cfg")
	Art.player_model = "vin"
	SaveSlots.current = 9
	var main: Node = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	current_scene = main
	await create_timer(5.0).timeout
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	var p := get_first_node_in_group(&"player") as Player
	p.global_position = Vector3(0, CityPlan.ground(Vector2(0, 20)) + 1.0, 20)
	await create_timer(12.0).timeout
	var people: Array = get_nodes_in_group(&"npc")
	var rigs: Array = []
	for n in people:
		rigs.append_array(n.find_children("*", "ModelRig", true, false))
	print("GENTE %d personas" % people.size())
	var tests := {
		"sin su física": func(on: bool) -> void:
			for n in people:
				if is_instance_valid(n): n.set_physics_process(on),
		"sin su animación": func(on: bool) -> void:
			for r in rigs:
				if is_instance_valid(r): r.set_process(on),
		"apagada del todo": func(on: bool) -> void:
			for n in people:
				if is_instance_valid(n): n.process_mode = Node.PROCESS_MODE_INHERIT if on else Node.PROCESS_MODE_DISABLED,
	}
	for k: String in tests:
		var on := 0.0
		var off := 0.0
		for rep in 3:
			on += await _fps()
			tests[k].call(false)
			off += await _fps()
			tests[k].call(true)
		print("GENTE %-18s con %.1f fps  %s %.1f fps" % [k, on / 3, k, off / 3])
	if not prog.is_empty():
		FileAccess.open("user://progression.cfg", FileAccess.WRITE).store_buffer(prog)
	quit()


func _fps() -> float:
	await create_timer(0.5).timeout
	var f := Engine.get_frames_drawn()
	var t := Time.get_ticks_msec()
	await create_timer(2.0).timeout
	return (Engine.get_frames_drawn() - f) * 1000.0 / (Time.get_ticks_msec() - t)
