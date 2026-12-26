// Used by both the Node server and the Cloudflare Worker.
import { recommend } from './recommend.js';
import { taskById } from '../public/lib/tasks.js';

const CHOICES = {
  budget: ['free', 'small', 'flexible'], ram: ['8', '16', '24', '32', '64', 'unknown'],
  gpu: ['none', 'apple', 'nvidia-4', 'nvidia-6', 'nvidia-8', 'nvidia-12', 'nvidia-16', 'nvidia-24', 'unknown'],
  privacy: ['device', 'any'], commercial: ['yes', 'no', 'unsure'],
};

export function validate(body) {
  if (!body || typeof body !== 'object') return { error: 'Send your answers as JSON.' };
  const clean = {};
  for (const [key, max] of [['field', 80], ['goal', 300]]) {
    const value = typeof body[key] === 'string' ? body[key].trim() : '';
    if (!value) return { error: `Enter your ${key}.` };
    if (value.length > max) return { error: `Keep your ${key} under ${max} characters.` };
    clean[key] = value;
  }
  for (const [key, allowed] of Object.entries(CHOICES)) {
    if (!allowed.includes(body[key])) return { error: `Choose an option for ${key}.` };
    clean[key] = body[key];
  }
  if (body.task) {
    if (!taskById(body.task)) return { error: 'Choose a task from the list.' };
    clean.task = body.task;
  }
  return { answers: clean };
}

export async function answer(body, hub, demo = false) {
  const { error, answers } = validate(body);
  if (error) return { status: 400, data: { error } };
  let found;
  try { found = await hub.search(answers); } catch (e) {
    console.error('Hugging Face search failed:', e.message);
    return { status: 502, data: { error: 'Hugging Face could not be reached, so there are no results to show. Your answers are still here. Try again in a minute.' } };
  }
  return { status: 200, data: { ...recommend(answers, found.models), partial: found.partial, demo } };
}
