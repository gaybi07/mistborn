// Todos los chequeos sin pantalla, en orden (npm run check: primero arma dist/). Sale con 1 si alguno falla.
import { screens } from './screens.mjs';
import { perf } from './perf.mjs';
import { gaps } from './gaps.mjs';
import { structureCheck } from './structure-check.mjs';
import { groundCheck } from './ground-check.mjs';
import { weatherCost } from './weather-cost.mjs';

let ok = true;
for (const [name, run] of [['suelo', groundCheck], ['screens', screens], ['perf', perf], ['gaps', gaps], ['estructuras', structureCheck], ['clima', weatherCost]]) {
  const passed = await run();
  console.log(`${passed ? 'OK   ' : 'FALLA'} ${name}`);
  ok &&= passed;
}
process.exit(ok ? 0 : 1);
