class_name PauseMenu
extends CanvasLayer
## Menú de Esc: pausa el juego y muestra todas las habilidades y cómo se usan
## (pestañas Controles, Metales y Combate), más Reanudar y Reaparecer.

## Tamaño del panel (px, antes de escalar): ancho para la tabla de controles y alto para las pestañas.
const PANEL_SIZE := Vector2(1060, 700)

var player: Player

var _root: Control
var _panel: PanelContainer
var _restart_button: Button
var _reset_button: Button
var _tabs: TabContainer
var _char_status: Label
var _character_buttons: Array[Control] = []


func _ready() -> void:
	layer = 30
	process_mode = Node.PROCESS_MODE_ALWAYS
	_root = Control.new()
	_root.set_anchors_preset(Control.PRESET_TOP_LEFT)  # el tamaño lo fija _fit_to_window (la capa se escala)
	_root.visible = false
	_root.theme = HudKit.menu_theme()
	add_child(_root)
	var shade := ColorRect.new()
	shade.color = Color(0, 0, 0, 0.6)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.add_child(shade)

	# Panel con el aspecto del árbol de habilidades (K): fondo de constelaciones, título dorado, separadores y páginas
	# con borde gris. El borde dorado es el del tema de los menús.
	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	panel.grow_vertical = Control.GROW_DIRECTION_BOTH
	panel.custom_minimum_size = PANEL_SIZE
	_panel = panel
	var frame := (HudKit.menu_theme().get_stylebox("panel", "PanelContainer") as StyleBoxFlat).duplicate() as StyleBoxFlat
	frame.set_content_margin_all(2)  # las constelaciones llegan hasta el borde; el margen del contenido va adentro
	panel.add_theme_stylebox_override("panel", frame)
	_root.add_child(panel)
	panel.add_child(ConstellationBg.new())
	var margin := MarginContainer.new()
	for side in ["left", "right"]:
		margin.add_theme_constant_override("margin_" + side, 20)
	margin.add_theme_constant_override("margin_top", 16)
	margin.add_theme_constant_override("margin_bottom", 16)
	panel.add_child(margin)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	margin.add_child(box)
	var head := HBoxContainer.new()
	head.add_theme_constant_override("separation", 22)
	box.add_child(head)
	var title := Label.new()
	title.text = "Pausa"
	title.add_theme_font_size_override("font_size", 30)
	title.add_theme_color_override("font_color", SkillTreeWindow.GOLD_SOFT)
	head.add_child(title)
	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(spacer)
	var hint := Label.new()
	hint.text = "Esc: volver al juego"
	hint.modulate = SkillTreeWindow.DIM
	hint.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	head.add_child(hint)
	box.add_child(HSeparator.new())

	var tabs := TabContainer.new()
	tabs.size_flags_vertical = Control.SIZE_EXPAND_FILL
	# El contenido de cada pestaña en un panel como los del árbol (borde gris), algo transparente: se ven las estrellas.
	var page_box := StyleBoxFlat.new()
	page_box.bg_color = Color(0.06, 0.07, 0.09, 0.15)
	page_box.border_color = Color(0.3, 0.3, 0.34)
	page_box.set_border_width_all(1)
	page_box.set_corner_radius_all(8)
	page_box.set_content_margin_all(16)
	tabs.add_theme_stylebox_override("panel", page_box)
	box.add_child(tabs)
	tabs.add_child(_page("Guía", GUIDE))
	tabs.add_child(_page("Controles", CONTROLS))
	tabs.add_child(_metals_page())
	tabs.add_child(_page("Combate", COMBAT))
	_tabs = tabs
	tabs.add_child(_scrolled(_world_page()))
	var chooser := HeroChooser.new()
	chooser.name = "Elegir personaje"
	chooser.player = player
	tabs.add_child(_scrolled(chooser))
	tabs.add_child(_scrolled(_character_page()))
	tabs.add_child(_scrolled(_options_page()))

	box.add_child(HSeparator.new())
	var buttons := HBoxContainer.new()
	buttons.add_theme_constant_override("separation", 10)
	box.add_child(buttons)
	buttons.add_child(_button("Reanudar", close))
	buttons.add_child(_button("Reaparecer", func() -> void:
		close()
		player.respawn()))
	var filler := Control.new()
	filler.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	buttons.add_child(filler)
	_restart_button = _confirm_button("Reiniciar el mundo", "¿Seguro? Pulsá de nuevo", _restart_world)
	_restart_button.tooltip_text = "Vuelve a generar el escenario actual. Conservas tu inventario."
	buttons.add_child(_restart_button)
	_reset_button = _confirm_button("Empezar de cero", "¿Seguro? Pulsá de nuevo", _restart_all)
	_reset_button.tooltip_text = "Reinicia el escenario y además vacía tu inventario y equipo."
	buttons.add_child(_reset_button)
	buttons.add_child(_button("Partidas", func() -> void:
		close()
		var start := get_tree().get_first_node_in_group(&"start_screen") as StartScreen
		if start:
			start.open()))
	buttons.add_child(_confirm_button("Salir del juego", "¿Seguro? Pulsá de nuevo", func() -> void:
		SaveSlots.save()
		get_tree().quit()))


