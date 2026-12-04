class_name Wagons
extends Node
## Carretas y carruajes (G26) que van y vienen al paso por las calles y los caminos, tirados por un caballo
## (assets/animals, FarmAnimal.MODEL). Las piezas son de tools/blender/make_luthadel_props.py.
## Sin colisión: son de mirar. Cerca del jugador se ven y se animan; lejos siguen andando, sin dibujarse.
## shortcut: sin cochero (falta el modelo, G25) y sin esquivar gente; cuando haga falta, frenar si hay alguien adelante.

const CAMPO := "res://assets/luthadel/campo/%s.gltf"
const SPEED := 1.4  ## m/s, al paso
const HORSE_WALK := 1.6  ## m/s que pisa el Walk del caballo (a ojo, con 2,4 m de largo)
const ACTIVE := 160.0
## [pieza, dónde va el caballo (m adelante del centro)].
const KINDS := {"CarretaCarga": 4.0, "Carruaje": 3.5}

var _wagons: Array[Dictionary] = []  # {node, horse_ap, path, at, dir}
var _player: Node3D
var _check := 0.0


func _ready() -> void:
	var south: Array = CityPlan.AVENUES[2] + [SouthVillage.ROAD_IN] + SouthVillage.ROAD.slice(0, 2)
	var east: Array = CityPlan.AVENUES[0] + (Exterior.road_of.get("Puerta Este", []) as Array).slice(1, 3)
	var noble: Array = CityPlan.STREETS[0] + []
	noble.reverse()
	noble += CityPlan.AVENUES[1]
	# De la plaza a la aldea del sur: carretas de carga; al este, hacia el campamento koloss, también; los nobles, en carruaje.
	for i in 3:
		_add("CarretaCarga", south, i / 3.0)
	for i in 2:
		_add("CarretaCarga", east, 0.2 + i * 0.5)
	for i in 3:
		_add("Carruaje", noble, i / 3.0)
	_add("Carruaje", CityPlan.AVENUES[0], 0.4)


## Una carreta en `path` (polilínea), arrancando a esa fracción del recorrido.
func _add(kind: String, path: Array, start: float) -> void:
	var node := Node3D.new()
	var cart := (load(CAMPO % kind) as PackedScene).instantiate() as Node3D
	node.add_child(cart)
	var horse := (load(FarmAnimal.MODEL % "Horse") as PackedScene).instantiate() as Node3D
	horse.position = Vector3(0, 0, KINDS[kind])
	horse.rotation.y = PI  # el pack mira hacia -Z (como FarmAnimal)
	node.add_child(horse)
	var ap := horse.find_children("*", "AnimationPlayer", true, false)[0] as AnimationPlayer
	ap.get_animation("Walk").loop_mode = Animation.LOOP_LINEAR
	ap.play("Walk")
	ap.speed_scale = SPEED / HORSE_WALK
	add_child(node)
	var total := 0.0
	for i in path.size() - 1:
		total += (path[i] as Vector2).distance_to(path[i + 1])
	_wagons.append({"node": node, "ap": ap, "path": path, "at": start * total, "total": total, "dir": 1.0 if randf() < 0.5 else -1.0})


func _process(delta: float) -> void:
	_check -= delta
	var check := _check <= 0.0
	if check:
		_check = 1.0
		if not is_instance_valid(_player):
			_player = get_tree().get_first_node_in_group(&"player") as Node3D
	for w in _wagons:
		w["at"] += SPEED * delta * w["dir"]
		if w["at"] > w["total"] or w["at"] < 0.0:  # al final del camino, da la vuelta
			w["dir"] = -w["dir"]
			w["at"] = clampf(w["at"], 0.0, w["total"])
		var node: Node3D = w["node"]
		var p := _point(w["path"], w["at"])
		var ahead := _point(w["path"], w["at"] + 2.0 * w["dir"])
		if check:
			var near := is_instance_valid(_player) and _player.global_position.distance_to(Vector3(p.x, 0, p.y)) < ACTIVE
			node.visible = near
			(w["ap"] as AnimationPlayer).active = near
		if not node.visible:
			continue
		var d := ahead - p
		if d.length() > 0.01:
			node.rotation.y = lerp_angle(node.rotation.y, atan2(d.x, d.y), 1.0 - exp(-3.0 * delta))
		var side := Vector2(cos(node.rotation.y), -sin(node.rotation.y)) * 2.2  # por la mano derecha de la calle
		var q := p + side
		node.position = Vector3(q.x, CityPlan.ground(q), q.y)


static func _point(path: Array, at: float) -> Vector2:
	for i in path.size() - 1:
		var a: Vector2 = path[i]
		var b: Vector2 = path[i + 1]
		var l := a.distance_to(b)
		if at <= l or i == path.size() - 2:
			return a.lerp(b, clampf(at / l, 0.0, 1.0))
		at -= l
	return path[0]
