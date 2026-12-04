extends SceneTree
## Recorre la sala de animaciones (scenes/anim_room.tscn): cada personaje y cada animación un momento, para que salten
## los errores, y saca fotos de algunos golpes en el cuadro del impacto. Con ventana:
##   Godot --path . -s tools/anim_check/anim_room_check.gd -- <carpeta> [paso en s]
## Imprime "SALA <personaje> <n> animaciones". No guarda nada.

var _room: Node
var _out := ""


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	_out = args[0] if args.size() > 0 else "user://anim_room"
	var step := float(args[1]) if args.size() > 1 else 0.12
	DirAccess.make_dir_recursive_absolute(_out)
	DisplayServer.window_set_size(Vector2i(1280, 720))
	_room = (load("res://scenes/anim_room.tscn") as PackedScene).instantiate()
	root.add_child(_room)
	current_scene = _room
	await create_timer(1.0).timeout
	var total := 0
	for i in _room._chars.size():
		_room._ci = i
		_room._show_character()
		await process_frame
		var n: int = _room._anims.size()
		total += n
		print("SALA %s %d animaciones" % [_room._chars[i]["name"], n])
		for j in n:
			_room._ai = j
			_room._start()
			await create_timer(step).timeout
	print("SALA total %d animaciones en %d personajes" % [total, _room._chars.size()])
	# Cuadros de Vin: [animación, s de espera (la primera vuelta acomoda al muñeco), cuadros, cada cuántos s].
	var n := 0
	for shot: Array in [["Combo con puños", 3.5, 16, 0.12], ["Combo con dagas", 3.5, 16, 0.12],
			["Combo con espada", 4.2, 20, 0.12], ["Combo con espada y escudo", 3.2, 16, 0.12],
			["Salto corriendo", 0.0, 16, 0.12], ["Doble salto", 0.0, 16, 0.1], ["Caída de 12 m corriendo (rueda al caer)", 0.0, 16, 0.12],
			["Poder: steel_push", 1.6, 12, 0.1], ["Poder: iron_pull", 1.8, 12, 0.1], ["Poder: coin_flick", 1.6, 10, 0.1]]:
		n += 1
		if not await _go("Vin", shot[0]):
			print("SALA falta Vin / %s" % shot[0])
			continue
		await create_timer(shot[1]).timeout
		for f in shot[2]:
			var img := root.get_viewport().get_texture().get_image()
			img.resize(640, 360)
			img.save_png("%s/%02d_%02d.png" % [_out, n, f])
			await create_timer(shot[3]).timeout
	quit()


func _go(who: String, label: String) -> bool:
	for i in _room._chars.size():
		if _room._chars[i]["name"] != who:
			continue
		_room._ci = i
		_room._show_character()
		await process_frame
		for j in _room._anims.size():
			if _room._anims[j]["label"] == label:
				_room._ai = j
				_room._start()
				return true
	return false
