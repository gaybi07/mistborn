extends SceneTree
## Cada poder de Vin en la sala de animaciones (alomancia "Poder:" y "Feruquimia:"), 2,5 s a 30 fps: velocidad de
## cabeza, manos, pies y cadera por cuadro y señales de dislocación (codo en grados, mano dentro del torso, mano detrás
## de la espalda). Resumen: python tools/anim_check/poderes_resumen.py <log>.
##   Godot --headless --fixed-fps 30 --path . -s tools/anim_check/poderes_check.gd [-- "Poder: coin_flick,Feruquimia:"] > log
func _initialize() -> void:
	var filters := (OS.get_cmdline_user_args()[0] if OS.get_cmdline_user_args().size() > 0 else "Poder:,Feruquimia:").split(",")
	var room: Node = (load("res://scenes/anim_room.tscn") as PackedScene).instantiate()
	root.add_child(room); current_scene = room
	for i in 30: await process_frame
	room._ci = 0; room._show_character()
	await process_frame
	for j in room._anims.size():
		var e: Dictionary = room._anims[j]
		var hit := false
		for f in filters:
			if e["label"].begins_with(f): hit = true
		if not hit: continue
		room._ai = j; room._start()
		var rig: ModelRig = room._rig
		var B: Dictionary = rig._bones
		var speed_bones := {"head": B["head"], "hl": B["hand_l"], "hr": B["hand_r"], "fl": B["foot_l"], "fr": B["foot_r"], "hips": B["hips"]}
		var prev := {}
		var tag: String = e["label"].replace(" ", "_")
		for k in 75:
			await process_frame
			var pos := func(b: int) -> Vector3: return BoneTools.bone_world_pos(rig._skel, b) - room._actor.global_position
			var line := "%s %d %.2fs %s " % [tag, k, k / 30.0, rig._state]
			var mx := 0.0
			for b in speed_bones:
				var p: Vector3 = pos.call(speed_bones[b])
				if prev.has(b):
					var v: float = p.distance_to(prev[b]) * 30.0
					line += "%s=%.2f " % [b, v]
					mx = maxf(mx, v)
				prev[b] = p
			# Torso: de la cadera al cuello; adelante del pecho = -Z del personaje (gira con el actor).
			var hips: Vector3 = pos.call(B["hips"])
			var neck: Vector3 = pos.call(B["neck"])
			var fwd: Vector3 = -room._actor.global_basis.z
			for side in ["l", "r"]:
				var sh: Vector3 = pos.call(B["upper_" + side])
				var el: Vector3 = pos.call(B["lower_" + side])
				var ha: Vector3 = pos.call(B["hand_" + side])
				var elbow := rad_to_deg((sh - el).angle_to(ha - el))
				var on_spine := Geometry3D.get_closest_point_to_segment(ha, hips, neck)
				var inside := ha.distance_to(on_spine)
				var behind := -(ha - on_spine).dot(fwd)
				line += "codo%s=%.0f dentro%s=%.2f atras%s=%.2f " % [side, elbow, side, inside, side, behind]
			print(line + "| max=%.2f" % mx)
	quit()
