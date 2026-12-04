class_name SkillMixer
## Generador de habilidades por mezcla de metales (G32; reglas en docs/generador-de-habilidades.md, catálogo en
## MixCatalog). Una mezcla es un Dictionary metal -> porcentaje (de 2 a 4 metales, de 10 en 10, que suman 100).
## Dos búsquedas: de una mezcla a sus sugeridas (suggest) y de una habilidad a su receta y lo que te falta (missing).

const MIN_METALS := 2
const MAX_METALS := 4
const STEP := 10
const ATIUM_MAX := 30
## Cada PERCENT_PER_LEVEL % de un metal en la receta pide un nivel de ese metal (Progression.metal_level).
const PERCENT_PER_LEVEL := 10
## Se abre con este nivel de jugador y UNLOCK_METAL_LEVEL o más en UNLOCK_METALS metales.
const UNLOCK_PLAYER_LEVEL := 20
const UNLOCK_METALS := 7
const UNLOCK_METAL_LEVEL := 2
const SUGGESTIONS := 4
const KINDS := ["A", "P", "Bf", "Db"]


static func find(id: StringName) -> Dictionary:
	for s: Dictionary in MixCatalog.SKILLS:
		if s["id"] == id:
			return s
	return {}


## "" si la mezcla sirve; si no, por qué.
static func mix_error(mix: Dictionary) -> String:
	if mix.size() < MIN_METALS or mix.size() > MAX_METALS:
		return "Elegí de %d a %d metales." % [MIN_METALS, MAX_METALS]
	var total := 0
	for metal: StringName in mix:
		var pct: int = mix[metal]
		if not Allomancy.METALS.has(metal):
			return "%s no es un metal." % metal
		if pct < STEP or pct % STEP != 0:
			return "Los porcentajes van de %d en %d." % [STEP, STEP]
		if metal == &"atium" and pct > ATIUM_MAX:
			return "El atium va hasta %d %%." % ATIUM_MAX
		total += pct
	if total != 100:
		return "Suma %d %%: tiene que sumar 100." % total
	return ""


## Diferencia entre una mezcla y una receta: suma de las diferencias de porcentaje, metal por metal (0 = exacta).
static func distance(mix: Dictionary, recipe: Dictionary) -> int:
	var d := 0
	for metal: StringName in Allomancy.METALS:
		d += absi(int(mix.get(metal, 0)) - int(recipe.get(metal, 0)))
	return d


## Hasta `count` habilidades para una mezcla: las que usan solo sus metales, de la más parecida a la menos, primero la
## más parecida de cada tipo (para que no salgan todas iguales). Cada una: {"skill", "distance"}.
static func suggest(mix: Dictionary, count := SUGGESTIONS) -> Array[Dictionary]:
	var cands: Array[Dictionary] = []
	for s: Dictionary in MixCatalog.SKILLS:
		if (s["recipe"] as Dictionary).keys().all(func(m: StringName) -> bool: return mix.has(m)):
			cands.append({"skill": s, "distance": distance(mix, s["recipe"])})
	cands.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["distance"] < b["distance"])
	var out: Array[Dictionary] = []
	for kind: String in KINDS:
		for c in cands:
			if c["skill"]["kind"] == kind:
				out.append(c)
				break
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["distance"] < b["distance"])
	out = out.slice(0, count)
	for c in cands:
		if out.size() >= count:
			break
		if not out.has(c):
			out.append(c)
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["distance"] < b["distance"])
	return out


## Qué mover de la mezcla para llegar a la receta, en texto ("cobre 70 → 80 %", "sacá el cinc").
static func moves(mix: Dictionary, recipe: Dictionary) -> PackedStringArray:
	var out := PackedStringArray()
	for metal: StringName in Allomancy.METALS:
		var a: int = mix.get(metal, 0)
		var b: int = recipe.get(metal, 0)
		var label := String(Allomancy.METALS[metal]["label"]).to_lower()
		if a == b:
			continue
		out.append("sacá el %s" % label if b == 0 else "%s %d → %d %%" % [label, a, b])
	return out


## Nivel de cada metal que pide una receta.
static func requirements(recipe: Dictionary) -> Dictionary:
	var out := {}
	for metal: StringName in recipe:
		out[metal] = int(recipe[metal]) / PERCENT_PER_LEVEL
	return out


## Lo que te falta para una receta: metal -> niveles que faltan (vacío = la podés aprender).
static func missing(recipe: Dictionary) -> Dictionary:
	var out := {}
	var need := requirements(recipe)
	for metal: StringName in need:
		var lack: int = need[metal] - Progression.metal_level(metal)
		if lack > 0:
			out[metal] = lack
	return out


## Puntos que cuesta cada nivel: 2 con dos metales, 3 con tres, 4 con cuatro, uno más con atium.
static func cost(recipe: Dictionary) -> int:
	return recipe.size() + (1 if recipe.has(&"atium") else 0)


## Si el generador ya se abrió (nivel del jugador y metales con nivel suficiente).
static func unlocked() -> bool:
	return unlock_missing() == ""


## "" si está abierto; si no, qué falta.
static func unlock_missing() -> String:
	if Progression.level < UNLOCK_PLAYER_LEVEL:
		return "Se abre en el nivel %d." % UNLOCK_PLAYER_LEVEL
	var ready := 0
	for metal: StringName in Allomancy.METALS:
		if Progression.metal_level(metal) >= UNLOCK_METAL_LEVEL:
			ready += 1
	if ready < UNLOCK_METALS:
		return "Necesitás nivel %d o más en %d metales (tenés %d)." % [UNLOCK_METAL_LEVEL, UNLOCK_METALS, ready]
	return ""