## Pestaña dentro de un scroll: no agranda el panel (así mide siempre PANEL_SIZE, sin saltos al cambiar de pestaña).
## Las de texto (RichTextLabel) ya tienen su propio scroll.
func _scrolled(page: Control) -> ScrollContainer:
	var scroll := ScrollContainer.new()
	scroll.name = page.name
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	page.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(page)
	return scroll


## Botón de un solo paso.
func _button(text: String, action: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.pressed.connect(action)
	return b


## Botón que pide una segunda pulsación (en 3 s) antes de hacer algo que no se puede deshacer.
func _confirm_button(text: String, confirm_text: String, action: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.pressed.connect(func() -> void:
		if b.get_meta(&"armed", false):
			b.set_meta(&"armed", false)
			b.text = text
			action.call()
			return
		b.set_meta(&"armed", true)
		b.text = confirm_text
		get_tree().create_timer(3.0, true, false, true).timeout.connect(func() -> void:
			if is_instance_valid(b) and b.get_meta(&"armed", false):
				b.set_meta(&"armed", false)
				b.text = text))
	return b


func _restart_world() -> void:
	if NetworkManager.is_online():
		return
	close()
	Engine.time_scale = 1.0
	get_tree().reload_current_scene()


func _restart_all() -> void:
	if NetworkManager.is_online():
		return
	Player.clear_saved()
	_restart_world()


## Pestaña Mundo: hora, clima y niebla, y interruptores para la bruma, la ceniza y los relámpagos. Los cambios
## se ven al instante y se guardan (ver GameSettings.load_world).
func _world_page() -> Control:
	var page := VBoxContainer.new()
	page.name = "Mundo"
	page.add_theme_constant_override("separation", 10)
	page.add_child(HudKit.section_label("Hora, clima y niebla"))
	page.add_child(_choice_row("Hora", [["noche", "Noche"], ["dia", "Día"]], Art.lighting,
			func(v: String) -> void: Art.lighting = v))
	page.add_child(_choice_row("Clima", [["despejado", "Despejado"], ["lluvia", "Lluvia"], ["ceniza", "Lluvia de ceniza"]],
			Art.weather, func(v: String) -> void: Art.weather = v))
	page.add_child(_choice_row("Niebla", [["ninguna", "Sin niebla"], ["poca", "Poca"], ["mucha", "Mucha"]],
			Art.fog, func(v: String) -> void: Art.fog = v))
	page.add_child(HudKit.section_label("Efectos (se pueden apagar)"))
	page.add_child(_switch_row("Bruma negra: nubes bajas y jirones a ras de suelo", Art.mist,
			func(on: bool) -> void: Art.mist = on))
	page.add_child(_switch_row("Ceniza que flota siempre en el aire", Art.ash_fall,
			func(on: bool) -> void: Art.ash_fall = on))
	page.add_child(_switch_row("Relámpagos durante la lluvia", Art.lightning,
			func(on: bool) -> void: Art.lightning = on))
	var reset := _button("Restablecer", func() -> void:
		Art.lighting = "noche"
		Art.weather = "despejado"
		Art.fog = "mucha"
		Art.mist = true
		Art.ash_fall = true
		Art.lightning = true
		_apply_world()
		var index := page.get_index()
		page.queue_free()
		var fresh := _world_page()
		_tabs.add_child(fresh)
		_tabs.move_child(fresh, index)
		_tabs.current_tab = index)
	reset.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	page.add_child(reset)
	var note := Label.new()
	note.text = "La lluvia y la ceniza de tormenta se apagan eligiendo «Despejado». Hora, clima y niebla también cambian la distancia a la que te ven los alománticos. Atajos: Ctrl+F3, Ctrl+F4 y Ctrl+F5."
	note.modulate.a = 0.6
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	page.add_child(note)
	return page


## Fila "nombre — opciones": botones de los que solo uno está activo; elegir uno aplica y guarda el mundo.
func _choice_row(label: String, options: Array, current: String, on_pick: Callable) -> Control:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	var name_label := Label.new()
	name_label.text = label
	name_label.custom_minimum_size.x = 210
	row.add_child(name_label)
	var group := ButtonGroup.new()
	for option: Array in options:
		var b := Button.new()
		b.toggle_mode = true
		b.button_group = group
		b.text = option[1]
		b.button_pressed = option[0] == current
		var value: String = option[0]
		b.pressed.connect(func() -> void:
			on_pick.call(value)
			_apply_world())
		row.add_child(b)
	return row


func _switch_row(text: String, on: bool, on_toggle: Callable) -> Control:
	var check := CheckButton.new()
	check.text = text
	check.button_pressed = on
	check.toggled.connect(func(pressed: bool) -> void:
		on_toggle.call(pressed)
		_apply_world())
	return check


## Aplica Art.* al mundo (ver Weather.apply) y lo guarda.
func _apply_world() -> void:
	var weather := get_tree().get_first_node_in_group(&"weather") as Weather
	if weather != null:
		weather.apply(false)
	WorldSettings.save()


## Pestaña Personaje: edición para probar (nivel, monedas, frascos, metales y vida). No está disponible en red.
func _character_page() -> Control:
	var page := VBoxContainer.new()
	page.name = "Personaje"
	page.add_theme_constant_override("separation", 10)
	_char_status = Label.new()
	_char_status.add_theme_color_override("font_color", HudKit.ACCENT_LIGHT)
	page.add_child(_char_status)

	page.add_child(HudKit.section_label("Nivel del personaje"))
	var level_row := _cheat_row("Nivel")
	for step: int in [-10, -1, 1, 10]:
		level_row.add_child(_cheat_button("%+d" % step, func() -> void: _set_level(Progression.level + step)))
	level_row.add_child(_cheat_button("Nivel 100", func() -> void: _set_level(Progression.MAX_LEVEL)))
	level_row.add_child(_cheat_button("Nivel 1", func() -> void: _set_level(1)))
	page.add_child(level_row)

	page.add_child(HudKit.section_label("Monedas y frascos"))
	var coins_row := _cheat_row("Monedas")
	var coins_spin := SpinBox.new()
	coins_spin.min_value = 0
	coins_spin.max_value = Player.COIN_MAX
	coins_spin.step = 100
	coins_spin.value = Player.COIN_START
	coins_spin.custom_minimum_size.x = 140
	coins_row.add_child(coins_spin)
	coins_row.add_child(_cheat_button("Poner monedas", func() -> void:
		player.coins_held = int(coins_spin.value)
		_refresh_character()))
	coins_row.add_child(_cheat_button("+1000", func() -> void:
		player.coins_held = mini(player.coins_held + 1000, Player.COIN_MAX)
		_refresh_character()))
	page.add_child(coins_row)
	var vials_row := _cheat_row("Frascos")
	vials_row.add_child(_cheat_button("Llenar frascos", func() -> void:
		if player.equipment.get("vials", "") == "":
			player.give_item("glass_vials")
		player.vial_charges = player.max_vials()
		_refresh_character()))
	page.add_child(vials_row)

	page.add_child(HudKit.section_label("Recargas"))
	var refill_row := _cheat_row("Recargar")
	refill_row.add_child(_cheat_button("Todos los metales", func() -> void:
		for m: StringName in Allomancy.METALS:
			player.allomancy.refill(m, 100000.0)))
	refill_row.add_child(_cheat_button("Vida y resistencia", func() -> void:
		player.health = player.max_health
		player.stamina = player.max_stamina))
	page.add_child(refill_row)
	var points_row := _cheat_row("Puntos en poderes")
	var fill := _cheat_button("Todos los poderes al máximo", func() -> void:
		Progression.fill_all()
		_refresh_character())
	fill.tooltip_text = "Nivel 100 y los 100 puntos repartidos, rama por rama, hasta el máximo de cada poder.\nNo alcanzan para todos: el último metal queda a medias. Para tener todo, la sala de poderes (Ctrl+F8)."
	points_row.add_child(fill)
	var start := _cheat_button("Inicio recomendado", func() -> void:
		Progression.respec()
		_refresh_character())
	start.tooltip_text = "Devuelve todos los puntos y deja Empuje básico, Tirón básico y Moneda de combate."
	points_row.add_child(start)
	page.add_child(points_row)

	var note := Label.new()
	note.text = "Pensado para probar: bajar de nivel vuelve al inicio recomendado si los puntos ya no alcanzan. No disponible en red."
	note.modulate.a = 0.6
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	page.add_child(note)
	return page


func _cheat_row(label: String) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	var name_label := Label.new()
	name_label.text = label
	name_label.custom_minimum_size.x = 210
	row.add_child(name_label)
	return row


func _cheat_button(text: String, action: Callable) -> Button:
	var b := _button(text, func() -> void:
		if not NetworkManager.is_online():
			action.call()
			_refresh_character())
	_character_buttons.append(b)
	return b


func _set_level(value: int) -> void:
	Progression.level = clampi(value, 1, Progression.MAX_LEVEL)
	Progression.xp = 0
	if Progression.points_free() < 0:
		Progression.respec()
	Progression.prune_slots()
	Progression.save()


func _refresh_character() -> void:
	if _char_status == null or player == null:
		return
	_char_status.text = "Nivel %d  ·  %d punto%s libre%s  ·  %d monedas  ·  frascos %d/%d" % [
			Progression.level, Progression.points_free(), "" if Progression.points_free() == 1 else "s",
			"" if Progression.points_free() == 1 else "s", player.coins_held, player.vial_charges, player.max_vials()]


## Pestaña de opciones: sensibilidad, campo de visión, tamaño del HUD, volumen y pantalla completa
## (se guardan solas), y atajos para cambiar de escenario.
func _options_page() -> Control:
	var page := VBoxContainer.new()
	page.name = "Opciones"
	page.add_theme_constant_override("separation", 10)
	page.add_child(HudKit.section_label("Controles y vista"))
	page.add_child(_slider_row("Sensibilidad del ratón", 0.3, 3.0, 0.05, GameSettings.sensitivity, "×%.2f",
			func(v: float) -> void:
				GameSettings.sensitivity = v
				GameSettings.apply_to(player)))
	page.add_child(_slider_row("Campo de visión", 60.0, 100.0, 1.0, GameSettings.fov, "%d°",
			func(v: float) -> void:
				GameSettings.fov = v
				GameSettings.apply_to(player)))
	page.add_child(_slider_row("Tamaño del HUD", 0.7, 1.6, 0.05, GameSettings.hud_scale, "×%.2f",
			func(v: float) -> void: GameSettings.hud_scale = v))
	page.add_child(HudKit.section_label("Sonido y pantalla"))
	page.add_child(_slider_row("Volumen", 0.0, 1.0, 0.05, GameSettings.volume, "%d %%",
			func(v: float) -> void:
				GameSettings.volume = v
				GameSettings.apply_global(), 100.0))
	var full := CheckButton.new()
	full.text = "Pantalla completa"
	full.button_pressed = GameSettings.fullscreen
	full.toggled.connect(func(on: bool) -> void:
		GameSettings.fullscreen = on
		GameSettings.apply_global()
		GameSettings.save())
	page.add_child(full)
	page.add_child(HudKit.section_label("Ir a"))
	var go := HBoxContainer.new()
	go.add_theme_constant_override("separation", 10)
	page.add_child(go)
	go.add_child(_button("Ciudad (Ctrl+F1)", _go_to.bind("res://scenes/main.tscn")))
	go.add_child(_button("Arena (Ctrl+F2)", _go_to.bind("res://scenes/arena.tscn")))
	go.add_child(_button("Sala de combate (Ctrl+F6)", _go_to.bind("res://scenes/combat_room.tscn")))
	go.add_child(_button("Pista de navegación (Ctrl+F7)", _go_to.bind("res://scenes/nav_course.tscn")))
	go.add_child(_button("Animaciones (Ctrl+F9)", _go_to.bind("res://scenes/anim_room.tscn")))
	var note := Label.new()
	note.text = "Reiniciar el mundo, empezar de cero y cambiar de escenario no están disponibles mientras estás conectado en red."
	note.modulate.a = 0.6
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	page.add_child(note)
	return page


func _go_to(scene: String) -> void:
	if NetworkManager.is_online() or get_tree().current_scene.scene_file_path == scene:
		return
	close()
	Engine.time_scale = 1.0
	get_tree().change_scene_to_file(scene)


## Fila "nombre — deslizador — valor". `display_scale` multiplica el valor mostrado (0-1 -> porcentaje).
func _slider_row(label: String, lo: float, hi: float, step: float, value: float, fmt: String, on_change: Callable,
		display_scale := 1.0) -> Control:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)
	var name_label := Label.new()
	name_label.text = label
	name_label.custom_minimum_size.x = 210
	row.add_child(name_label)
	var slider := HSlider.new()
	slider.min_value = lo
	slider.max_value = hi
	slider.step = step
	slider.value = value
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slider.custom_minimum_size = Vector2(300, 24)
	slider.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	row.add_child(slider)
	var value_label := Label.new()
	value_label.custom_minimum_size.x = 70
	value_label.text = fmt % (value * display_scale)
	row.add_child(value_label)
	slider.value_changed.connect(func(v: float) -> void:
		value_label.text = fmt % (v * display_scale)
		on_change.call(v))
	# Se guarda al soltar el deslizador, no en cada movimiento.
	slider.drag_ended.connect(func(_changed: bool) -> void: GameSettings.save())
	return row


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		if _root.visible:
			close()
		elif not player.ui_open:
			open()
		else:
			return  # otra ventana abierta (inventario): que la cierre ella
		get_viewport().set_input_as_handled()


func _process(_delta: float) -> void:
	if _root.visible:
		_fit_to_window()


## El menú crece con la ventana igual que el HUD (ver HudKit.ui_scale), sin pasarse de lo que cabe:
## la capa se escala y la raíz ocupa toda la ventana en esas unidades.
func _fit_to_window() -> void:
	var vp := _root.get_viewport_rect().size
	# Si alguna pestaña pide más que PANEL_SIZE, el panel mide eso: que igual entre en la ventana.
	var need := PANEL_SIZE.max(_panel.get_combined_minimum_size())
	var s := minf(HudKit.ui_scale(_root), minf(vp.x / (need.x + 20.0), vp.y / (need.y + 20.0)))
	scale = Vector2(s, s)
	_root.position = Vector2.ZERO
	_root.size = vp / s


func open() -> void:
	_fit_to_window()
	_root.visible = true
	var online := NetworkManager.is_online()
	_restart_button.disabled = online
	_reset_button.disabled = online
	for b in _character_buttons:
		b.disabled = online
	_refresh_character()
	player.ui_open = true
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func close() -> void:
	_root.visible = false
	player.ui_open = false
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _page(title: String, text: String) -> Control:
	var rt := RichTextLabel.new()
	rt.name = title
	rt.bbcode_enabled = true
	rt.text = text
	rt.add_theme_constant_override("table_h_separation", 18)
	rt.add_theme_constant_override("table_v_separation", 6)
	return rt


func _metals_page() -> Control:
	var lines := PackedStringArray()
	lines.append("Tocar la tecla: encender / apagar.   Doble toque y mantener: [b]avivar[/b] (al soltar vuelve a quemar).\n")
	lines.append("[table=3]")
	lines.append("[cell][b]Metal[/b][/cell][cell][b]Quemado[/b][/cell][cell][b]Avivado[/b][/cell]")
	for m in Allomancy.METALS:
		var info: Dictionary = Allomancy.METALS[m]
		var desc: Array = METAL_TEXT[m]
		lines.append("[cell][color=#%s][b]%s  %s[/b][/color][/cell][cell]%s[/cell][cell]%s[/cell]" % [
				(info["color"] as Color).to_html(false), OS.get_keycode_string(info["key"]), info["label"], desc[0], desc[1]])
	lines.append("[/table]")
	lines.append("\nLo único que contrarresta el atium es el atium: si los dos lo queman, se anulan.")
	lines.append("Los frascos (T) recargan todo menos el atium.")
	return _page("Metales", "\n".join(lines))


## Guía rápida: qué hace cada control según el metal que estés quemando. Sin metales ni monedas
## solo valen los movimientos básicos; el resto se desbloquea al encender el metal.
const GUIDE := """[color=#c7edff][b]EMPEZAR EN 4 PASOS[/b][/color]
[b]1.[/b] Encendé un metal con su tecla (F1 acero, F2 hierro, F3 peltre...), o clic en su icono con Tab sostenido. Tocar: encender o apagar. Doble toque y mantener: avivar.
[b]2.[/b] Mirá la mira: los puntos azules son metales que podés usar. Acero (F1) los empuja, hierro (F2) tira de ellos.
[b]3.[/b] Aprendé habilidades en el árbol ([b]K[/b]) y ponelas en una ranura (teclas 1 2 3 4 5 Q E F Z X C V, que podés cambiar). Mantené la tecla de «Tirón básico» o «Empuje básico» mirando un metal. El clic derecho tira una moneda; anclá con [b]Y[/b].
[b]4.[/b] Combiná: con acero y monedas, [b]Espacio + WASD[/b] te lanza por el aire.

[color=#c7edff][b]SIN METALES[/b][/color]
[b]Espacio, Espacio[/b] (en el aire): segundo salto, más alto y con empuje hacia donde pulsás. Uno por salto.
[b]Shift[/b]: rodar · en el aire: dash. [b]Clic izquierdo[/b]: atacar. [b]Rueda[/b]: cambiar de arma.

[color=#6b9bff][b]ACERO (F1)[/b][/color]  empuja metales
[b]Clic derecho[/b]: moneda fuerte hacia la mira (mantené para seguir empujándola). Apuntá abajo para frenar una caída.
Ranura «Empuje básico» (viene puesto en la tecla Q): empujar el metal que mirás (más pesado con cada punto en el poder). [b]Y[/b]: anclar el agarre. «Ráfaga de monedas» (necesita la Moneda de combate): lanza monedas en un abanico hacia adelante; con cada punto salen más y se abre, hasta cerrar el círculo.
[b]Espacio + WASD[/b]: salto de acero en arco hacia esa dirección (recarga 4 s; mientras tanto, salto común).
[b]Espacio, Espacio[/b]: salto de acero recto hacia arriba.

[color=#a0a8c0][b]HIERRO (F2)[/b][/color]  tira de metales
Ranura «Tirón básico» (viene puesto en la tecla E): tirar del metal que mirás (una moneda viene a vos y se guarda al tocarte). «Imán de monedas» (necesita el Tirón básico): atrae monedas dentro de un abanico hacia adelante; con cada punto atrae más y se abre, hasta atraer las de todo alrededor.
Con un solo metal encendido (acero o hierro), E y G hacen lo mismo.

[color=#f28c40][b]PELTRE (3)[/b][/color]  cuerpo reforzado
Más velocidad, daño y aguante. Con sus habilidades: embestida, martillazo, Último aliento y Furia (se asignan a una tecla en el árbol, K).
Avivarlo hasta agotarlo te deja 15 s lento y débil (arrastre de peltre).

[color=#fff2c8][b]ATIUM (4)[/b][/color]  esquivás solos los golpes y monedas de quien no lo quema.

[color=#d9604d][b]CINC (Z)[/b][/color] y [color=#8fbf9a][b]LATÓN (B)[/b][/color]  alomancia emocional sobre el que tenés en la mira. Cinc lo enardece (ataca más, recibe más); latón lo aplaca (deja de atacar). Los poderes del cinc (Ira, Pánico, Avaricia, Domar, Tormenta) se ponen en el árbol (K).
[color=#c77a4d][b]COBRE (X)[/b][/color]  te vuelve invisible al bronce e inmune a cinc y latón.
[color=#d9a65a][b]BRONCE (C)[/b][/color]  sentís a los alománticos que queman metales. [color=#d1dbb3][b]ESTAÑO (V)[/b][/color]  ves más lejos en la bruma y te recuperás antes de los golpes.

[color=#c7edff][b]TRUCOS[/b][/color]
[b]Tab[/b] (mantener) libera el ratón para clicar los iconos de los metales. [b]K[/b] árbol de habilidades. [b]N[/b] apaga todo. [b]T[/b] bebe un frasco. [b]I[/b] inventario."""

const CONTROLS := """[table=2]
[cell][color=#c7edff][b]MOVIMIENTO[/b][/color][/cell][cell][/cell]
[cell][b]W A S D[/b][/cell][cell]Moverse[/cell]
[cell][b]Espacio[/b][/cell][cell]Saltar[/cell]
[cell][b]Espacio + WASD[/b][/cell][cell]Con el acero encendido y monedas: salto de acero en esa dirección, en arco (unos 9 m). Recarga 4 s; mientras tanto, salto común[/cell]
[cell][b]Espacio, Espacio[/b][/cell][cell]Sin metales: segundo salto en el aire. Con acero y monedas: salto de acero recto hacia arriba[/cell]
[cell][b]Shift[/b][/cell][cell]Rodar · en el aire: dash · justo antes de aterrizar: amortigua la caída[/cell]
[cell][b]Contra un borde[/b][/cell][cell]Volando o cayendo contra un edificio te agarrás al borde si el choque no te haría más de 10 de daño. W o Espacio: subir · S o Shift: soltarte[/cell]
[cell][color=#c7edff][b]COMBATE[/b][/color][/cell][cell][/cell]
[cell][b]Clic izquierdo[/b][/cell][cell]Atacar con el arma elegida (con puños, desenvaina las dagas sola si las tenés) · seguido: combo · en el aire: golpe giratorio con salto extra[/cell]
[cell][b]Rueda del ratón[/b][/cell][cell]Cambiar de arma (puños, dagas, espada). Con acero o hierro encendidos y varios metales junto a la mira: elige a cuál agarrar[/cell]
[cell][color=#c7edff][b]METALES[/b][/color][/cell][cell][/cell]
[cell][b]F1 F2 F3 F4[/b][/cell][cell]Acero, hierro, peltre, atium (tocar: encender o apagar · doble toque y mantener: avivar)[/cell]
[cell][b]F5 F6 F7 F8 F9[/b][/cell][cell]Cinc, cobre, bronce, estaño, latón (igual que los anteriores)[/cell]
[cell][b]N[/b][/cell][cell]Apagar todos los metales[/cell]
[cell][b]Tab[/b] (mantener)[/cell][cell]Ratón libre para clicar los iconos de los metales (clic: encender o apagar · doble clic y mantener: avivar)[/cell]
[cell][b]Clic derecho[/b][/cell][cell]Lanza una moneda fuerte justo hacia la mira y la empuja con acero mientras mantengas el clic: pega con la moneda o, apuntando abajo, frena una caída[/cell]
[cell][b]1 2 3 4 5 Q E F Z X C V[/b][/cell][cell]Ranuras de habilidades (teclas reasignables en el árbol, K). Mantené la de un tirón o empuje; tocá la de una ráfaga o un imán. Donde hay algo que usar (puerta, armario), E abre en vez de activar la ranura[/cell]
[cell][b]K[/b][/cell][cell]Árbol de habilidades: poné puntos en los poderes (clic o +), ponelos en las ranuras y cambiá sus teclas[/cell]
[cell][b]Y[/b][/cell][cell]Anclar los agarres activos (siguen sin mantener la tecla; volver a tirar o empujar los suelta). En el aire, WASD dirige mucho más mientras tenés un agarre[/cell]
[cell][color=#c7edff][b]OBJETOS[/b][/color][/cell][cell][/cell]
[cell][b]M[/b][/cell][cell]Mapa de Luthadel con dónde estás (arriba a la derecha está siempre el minimapa)[/cell]
[cell][b]T[/b][/cell][cell]Beber un frasco[/cell]
[cell][b]Alt[/b][/cell][cell]Agacharse o pararse[/cell]
[cell][b]H[/b][/cell][cell]Capucha[/cell]
[cell][b]I[/b][/cell][cell]Inventario: capa, ropa, botas, dagas, espada y frascos. Doble clic para equipar o quitar[/cell]
[cell][color=#c7edff][b]JUEGO[/b][/color][/cell][cell][/cell]
[cell][b]Esc[/b][/cell][cell]Este menú[/cell]
[cell][b]P[/b][/cell][cell]Elegir personaje: color del traje y la capucha (negro, blanco, rojo o azul)[/cell]
[cell][b]Contra un borde[/b][/cell][cell]Volando o cayendo contra un edificio te agarrás al borde si el choque no te haría más de 10 de daño. W o Espacio: subir · S o Shift: soltarte[/cell]
[cell][b]Ctrl+F1 / Ctrl+F2[/b][/cell][cell]Ciudad / arena[/cell]
[cell][b]Ctrl+F6 / Ctrl+F7[/b][/cell][cell]Sala de combate / pista de navegación. Retroceso: repetir · en la sala, Av Pág / Re Pág: cambiar de oleada[/cell]
[cell][b]Ctrl+F3 F4 F5[/b][/cell][cell]Día/noche · clima · niebla[/cell]
[/table]"""

const COMBAT := """[b]Combos[/b] (clic izquierdo seguido, a tiempo):
  Puños: directo, patada, remate.
  Dagas: cuatro golpes distintos; el cuarto es un tajo doble más fuerte que empuja lejos.
  Espada: dos tajos y un remate fuerte que empuja lejos.
  El remate va con una estocada hacia delante.

[b]Golpe aéreo[/b]: clic izquierdo en el aire. Un tajo giratorio que pega alrededor tuyo y te da un salto extra (uno por salto).

[b]Dash[/b]: Shift en el aire, uno por salto.

[b]Peltre[/b]: más daño, empuje y velocidad de golpe. Avivado hasta agotarlo: arrastre de peltre (15 s lento y débil).

[b]Atium[/b]: esquivás solo los golpes y monedas de quien no lo quema, y tus golpes llegan aunque se mueva.

[b]Bolsa de monedas[/b]: los alománticos enemigos te empujan y tiran a través de ella. Soltala (B) para que no puedan; volvé a pasar por encima o pulsá B cerca para recogerla. Con hierro podés traerla de lejos.

[b]Equipo y metal[/b]: la cota de malla, las botas con clavos, las armas de acero y los frascos con tapón de metal cuentan como metal: con cualquiera puesto te pueden empujar. Las monedas del monedero también cuentan como metal. Los alománticos derrotados a veces sueltan objetos.

[b]Alomancia emocional enemiga[/b]: el Aplacador (latón) no te deja avivar; el Encendedor (cinc) te hace pegar más pero recibir más. El cobre (X) te protege de los dos."""

## Quemado / avivado de cada metal (resumen de docs/METALES.md).
const METAL_TEXT := {
	&"steel": ["Empuja metales hasta 40 m", "Doble de fuerza y +50 % de alcance; monedas como balas"],
	&"iron": ["Tira de metales hasta 40 m", "Doble de fuerza y más alcance"],
	&"pewter": ["1,6× velocidad, 1,3× salto, +75 % daño, aguantás caídas de ~20 m", "2,2× velocidad, doble de daño; si se agota avivando: arrastre"],
	&"atium": ["Ves el futuro: esquivás todo, tus monedas no fallan y tus golpes no se bloquean (45 % crítico)",
			"Más críticos (70 %) y estela Sandevistan"],
	&"zinc": ["Enardece al de la mira: ataca más pero recibe más", "Cono: frenesí, los alománticos atacan a los suyos"],
	&"copper": ["Nube: el bronce no te detecta; inmune a cinc y latón", "Nube del doble de radio"],
	&"bronze": ["Sentís a los alománticos que queman metales", "Más alcance"],
	&"tin": ["Ves más lejos en la bruma; te recuperás antes de los golpes", "Casi a través de la bruma; un relámpago te encandila"],
	&"brass": ["Aplaca al de la mira: deja de atacar", "Cono; un enemigo con poca vida se rinde"],
}
