# De dónde viene

`builder.ts` y `materials.ts` son copia sin cambios, y `structure.ts` una versión recortada y adaptada, de
`src/physics/` de **Small Magic** (patch.gg/games/blendi/small-magic, commit `ff3c5b4`), que a su vez lo trae de
**Timberfall**, el juego de demolición de Patch. Su `LICENCE-NOTES.md` dice de esa carpeta: "How things are built to
break | `src/physics/` | Patch's destruction block, MIT". Los archivos no traen cabecera de licencia propia.

Cambios en `structure.ts`:

- Las piezas se describen con z arriba, como en el original, y se pasan a y arriba al meterlas en el mundo: la
  posición `(x, y, z)` va a `(x, z, -y)` y la rotación se multiplica por un giro de -90° en x. Las anclas y el giro
  que mantiene cada soldadura quedan iguales, porque son relativos a cada pieza.
- La gravedad y el empujón de `wake` van en -y.
- El buffer de uniones se busca en `solver.storage.jointBuffer` (three-avbd lo movió ahí después del commit que usa
  Small Magic).
- Se sacó lo del rebobinado del tiempo (`keep`, `recall`, `renew`, `remake`, `reweld`, `holdAbout`, `rearm`,
  `remakeAll`). Si el atium lo necesita (W39), se trae.
