// Prints the exact steps the site would show for small real models, so GitHub Actions can run them.
import { createHub } from '../public/lib/hf.js';
import { read } from '../public/lib/match.js';
import { modelNeeds } from '../public/lib/hardware.js';
import { waysToRun } from '../public/lib/run.js';
import { CHAT } from '../public/lib/tasks.js';

const hub = createHub();
// The third word is "picture" when the goal is about pictures, a language that is spoken, "Hindi into English", or "to hi" for the language to translate to.
const [id, name, about] = process.argv.slice(2);
const goal = about === 'picture' ? { sees: true } : about?.startsWith('to ') ? { to: about.slice(3) } : about === 'Hindi into English' ? { language: 'Hindi', code: 'hi', toEnglish: true } : { language: about || null, code: { English: 'en', Hindi: 'hi' }[about] };
// Many jobs start together, and Hugging Face then asks some to wait.
let m = null;
for (let i = 0; !m; i += 1) {
  try { m = await hub.details(id); } catch (e) { if (e.status !== 429 || i === 4) throw e; await new Promise((r) => { setTimeout(r, 20000 * (i + 1)); }); }
}
const details = await read(m, hub);
const { file } = modelNeeds({ ...m, details }, CHAT.includes(m.pipeline_tag), { ram: '16', gpu: 'none' });
const way = waysToRun({ ...m, details, info: details.info }, file, goal).find((w) => w.name === name);
if (!way) throw new Error(`No ${name} steps for ${id}`);
// "install" prints what the site says to install, so that is tested too.
console.log(process.env.INSTALL ? way.setup : way.code);
