class_name FarmAnimal
extends Node3D
## Animal de granja (G23): vaca, oveja, cerdo, caballo o perro del pack CC0 de Quaternius (assets/animals, ver
## tools/blender/animals_to_glb.py). Pasea despacio dentro de su corral, se para a pastar y vuelve a andar. Sin
## colisión ni física: solo anda y se anima con el jugador cerca (ACTIVE).

const MODEL := "res://assets/animals/Animal%s.glb"
const ACTIVE := 110.0
## Paso de cada uno (m/s) con WalkSlow, a su tamaño: lo que pisa el clip (medido a ojo, sin patinar mucho).
const PACE := {"Cow": 0.55, "Horse": 0.75, "Pig": 0.45, "Sheep": 0.45, "Pug": 0.7}
const TURN := 2.5

var kind := "Cow"
var center := Vector2.ZERO  ## el corral: centro, medio largo y ancho, y giro
var half := Vector2(4, 4)
var yaw0 := 0.0

var _ap: AnimationPlayer
var _goal := Vector2.ZERO
var _until := 0.0
var _t := 0.0
var _walking := false
var _player: Node3D
var _check := 0.0


func _ready() -> void:
	var model := (load(MODEL % kind) as PackedScene).instantiate() as Node3D
	model.rotation.y = PI  # el pack mira hacia -Z
	add_child(model)
	_ap = model.find_children("*", "AnimationPlayer", true, false)[0] as AnimationPlayer
	for a in _ap.get_animation_list():
		if a in ["Idle", "WalkSlow", "Walk"]:
			_ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	_goal = _random_spot()
	var p := _random_spot()
	position = Vector3(p.x, CityPlan.ground(p), p.y)
	rotation.y = randf() * TAU
	_idle(randf_range(0.0, 4.0))


func _process(delta: float) -> void:
	_check -= delta
	if _check <= 0.0:
		_check = 1.0
		if not is_instance_valid(_player):
			_player = get_tree().get_first_node_in_group(&"player") as Node3D
		var near := is_instance_valid(_player) and _player.global_position.distance_to(global_position) < ACTIVE
		visible = near
		_ap.active = near
	if not visible:
		return
	_t += delta
	if not _walking:
		if _t >= _until:
			_goal = _random_spot()
			_walking = true
			_ap.play("WalkSlow", 0.4)
		return
	var here := Vector2(position.x, position.z)
	var to := _goal - here
	if to.length() < 0.3:
		_idle(randf_range(3.0, 9.0))
		return
	var want := atan2(to.x, to.y)
	rotation.y = lerp_angle(rotation.y, want, 1.0 - exp(-TURN * delta))
	var fwd := Vector2(sin(rotation.y), cos(rotation.y))
	here += fwd * PACE[kind] * delta
	position = Vector3(here.x, CityPlan.ground(here), here.y)


func _idle(time: float) -> void:
	_walking = false
	_until = _t + time
	_ap.play("Idle", 0.4)


func _random_spot() -> Vector2:
	var l := Vector2(randf_range(-half.x, half.x), randf_range(-half.y, half.y)) * 0.8
	return center + l.rotated(yaw0)
