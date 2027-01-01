import './styles.css';
import { analyze, applyPlan, extractCriteria, limits } from './core.mjs';
import { example, scholarships } from './samples.mjs';
import { fallbackQuestions, modelId, planRequest, questionsRequest, readQuestions } from './prompts.mjs';
import storedSample from './sample-generated.json';
import { Coach } from './coach';

type Analysis = ReturnType<typeof analyze>;
type Source = Analysis['sources'][number];
type Fixture = { modelId: string; questions: string[]; plan: { order: { criterion: string; source: string }[] } };
const fixture = storedSample as Fixture | null;
const scholarshipId = scholarships[0].id;
const select = get<HTMLSelectElement>('brief-select');
const brief = get<HTMLTextAreaElement>('brief');
const enable = get<HTMLButtonElement>('enable');
const removeModel = get<HTMLButtonElement>('remove-model');
const ask = get<HTMLButtonElement>('ask');
const build = get<HTMLButtonElement>('build');
const tryExample = get<HTMLButtonElement>('try-example');
const exampleResults = get<HTMLAnchorElement>('example-results');
const evidence = get('evidence');
const deviceNote = get('device-note');
const formMessage = get('form-message');

let coach: Coach | undefined;
let modelState: 'off' | 'loading' | 'ready' | 'removing' = 'off';
let modelRequested = false;
let job: 'questions' | 'outline' | null = null;
let version = 0;
let loadVersion = 0;
let isSample = false;
let aiQuestionsFrom: string | null = null;
const answers: HTMLTextAreaElement[] = [];

function get<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text?: string, css?: string) {
  const child = document.createElement(tag);
  if (text) child.textContent = text;
  if (css) child.className = css;
  parent.append(child);
  return child;
}

function announce(message: string) {
  get('announcement').textContent = message;
}

function addSource(parent: HTMLElement, source: Source) {
  const quote = add(parent, 'blockquote', `“${source.quote}”`, 'matched-quote');
  add(quote, 'cite', `Answer ${source.answer} · ${source.id}`, 'source-ref');
}

for (const item of scholarships) select.add(new Option(`${item.name} (sample)`, item.id), select.length - 1);
const questions = get('questions');
const questionLabels: HTMLSpanElement[] = [];
for (let i = 0; i < 3; i += 1) {
  const box = add(questions, 'div', undefined, 'question');
  const label = add(box, 'label');
  label.htmlFor = `answer-${i + 1}`;
  add(label, 'span', `Q${i + 1}`);
  const prompt = add(label, 'span', fallbackQuestions[i]);
  // Only the question number uses the compact label styling.
  prompt.className = 'question-text';
  questionLabels.push(prompt);
  const answer = add(box, 'textarea');
  answer.id = label.htmlFor;
  answer.rows = 2;
  answer.maxLength = limits.answer;
  answer.placeholder = 'Write a sentence or two.';
  answer.autocomplete = 'off';
  answer.setAttribute('aria-describedby', 'story-note story-privacy');
  answers.push(answer);
  answer.addEventListener('input', () => invalidate(false, answer));
}

function setQuestions(prompts: string[], note: string) {
  prompts.forEach((prompt, index) => { questionLabels[index].textContent = prompt; });
  get('question-note').textContent = note;
}

const starterNote = 'Use these starter questions or enable local AI for questions about your brief.';
function startQuestions() {
  aiQuestionsFrom = null;
  setQuestions(fallbackQuestions, starterNote);
}

function refreshControls() {
  const ready = modelState === 'ready';
  get('mode-name').textContent = ready ? 'Local AI ready' : 'Sample mode';
  get('mode-label').dataset.live = String(ready);
  enable.hidden = ready;
  enable.disabled = modelState !== 'off';
  enable.textContent = modelState === 'loading' ? 'Loading local AI…' : 'Enable local AI';
  ask.disabled = !ready || !brief.value.trim() || job !== null;
  ask.textContent = job === 'questions' ? 'Writing questions…' : 'Write AI questions';
  build.disabled = job !== null;
  removeModel.hidden = !modelRequested || modelState === 'loading';
  removeModel.disabled = modelState === 'removing';
}

