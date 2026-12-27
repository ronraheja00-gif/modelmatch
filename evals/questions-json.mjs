// Prints a set of questions as JSON for the Python tests. Usage: node evals/questions-json.mjs search|sorting|translation|speech|names|forecast
import { SEARCH } from '../public/evals/search.js';
import { SORTING } from '../public/evals/sorting.js';
import { NAMES } from '../public/evals/names.js';
import { FORECAST } from '../public/evals/forecast.js';
import { TRANSLATION } from '../public/evals/translation.js';
import { SPEECH } from '../public/evals/speech.js';
console.log(JSON.stringify({ search: SEARCH, sorting: SORTING, translation: TRANSLATION, speech: SPEECH, names: NAMES, forecast: FORECAST }[process.argv[2]]));
