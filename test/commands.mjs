// Prints the exact steps the site would show for two very small real models, so GitHub Actions can run them.
import { createHub } from '../public/lib/hf.js';
import { read } from '../public/lib/match.js';
import { modelNeeds } from '../public/lib/hardware.js';
import { waysToRun } from '../public/lib/run.js';

const hub = createHub();
const [id, name] = process.argv.slice(2);
const m = await hub.details(id);
const details = await read(m, hub);
const { file } = modelNeeds({ ...m, details }, true, { ram: '16', gpu: 'none' });
const way = waysToRun({ ...m, details, info: details.info }, file).find((w) => w.name === name);
if (!way) throw new Error(`No ${name} steps for ${id}`);
console.log(way.code);
