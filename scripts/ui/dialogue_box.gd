class_name DialogueBox
extends Control
## Caja de conversación abajo de la pantalla: nombre, texto y opciones. Las conversaciones están en Dialogues.LINES.
## G30: no frena el juego. Mientras está abierta seguís caminando y peleando; 1-4 eligen (las ranuras en 1-4 se
## pausan), Enter elige la primera, Tab (mantener) suelta el cursor para elegir con clic (MetalList), Esc cierra y el
## cartel se cierra solo si te alejás más de CLOSE_DIST del NPC con el que hablabas.

const CLOSE_DIST := 8.0
const NPC_NEAR := 5.0  # al abrir, el NPC más cerca a esta distancia es con quien hablás (las narraciones no tienen)

var player: Player
var _npc := ""
var _name: Label
var _text: Label
var _options: VBoxContainer
var _with: Node3D  # con quién hablás (null en narraciones y carteles)


## Abre la conversación con ese NPC (clave de Story.NPCS), si tiene algo que decir.
static func open(tree: SceneTree, npc: String) -> void:
	var box := tree.get_first_node_in_group(&"dialogue_box") as DialogueBox
	if box and not box.visible and not box.player.ui_open:
		box._start(npc)


## Hay una conversación abierta (las teclas 1-4 son para elegir).
static func talking(tree: SceneTree) -> bool:
	var box := tree.get_first_node_in_group(&"dialogue_box") as DialogueBox
	return box != null and box.visible


func _ready() -> void:
	add_to_group(&"dialogue_box")
	theme = HudKit.menu_theme()
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	panel.grow_vertical = Control.GROW_DIRECTION_BEGIN
	panel.custom_minimum_size.x = 760
	panel.offset_bottom = -170  # arriba de la barra de habilidades
	add_child(panel)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 10)
	panel.add_child(col)
	_name = Label.new()
	_name.add_theme_color_override("font_color", HudKit.GOLD_LIGHT)
	_name.add_theme_font_size_override("font_size", 22)
	col.add_child(_name)
	_text = Label.new()
	_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_text.custom_minimum_size.x = 720
	_text.add_theme_font_size_override("font_size", 19)
	col.add_child(_text)
	_options = VBoxContainer.new()
	col.add_child(_options)


func _start(npc: String) -> void:
	var node := Dialogues.entry(npc)
	if node == "":
		return
	_npc = npc
	_name.text = String(Story.NPCS.get(npc, Dialogues.LINES[npc]).get("name", npc))
	visible = true
	_with = _nearest_npc()
	_show(node)


func _nearest_npc() -> Node3D:
	var best: Node3D = null
	var best_d := NPC_NEAR
	for n: Node3D in get_tree().get_nodes_in_group(&"npc"):
		var d := n.global_position.distance_to(player.global_position)
		if d < best_d:
			best_d = d
			best = n
	return best


func _process(_delta: float) -> void:
	if not visible:
		return
	if is_instance_valid(_with) and _with.global_position.distance_to(player.global_position) > CLOSE_DIST:
		_close()
	elif player.dead:
		_close()


func _show(node: String) -> void:
	var data: Dictionary = Dialogues.LINES[_npc]["nodes"].get(node, {})
	if data.is_empty():
		_close()
		return
	_text.text = data["text"]
	for c in _options.get_children():
		c.queue_free()
	var opts: Array = (data.get("options", []) as Array).filter(func(o: Dictionary) -> bool: return Dialogues.check(o.get("if", {})))
	if opts.is_empty():
		opts = [{"text": "(Seguir)"}]
	for i in opts.size():
		var o: Dictionary = opts[i]
		var b := Button.new()
		b.focus_mode = Control.FOCUS_NONE  # Espacio y Enter son del juego, no del botón
		b.text = "%d. %s" % [i + 1, o["text"]]
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.pressed.connect(_choose.bind(o))
		_options.add_child(b)


func _choose(o: Dictionary) -> void:
	Dialogues.run(o.get("do", []))
	if String(o.get("to", "")) == "":
		_close()
	else:
		_show(o["to"])


func _close() -> void:
	visible = false
	_with = null


## En _input (antes que el jugador y que el menú de pausa): 1-4 no disparan la ranura y Esc no abre la pausa.
func _input(event: InputEvent) -> void:
	if not visible or player.ui_open or not event is InputEventKey:
		return
	var key := event as InputEventKey
	var k: int = key.physical_keycode
	if not key.pressed or key.echo:
		if k >= KEY_1 and k <= KEY_4:
			get_viewport().set_input_as_handled()  # que soltarla tampoco llegue a la ranura
		return
	if k == KEY_ESCAPE:
		_close()
	elif k == KEY_ENTER or k == KEY_KP_ENTER:
		_pick(0)
	elif k >= KEY_1 and k <= KEY_4:
		_pick(k - KEY_1)
	else:
		return
	get_viewport().set_input_as_handled()


func _pick(i: int) -> void:
	var buttons := _options.get_children().filter(func(c: Node) -> bool: return not c.is_queued_for_deletion())
	if i < buttons.size():
		(buttons[i] as Button).pressed.emit()
