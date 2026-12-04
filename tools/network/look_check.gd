extends SceneTree
## G16: dos jugadores con el mismo personaje y el mismo color salen con colores de capa distintos (NetArena.unique_look).
func _initialize() -> void:
	var net: Script = load("res://scripts/network/net_arena.gd")  # sin nombrar la clase: necesita el autoload NetworkManager
	var fails := 0
	var a: Dictionary = net.unique_look([], "vin", "negro")
	var b: Dictionary = net.unique_look([a], "vin", "negro")
	var c: Dictionary = net.unique_look([a, b], "kelsier", "negro")
	var d: Dictionary = net.unique_look([a, b], "vin", "inventado")
	for t: Array in [[a["suit"] == "negro", "el primero queda con el que eligió"], [b["suit"] != "negro", "el segundo igual cambia de color: %s" % b["suit"]],
			[c["suit"] == "negro", "otro personaje puede repetir color"], [d["suit"] != a["suit"] and d["suit"] != b["suit"], "un color que no existe cae en uno libre"]]:
		print(("ok   " if t[0] else "FALLA ") + t[1])
		fails += 0 if t[0] else 1
	print("FALLAS %d" % fails)
	quit(1 if fails > 0 else 0)
