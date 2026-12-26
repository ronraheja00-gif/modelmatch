// Faults we saw ourselves when GitHub ran the steps for these models. Remove one when a newer version of the model works.
export const PROBLEMS = {
  // 26 December 2026: "classifier.weight MISSING", and all eight emotions scored between 0.118 and 0.130 for speech.
  'ehcalabres/wav2vec2-lg-xlsr-en-speech-emotion-recognition': 'When we ran it, part of the model did not load, so its answers were close to random.',
};