function finishJob(current: Coach) {
  if (current !== coach) return;
  if (current.failed) {
    current.close();
    coach = undefined;
    modelState = 'off';
    deviceNote.textContent = 'Local AI stopped. You can enable it again.';
  }
  job = null;
  refreshControls();
}

function resetPreview() {
  get('preview-badge').textContent = 'Sample preview';
  get('preview-quote').textContent = `“${example.answers[0]}”`;
  get('preview-criterion').textContent = 'Communication';
  get('preview-caption').hidden = false;
  get('preview-link').hidden = true;
}

function resetResult() {
  evidence.hidden = true;
  exampleResults.hidden = true;
  for (const id of ['match-cards', 'outline-lines', 'outline-empty', 'memo-body', 'result-origin', 'result-summary', 'example-count']) get(id).replaceChildren();
  const overview = get('map-overview');
  overview.replaceChildren();
  add(overview, 'p', 'Your brief and story meet here. Each possible match will show the exact words it came from.');
  resetPreview();
}

function invalidate(briefChanged: boolean, editedAnswer?: HTMLTextAreaElement) {
  version += 1;
  const wasSample = isSample;
  if (wasSample) {
    for (const answer of answers) {
      if (answer !== editedAnswer) answer.value = '';
    }
  }
  if ((wasSample || briefChanged) && aiQuestionsFrom !== brief.value) startQuestions();
  isSample = false;
  resetResult();
  formMessage.textContent = wasSample ? 'The other sample answers were cleared.' : '';
  refreshControls();
}

select.addEventListener('change', () => {
  brief.value = scholarships.find(item => item.id === select.value)?.brief ?? '';
  invalidate(true);
  if (select.value === 'custom') brief.focus();
});
brief.addEventListener('input', () => {
  select.value = 'custom';
  invalidate(true);
});

function drawMemo(result: Analysis) {
  const memo = get('memo-body');
  memo.replaceChildren();
  add(memo, 'p', 'Dear Teacher,');
  const name = scholarships.find(item => item.id === select.value)?.name;
  add(memo, 'p', name
    ? `Would you be willing to write a recommendation for my application to the ${name}?`
    : 'Would you be willing to write a recommendation for my scholarship application?');
  if (!name) add(memo, 'p', 'Scholarship __________________________________');
  add(memo, 'h4', 'Context for my request');
  add(memo, 'p', 'These are examples I am considering for my application. Please describe what you have observed yourself and use these notes as context.');
  if (result.outline.length) {
    const notes = add(memo, 'ol');
    for (const line of result.outline) {
      const match = result.mapping.find(item => item.id === line.criterionId);
      const quote = [...line.source.quote];
      const excerpt = quote.length > 180;
      const text = quote.slice(0, 180).join('').trimEnd();
      add(notes, 'li', `${match?.label} · “${text}”${excerpt ? '…' : ''} (${excerpt ? 'Excerpt · ' : ''}Answer ${line.source.answer}, ${line.source.id})`);
    }
  } else {
    add(memo, 'p', 'I can share a specific example and the scholarship criteria when we meet.');
  }
  add(memo, 'p', 'I can share the submission instructions and deadline when we speak.');
  add(memo, 'p', 'Thank you for considering my request.', 'memo-signoff');
}

