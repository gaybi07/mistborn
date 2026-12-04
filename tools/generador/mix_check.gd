extends SceneTree
## Prueba del generador (G32): el catálogo cumple las reglas, cada mezcla posible (de 2 a 4 metales, de 10 en 10,
## atium hasta 30 %) sugiere algo, cada receta se sugiere a sí misma primero, y los requisitos y la apertura se
## calculan bien. Sin escena ni guardado:  Godot --headless --path . -s tools/generador/mix_check.gd
## Sale con código 1 si falla algo.

var _fails := 0


func _expect(ok: bool, what: String) -> void:
	if not ok:
		_fails += 1
		print("FALLA: ", what)


func _initialize() -> void:
	var metals: Array = Allomancy.METALS.keys()
	# Catálogo.
	var ids := {}
	for s: Dictionary in MixCatalog.SKILLS:
		_expect(SkillMixer.mix_error(s["recipe"]) == "", "%s: %s" % [s["name"], SkillMixer.mix_error(s["recipe"])])
		_expect(not ids.has(s["id"]), "id repetido %s" % s["id"])
		_expect(s["kind"] in SkillMixer.KINDS, "%s: tipo %s" % [s["name"], s["kind"]])
		ids[s["id"]] = true
		var self_first: Array[Dictionary] = SkillMixer.suggest(s["recipe"])
		_expect(self_first[0]["distance"] == 0, "%s no sale primera con su propia receta" % s["name"])
	# Todas las mezclas.
	var total := 0
	var few := 0
	for n in range(SkillMixer.MIN_METALS, SkillMixer.MAX_METALS + 1):
		for combo in _combos(metals, n):
			for split in _splits(n, 100):
				var mix := {}
				for i in n:
					mix[combo[i]] = split[i]
				if mix.get(&"atium", 0) > SkillMixer.ATIUM_MAX:
					continue
				total += 1
				var s := SkillMixer.suggest(mix)
				_expect(not s.is_empty(), "%s no sugiere nada" % mix)
				if s.size() < 3:
					few += 1
	print("mix_check: %d habilidades, %d mezclas posibles, %d con menos de 3 sugeridas" % [MixCatalog.SKILLS.size(), total, few])
	# Errores de mezcla.
	_expect(SkillMixer.mix_error({&"iron": 100}) != "", "un solo metal no es mezcla")
	_expect(SkillMixer.mix_error({&"iron": 55, &"zinc": 45}) != "", "de 10 en 10")
	_expect(SkillMixer.mix_error({&"iron": 60, &"atium": 40}) != "", "atium hasta 30")
	_expect(SkillMixer.mix_error({&"iron": 50, &"zinc": 40}) != "", "tiene que sumar 100")
	# Sugerencia y movidas del ejemplo del documento.
	var ex := {&"iron": 20, &"zinc": 10, &"copper": 70}
	var sug := SkillMixer.suggest(ex)
	_expect(sug.size() == 4, "el ejemplo sugiere 4 (sugiere %d)" % sug.size())
	var mv := SkillMixer.moves(ex, {&"iron": 40, &"copper": 60})
	_expect(mv == PackedStringArray(["hierro 20 → 40 %", "sacá el cinc", "cobre 70 → 60 %"]), "movidas: %s" % mv)
	# Requisitos, costo y apertura (en memoria; se devuelve todo).
	var levels := Progression.skill_levels.duplicate()
	var lvl := Progression.level
	_expect(SkillMixer.requirements(ex) == {&"iron": 2, &"zinc": 1, &"copper": 7}, "requisitos del ejemplo")
	_expect(SkillMixer.cost({&"iron": 50, &"zinc": 50}) == 2 and SkillMixer.cost({&"steel": 70, &"atium": 30}) == 3, "costo")
	Progression.level = 19
	_expect(not SkillMixer.unlocked(), "cerrado antes del nivel 20")
	Progression.level = 20
	Progression.skill_levels = {}
	var given := 0
	for s: Dictionary in SkillTree.SKILLS:  # dos puntos en el primer poder de 7 metales
		if given < SkillMixer.UNLOCK_METALS and Progression.skill_level(s["id"]) == 0 and Progression.metal_level(s["metal"]) == 0 \
				and SkillTree.parents(s["id"]).is_empty():
			Progression.skill_levels[s["id"]] = SkillMixer.UNLOCK_METAL_LEVEL
			given += 1
	_expect(SkillMixer.unlocked(), "abierto con nivel 20 y nivel 2 en 7 metales: %s" % SkillMixer.unlock_missing())
	_expect(SkillMixer.missing({&"steel": 50, &"pewter": 50}).size() > 0, "a 50/50 le faltan niveles")
	Progression.skill_levels = levels
	Progression.level = lvl
	print("mix_check: ", "OK" if _fails == 0 else "%d fallas" % _fails)
	quit(1 if _fails > 0 else 0)


func _combos(items: Array, n: int, start := 0) -> Array:
	if n == 0:
		return [[]]
	var out := []
	for i in range(start, items.size()):
		for rest in _combos(items, n - 1, i + 1):
			out.append([items[i]] + rest)
	return out


func _splits(n: int, total: int) -> Array:
	if n == 1:
		return [[total]]
	var out := []
	for v in range(SkillMixer.STEP, total - SkillMixer.STEP * (n - 1) + 1, SkillMixer.STEP):
		for rest in _splits(n - 1, total - v):
			out.append([v] + rest)
	return out
