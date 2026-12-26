// Prints a set of questions as JSON for the Python tests. Usage: node evals/questions-json.mjs search|sorting
import { SEARCH } from '../public/evals/search.js';
import { SORTING } from '../public/evals/sorting.js';
console.log(JSON.stringify({ search: SEARCH, sorting: SORTING }[process.argv[2]]));
