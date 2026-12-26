// Where models come from. `npm run demo` swaps this file for invented models.
import { createHub } from './hf.js';

export const hub = createHub();
export const demo = false;
