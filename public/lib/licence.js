// Plain-language reading of licence ids. This is a guide, not legal advice.
const YES = { 'apache-2.0': 'Apache 2.0', mit: 'MIT', 'bsd-3-clause': 'BSD 3-Clause', 'bsd-2-clause': 'BSD 2-Clause', 'bsd': 'BSD',
  isc: 'ISC', unlicense: 'Unlicense', 'cc0-1.0': 'CC0 1.0', 'cc-by-4.0': 'CC BY 4.0', 'cc-by-3.0': 'CC BY 3.0',
  'cdla-permissive-2.0': 'CDLA Permissive 2.0' };
const RANK = { no: 3, unknown: 2, conditional: 1, yes: 0 };

function classifyOne(id, name) {
  if (!id || id === 'unknown') return { status: 'unknown', name: 'Unknown', summary: 'No licence is stated. Ask the author before you use it.' };
  if (id === 'other') {
    const no = /non-?commercial|(^|-)nc(-|$)/i.test(name ?? '');
    return { status: no ? 'no' : 'unknown', name: name ? `Custom: ${name}` : 'Custom, not named',
      summary: no ? 'Its name says non-commercial.' : 'Commercial terms unknown. Read the custom licence on the model page.' };
  }
  if (Object.hasOwn(YES, id)) return { status: 'yes', name: YES[id], summary: 'Allows commercial use. Keep the required notices.' };
  if (/(^|-)nc(-|$)|non-?commercial|^apple-amlr$|^intel-research$/.test(id)) return { status: 'no', name: id, summary: 'Does not allow commercial use.' };
  if (/^(llama|gemma)/.test(id)) return { status: 'conditional', name: id, summary: 'Commercial use is allowed with conditions, including a list of banned uses.' };
  if (/openrail|-rail/.test(id)) return { status: 'conditional', name: id, summary: 'Commercial use is generally allowed, but some uses are banned.' };
  if (/^(a|l)?gpl|^mpl|^cc-by-sa/.test(id)) return { status: 'conditional', name: id, summary: 'Commercial use is allowed, but shared changes may need the same licence.' };
  return { status: 'unknown', name: id, summary: 'ModelMatch does not know these terms. Read the licence before you use it.' };
}

export function classifyLicence(model) {
  const card = model.cardData ?? {};
  let ids = [card.license].flat().filter((x) => typeof x === 'string' && x);
  if (!ids.length) ids = (model.tags ?? []).filter((t) => t.startsWith('license:')).map((t) => t.slice(8));
  if (!ids.length) ids = [''];
  const name = typeof card.license_name === 'string' ? card.license_name : undefined;
  // With several licences, report the most restrictive one.
  return ids.map((id) => classifyOne(id.toLowerCase(), name)).sort((a, b) => RANK[b.status] - RANK[a.status])[0];
}
