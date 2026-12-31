// Usage: node pipeline/validate.mjs <batch> <stage>
import { plan, problems, STAGES } from './lib.mjs';
const [id, stage] = process.argv.slice(2);
const batch = plan().batches.find(b => b.id === id);
if (!batch || !STAGES.includes(stage)) { console.error('Usage: node pipeline/validate.mjs <batch> <' + STAGES.join('|') + '>'); process.exit(1); }
const list = problems(batch, stage);
console.log(list.length ? list.join('\n') : `${id} ${stage}: OK`);
process.exit(list.length ? 1 : 0);
