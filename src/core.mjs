// Shared by the browser, Node CLI and MCP server. No IO or inference.
export const limits = { brief: 3600, answers: 12, answer: 700, aiBrief: 1800 };
const sentenceSegmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

const patterns = [
  ['communication', 'Communication',
    /\b(communication|language access|translat\w*|interpret\w*|explain\w*|listening)\b/i,
    /\b(translat\w*|interpret\w*|explain\w*|clarifi\w*|summari[sz]\w*|listen\w*|showed\b.{0,36}\bhow)\b/i],
  ['leadership', 'Leadership',
    /\b(leadership|lead\b.{0,30}\b(team|group)|taking (the )?lead)\b/i,
    /\b(coordinat\w*|delegat\w*|assigned|trained|led|organized|organised|made a schedule|set up a (system|plan))\b/i],
  ['initiative', 'Initiative',
    /\b(initiative|resourcefulness|self-directed|took the first step)\b/i,
    /\b(started|created|made|built|proposed|noticed|set up|taught myself|introduced)\b/i],
  ['resilience', 'Resilience',
    /\b(resilience|perseverance|persistence|adversity|overcom\w*|setback\w*|obstacles?)\b/i,
    /\b(kept (trying|practicing|going|working)|tried again|after .{1,65} failed|found another way|stuck with|changed my approach)\b/i],
  ['problem-solving', 'Problem-solving',
    /\b(problem[ -]solving|creative solutions|solv\w* (a )?problem|adaptability)\b/i,
    /\b(figured out|fixed|worked around|compared|tested|tracked|spreadsheet|redesigned|changed my approach)\b/i],
  ['service', 'Service',
    /\b(community (service|contribution|involvement|impact)|volunteer\w*|helping others|service\b.{0,20}\b(others|community))\b/i,
    /\b(volunteer\w*|tutor\w*|helped|delivered|shared|showed .{1,36} how)\b/i],
  ['responsibility', 'Responsibility',
    /\b(responsibilit\w*|reliability|dependability|caregiving|follow[ -]through)\b/i,
    /\b(cared for|picked up|looked after|babys[ia]t\w*|checked in|every (week|day|morning|afternoon)|each (day|week)|kept track|took care of)\b/i],
  ['teamwork', 'Teamwork',
    /\b(teamwork|collaboration|work\w* (well )?with others)\b/i,
    /\b(worked with|together|split the|took turns|paired up|shared|coordinated)\b/i],
  ['organization', 'Organization',
    /\b(time management|organization|organisation|planning|budgeting)\b/i,
    /\b(budget\w*|calendar|schedule\w*|spreadsheet|checklist|planned|tracked|reminders?)\b/i],
];

export function validateInput(input) {
  if (!input || typeof input.brief !== 'string' || !input.brief.trim() || input.brief.length > limits.brief) {
    throw new Error(`Provide a scholarship brief of 1–${limits.brief} characters.`);
  }
  if (!Array.isArray(input.answers) || !input.answers.length || input.answers.length > limits.answers ||
      input.answers.some(answer => typeof answer !== 'string' || answer.length > limits.answer) ||
      !input.answers.some(answer => answer.trim())) {
    throw new Error(`Provide 1–${limits.answers} story notes of up to ${limits.answer} characters each, with at least one nonempty note.`);
  }
}

function segments(text) {
  return text.split(/\r?\n/).flatMap(line =>
    [...sentenceSegmenter.segment(line)].map(part => part.segment.trim()).filter(Boolean));
}