function renderResult(result: Analysis, origin: string, failedSample = false) {
  const matched = result.mapping.filter(item => item.evidence.length);
  const count = `${matched.length} possible ${matched.length === 1 ? 'match' : 'matches'} found`;
  get('result-summary').textContent = `${count}. Review the matches, essay outline, and teacher request below.`;
  if (isSample) {
    get('example-count').textContent = count;
    exampleResults.hidden = false;
  }
  const overview = get('map-overview');
  overview.replaceChildren();
  if (result.mapping.length) add(overview, 'p', `${matched.length} of ${result.mapping.length} recognized criteria have possible matches.`);
  else add(overview, 'p', 'No supported review criteria found. Try pasting the rubric section.');
  const jump = add(overview, 'a', 'Open your evidence & outline ↓', 'text-link');
  jump.href = '#evidence';

  const quote = matched[0]?.evidence[0];
  // The sample action updates its hero preview. Personal answers stay in the workspace.
  if (isSample && quote) {
    get('preview-badge').textContent = 'Example loaded';
    get('preview-quote').textContent = `“${quote.quote}”`;
    get('preview-criterion').textContent = matched[0].label;
    get('preview-caption').hidden = true;
    get('preview-link').hidden = false;
  }

  get('result-origin').textContent = origin;
  get('memo-badge').textContent = isSample || scholarships.some(item => item.id === select.value)
    ? 'One-page handout · Sample scholarship' : 'One-page handout';
  const cards = get('match-cards');
  cards.replaceChildren();
  if (!result.mapping.length) add(cards, 'p', 'No supported criteria were identified in the text. Keep your answers and try a clearer rubric.', 'field-note');
  for (const match of result.mapping) {
    const card = add(cards, 'details', undefined, 'match-card');
    card.open = true;
    const title = add(card, 'summary', match.label);
    add(title, 'span', match.evidence.length ? 'Possible match' : 'Needs evidence');
    add(card, 'small', `Brief · “${match.quote}”`);
    if (match.evidence.length) {
      for (const source of match.evidence) addSource(card, source);
    } else {
      add(card, 'small', 'Leave this out until you can add a detail from your own experience.');
    }
  }

  const list = get('outline-lines');
  list.replaceChildren();
  for (const line of result.outline) {
    const item = add(list, 'li', line.text);
    addSource(item, line.source);
  }
  const empty = get('outline-empty');
  empty.hidden = Boolean(result.outline.length);
  empty.textContent = failedSample ? 'CPU-generated sample outline unavailable.' : 'Add a specific action to find a possible match.';
  drawMemo(result);
  evidence.hidden = false;
}

