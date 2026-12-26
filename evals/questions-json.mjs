// Prints a set of questions as JSON for the Python tests. Usage: node evals/questions-json.mjs search|sorting|translation
import { SEARCH } from '../public/evals/search.js';
import { SORTING } from '../public/evals/sorting.js';
import { TRANSLATION } from '../public/evals/translation.js';
console.log(JSON.stringify({ search: SEARCH, sorting: SORTING, translation: TRANSLATION }[process.argv[2]]));
