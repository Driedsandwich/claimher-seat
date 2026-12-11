import { readFile } from 'node:fs/promises';
import { analyze } from '../src/core.mjs';
import { inputSchema } from './agent-input.mjs';

const args = process.argv.slice(2);
if (args[0] === '--help') {
  console.log('Usage: node scripts/cli.mjs [input.json|-]\nReads { "brief": "...", "answers": ["..."] } and prints JSON.');
} else {
  try {
    if (args.length > 1 || args[0]?.startsWith('--')) throw new Error('Use --help for CLI syntax.');
    const raw = args.length && args[0] !== '-' ? await readFile(args[0], 'utf8') : await readStdin();
    const data = analyze(inputSchema.parse(JSON.parse(raw)));
    process.stdout.write(JSON.stringify(data, null, 2) + '\n');
  } catch (error) {
    process.stderr.write(`ClaimHer Seat: ${error.message}\n`);
    process.exitCode = 1;
  }
}

async function readStdin() {
  process.stdin.setEncoding('utf8');
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  return raw;
}