tryExample.addEventListener('click', () => {
  const hasDraft = (select.value === 'custom' && brief.value.trim()) || answers.some(answer => answer.value.trim());
  if (!isSample && hasDraft && !window.confirm('Replace your brief and answers with the example? Your draft will be lost.')) return;
  version += 1;
  isSample = true;
  select.value = scholarshipId;
  brief.value = example.brief;
  answers.forEach((answer, index) => { answer.value = example.answers[index]; });
  const result = analyze(example);
  aiQuestionsFrom = null;
  formMessage.textContent = '';
  const generated = fixture?.modelId === modelId ? fixture : null;
  if (generated) {
    setQuestions(readQuestions(generated), 'Example · Questions generated with the same model on a CPU.');
    renderResult(applyPlan(result, generated.plan), 'Example · CPU-generated AI outline order · Rule-based matches and verbatim quotes.');
  } else {
    setQuestions(fallbackQuestions, 'CPU-generated sample questions unavailable. Showing starter questions.');
    renderResult({ ...result, outline: [] }, 'Example · Rule-based matches.', true);
  }
  refreshControls();
  evidence.focus({ preventScroll: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  evidence.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
});

ask.addEventListener('click', async () => {
  if (!coach || modelState !== 'ready' || job || !brief.value.trim()) return;
  const current = coach;
  const requestVersion = version;
  const rubric = brief.value;
  job = 'questions';
  refreshControls();
  formMessage.textContent = '';
  try {
    const result = await current.generate(questionsRequest(rubric, extractCriteria(rubric)));
    if (requestVersion !== version) return;
    aiQuestionsFrom = rubric;
    setQuestions(readQuestions(result), 'Questions generated on this device for your scholarship brief.');
    announce('Three AI questions are ready.');
  } catch {
    if (requestVersion !== version) return;
    startQuestions();
    formMessage.textContent = 'Local AI could not write usable questions. You can use the starter questions.';
  } finally {
    finishJob(current);
  }
});

build.addEventListener('click', async () => {
  if (job) return;
  formMessage.textContent = '';
  if (isSample) {
    evidence.focus();
    return;
  }
  let result: Analysis;
  try {
    result = analyze({ brief: brief.value, answers: answers.map(answer => answer.value) });
  } catch (error) {
    formMessage.textContent = error instanceof Error ? error.message : 'Add a brief and a story answer.';
    (brief.value.trim() ? answers[0] : brief).focus();
    return;
  }
  const noAi = 'Rule-based matches and outline · Exact quotes from your answers.';
  if (!coach || modelState !== 'ready' || !result.outline.length) {
    renderResult(result, noAi);
    evidence.focus();
    return;
  }
  const current = coach;
  const requestVersion = version;
  job = 'outline';
  refreshControls();
  renderResult(result, 'Rule-based outline ready · Local AI is reviewing the order…');
  evidence.focus();
  try {
    const plan = await current.generate(planRequest(result));
    if (requestVersion !== version) return;
    renderResult(applyPlan(result, plan), 'Local AI outline order · Rule-based matches and verbatim quotes.');
    announce('The local AI outline is ready.');
  } catch {
    if (requestVersion !== version) return;
    renderResult(result, noAi);
    formMessage.textContent = 'Local AI could not use those references. Your rule-based outline is ready.';
    announce(formMessage.textContent);
  } finally {
    finishJob(current);
  }
});

async function startLocal() {
  if (modelState !== 'off') return;
  const attempt = ++loadVersion;
  modelState = 'loading';
  refreshControls();
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    if (attempt !== loadVersion) return;
    if (!adapter) {
      deviceNote.textContent = 'Try the example or use your own text. WebGPU is unavailable.';
      announce(deviceNote.textContent);
      return;
    }
    const current = new Coach();
    coach = current;
    modelRequested = true;
    deviceNote.textContent = 'Sample mode · Downloading or loading about 0.66 GB for local AI…';
    await current.request({ action: 'load' }, progress => {
      if (coach === current) deviceNote.textContent = `Sample mode · Loading local AI: ${Math.floor(progress * 100)}%.`;
    });
    if (attempt !== loadVersion) return;
    modelState = 'ready';
    deviceNote.textContent = 'The AI is ready. Model processing and your text stay on this device.';
    announce('Local AI is ready.');
  } catch {
    if (attempt !== loadVersion) return;
    coach?.close();
    coach = undefined;
    deviceNote.textContent = 'You can still try the example or use your own text. Local AI could not load.';
    announce(deviceNote.textContent);
  } finally {
    if (attempt === loadVersion) {
      if (modelState === 'loading') modelState = 'off';
      refreshControls();
    }
  }
}

enable.addEventListener('click', startLocal);

removeModel.addEventListener('click', async () => {
  if (job || modelState === 'loading' || modelState === 'removing') {
    announce('Wait for local AI to finish or clear the session first.');
    return;
  }
  coach?.close();
  coach = undefined;
  modelState = 'removing';
  refreshControls();
  let cleaner: Coach | undefined;
  try {
    cleaner = new Coach();
    await cleaner.request({ action: 'remove' });
    modelRequested = false;
    deviceNote.textContent = 'Downloaded model removed. Sample mode is ready.';
  } catch {
    deviceNote.textContent = 'The model cache could not be removed. You can retry or clear this site’s browser data.';
  } finally {
    cleaner?.close();
    modelState = 'off';
    refreshControls();
    announce(deviceNote.textContent);
  }
});

get('clear').addEventListener('click', () => {
  version += 1;
  loadVersion += 1;
  isSample = false;
  job = null;
  coach?.close();
  coach = undefined;
  if (modelState !== 'removing') modelState = 'off';
  select.value = '';
  for (const field of [brief, ...answers]) {
    field.value = '';
    // Reinsert even empty fields so Chromium drops undo entries from the previous session.
    field.replaceWith(field);
  }
  startQuestions();
  resetResult();
  formMessage.textContent = '';
  if (modelState !== 'removing') deviceNote.textContent = 'Session cleared. Sample mode is ready.';
  refreshControls();
  announce('Session cleared. Your story and draft have been removed.');
});

get('print-memo').addEventListener('click', () => {
  if (!evidence.hidden) window.print();
});

refreshControls();

void window.caches?.keys().then(async names => {
  // An interrupted download can leave the config before any model weights arrive.
  for (const name of ['webllm/model', 'webllm/config']) {
    if (!names.includes(name)) continue;
    const cache = await caches.open(name);
    if (!(await cache.keys()).some(request => request.url.includes(modelId))) continue;
    modelRequested = true;
    refreshControls();
    break;
  }
}).catch(() => {});
