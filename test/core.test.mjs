import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analyze, applyPlan, extractCriteria, limits } from '../src/core.mjs';
import { example, scholarships } from '../src/samples.mjs';
import { modelId, readQuestions } from '../src/prompts.mjs';

test('eight distinct practice briefs each identify review criteria', () => {
  assert.equal(scholarships.length, 8);
  assert.equal(new Set(scholarships.map(item => item.id)).size, 8);
  for (const item of scholarships) {
    assert.match(item.brief, /^Practice brief\./);
    assert(extractCriteria(item.brief).length >= 2, item.id);
  }
});

test('sample has three possible matches and a visible gap', () => {
  const data = analyze(example);
  assert.equal(data.mapping.filter(row => row.status === 'possible-match').length, 3);
  assert.equal(data.mapping.find(row => row.id === 'resilience').status, 'needs-evidence');
  assert.equal(data.outline.length, 3);
  for (const line of data.outline) assert(example.answers[line.source.answer - 1].includes(line.source.quote));
});

test('recognizes explicit criteria and does not infer an unsupported criterion', () => {
  assert.deepEqual(extractCriteria('Eligibility: No service requirement.\nReview criteria:\n• Leadership\n• Musical range\nDeadline: May 1'), [
    { id: 'leadership', label: 'Leadership', quote: '• Leadership' },
  ]);
});

test('supports a short criteria list and explicit review prose', () => {
  assert.deepEqual(extractCriteria('Communication / Time management').map(item => item.id), ['communication', 'organization']);
  assert.deepEqual(extractCriteria('Reviewers assess teamwork.').map(item => item.id), ['teamwork']);
});

test('keeps full verbatim source sentences, including line breaks between notes and quote punctuation', () => {
  const data = analyze({ brief: 'Communication', answers: ['', 'I translated a form. I liked the layout.\nI explained “next steps” to someone.'] });
  assert.deepEqual(data.mapping[0].evidence.map(({ id, quote }) => [id, quote]), [
    ['A2.1', 'I translated a form.'],
    ['A2.3', 'I explained “next steps” to someone.'],
  ]);
});

test('questions, negated acts and speculative acts do not become evidence', () => {
  const data = analyze({ brief: 'Leadership', answers: ['I never organized a group. What if I coordinated tasks? I hope to lead a team. I might organize a team.'] });
  assert.equal(data.mapping[0].status, 'needs-evidence');
  assert.deepEqual(data.outline, []);
});

test('a sentence cannot fill multiple roles in the same outline', () => {
  const data = analyze({ brief: 'Leadership / Organization', answers: ['I organized and planned a schedule.'] });
  assert.equal(data.mapping.filter(item => item.evidence.length).length, 2);
  assert.equal(data.outline.length, 1);
});

test('AI plan may reorder real evidence', () => {
  const result = analyze(example);
  const reversed = [...result.outline].reverse();
  const applied = applyPlan(result, { order: reversed.map(line => ({ criterion: line.criterionId, source: line.source.id })) });
  assert.equal(applied.outline[0].source.id, 'A3.1');
  assert.deepEqual(applied.mapping, result.mapping);
});

test('rejects nonexistent, cross-criterion, partial and duplicate AI references', () => {
  const result = analyze(example);
  const order = result.outline.map(line => ({ criterion: line.criterionId, source: line.source.id }));
  assert.throws(() => applyPlan(result, { order: [{ ...order[0], source: 'A99.1' }, ...order.slice(1)] }));
  assert.throws(() => applyPlan(result, { order: [{ ...order[0], source: 'A3.1' }, ...order.slice(1)] }));
  assert.throws(() => applyPlan(result, { order: order.slice(0, 1) }));
  assert.throws(() => applyPlan(result, { order: [order[0], order[0], order[2]] }));
});

test('rejects bad input and permits exactly the configured text sizes', () => {
  assert.throws(() => analyze({ brief: '', answers: ['I started.'] }));
  assert.throws(() => analyze({ brief: 'Initiative', answers: ['  '] }));
  assert.throws(() => analyze({ brief: 'Initiative', answers: [44] }));
  assert.throws(() => analyze({ brief: 'x'.repeat(limits.brief + 1), answers: ['I started.'] }));
  assert.doesNotThrow(() => analyze({ brief: 'x'.repeat(limits.brief), answers: ['x'.repeat(limits.answer)] }));
});

test('blocks malformed and identifying questions before rendering', () => {
  assert.throws(() => readQuestions({ questions: ['What is your name?', 'What did you do?', 'How did it go?'] }));
  assert.throws(() => readQuestions({ questions: ['What did you do?', 'What did you do?', 'How did it go?'] }));
  assert.throws(() => readQuestions({ questions: ['Enter details', 'What did you do?', 'How did it go?'] }));
});

test('the stored CPU run validates with the catalog model and exact sample input', () => {
  const fixture = JSON.parse(readFileSync(new URL('../src/sample-generated.json', import.meta.url), 'utf8'));
  assert.equal(fixture.modelId, modelId);
  assert.equal(readQuestions(fixture).length, 3);
  assert.equal(applyPlan(analyze(example), fixture.plan).outline.length, 3);
});
