import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { analyze, applyPlan } from '../src/core.mjs';
import { modelId, planRequest, questionsRequest, readQuestions, sampling } from '../src/prompts.mjs';
import { example } from '../src/samples.mjs';

const [binary, weights] = process.argv.slice(2);
if (!binary || !weights || process.argv.length !== 4) {
  console.error('Usage: npm run sample:generate -- /path/to/llama-completion /path/to/LFM2.5-1.2B-Instruct-Q4_K_M.gguf');
  process.exit(1);
}

function generate({ messages, schema, max_tokens }) {
  // Single-turn mode applies the chat template embedded in the official GGUF.
  const [system, user] = messages;
  const stdout = execFileSync(binary, [
    '--model', weights, '--n-gpu-layers', '0', '--ctx-size', '4096', '--threads', '4',
    '--conversation', '--single-turn', '--simple-io', '--no-display-prompt', '--color', 'off',
    '-sys', system.content, '--prompt', user.content, '--json-schema', JSON.stringify(schema),
    '--seed', String(sampling.seed), '--temp', String(sampling.temperature), '--top-p', String(sampling.top_p),
    '--top-k', '0', '--min-p', '0', '--predict', String(max_tokens),
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 240_000 });
  const first = stdout.indexOf('{');
  const last = stdout.lastIndexOf('}');
  if (first === -1 || last < first) throw new Error('Generation returned no JSON.');
  return JSON.parse(stdout.slice(first, last + 1));
}

const analysis = analyze(example);
const questions = readQuestions(generate(questionsRequest(example.brief, analysis.mapping)));
const plan = generate(planRequest(analysis));
applyPlan(analysis, plan);

writeFileSync(new URL('../src/sample-generated.json', import.meta.url),
  JSON.stringify({ modelId, questions, plan }, null, 2) + '\n');
console.log('Saved validated CPU output to src/sample-generated.json');