// Prefer explicit headings or evaluation phrases. Fall back to standalone labels
// and short lists. Requirements such as citizenship and income are out of scope.
export function extractCriteria(brief) {
  const lines = brief.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const heading = /^(?:review|evaluation|selection|assessment|judging)?\s*(?:criteria|rubric|priorities|evaluation)(?:\s*[:–-]\s*|$)/i;
  const boundary = /^(?:eligibility|deadline|how to apply|application materials|award|submission|requirements)\b/i;
  const best = new Map();
  let inCriteria = false;
  for (const line of lines) {
    const explicit = heading.test(line);
    if (boundary.test(line)) inCriteria = false;
    if (explicit) inCriteria = true;
    for (const sentence of segments(line)) {
      const review = /\b(reviewers?|judges?|we (look for|value|consider|assess)|evaluated|assessed|scored|rated|judged|show us|demonstrate|criteria)\b/i.test(sentence);
      const label = sentence.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '');
      const standalone = !/[.!?]/.test(label) && label.length <= 110 && !boundary.test(label)
        && !/\b(required|eligible|applicants must|ineligible|not|unnecessary|optional|no)\b/i.test(label);
      const rank = Number(explicit || inCriteria || review) + 1;
      if (rank === 1 && !standalone) continue;
      for (const [id, name, rubric] of patterns) {
        if (boundary.test(label) || !rubric.test(label) || /\b(?:not|never|no)\b.{0,18}$/i.test(label.slice(0, label.search(rubric))) ||
            /\b(?:is|are) not (?:required|considered|evaluated|assessed)\b/i.test(label)) continue;
        if ((best.get(id)?.rank ?? 0) < rank) best.set(id, { id, label: name, quote: sentence, rank });
      }
    }
  }
  return [...best.values()].map(({ id, label, quote }) => ({ id, label, quote }));
}

function excludesEvidence(quote) {
  return /\b(?:never|didn['’]t|do(?:es)?n['’]t|did not|cannot|couldn['’]t|could not|haven['’]t|have not|wasn['’]t|not|no|if|would like|hope to|want to|plan to|might|could)\b/i.test(quote)
    || /\?$/.test(quote);
}

function outlineLine(match, source, role) {
  const action = { open: 'Open with this detail for', develop: 'Develop the example for', reflect: 'Reflect on what this detail shows about' }[role];
  return { role, criterionId: match.id, text: `${action} ${match.label.toLowerCase()}.`, source };
}

export function analyze(input) {
  validateInput(input);
  const sources = input.answers.flatMap((answer, i) => segments(answer).map((quote, j) =>
    ({ id: `A${i + 1}.${j + 1}`, answer: i + 1, quote })));
  const mapping = extractCriteria(input.brief).map(item => {
    const pattern = patterns.find(([id]) => id === item.id)[3];
    const evidence = sources.filter(source => !excludesEvidence(source.quote) && pattern.test(source.quote));
    return { ...item, evidence, status: evidence.length ? 'possible-match' : 'needs-evidence' };
  });
  const usedSources = new Set();
  const roles = ['open', 'develop', 'reflect'];
  const outline = [];
  for (const match of mapping) {
    const source = match.evidence.find(item => !usedSources.has(item.id));
    if (!source) continue;
    outline.push(outlineLine(match, source, roles[outline.length]));
    usedSources.add(source.id);
    if (outline.length === roles.length) break;
  }
  return { sources, mapping, outline };
}

export function applyPlan(result, plan) {
  if (!Array.isArray(plan?.order) || plan.order.length !== result.outline.length || !plan.order.length) {
    throw new Error('The model did not return a complete plan.');
  }
  const usedCriteria = new Set();
  const usedSources = new Set();
  const roles = ['open', 'develop', 'reflect'];
  const outline = plan.order.map((item, index) => {
    const match = result.mapping.find(entry => entry.id === item?.criterion);
    const source = match?.evidence.find(entry => entry.id === item?.source);
    if (!source || usedCriteria.has(match.id) || usedSources.has(source.id)) {
      throw new Error('The model selected an unsupported or repeated quote.');
    }
    usedCriteria.add(match.id);
    usedSources.add(source.id);
    return outlineLine(match, source, roles[index]);
  });
  return { ...result, outline };
}
