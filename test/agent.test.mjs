import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { analyze } from '../src/core.mjs';
import { example } from '../src/samples.mjs';

const project = fileURLToPath(new URL('..', import.meta.url));

test('CLI stdin returns the shared JSON', () => {
  const processResult = spawnSync(process.execPath, ['scripts/cli.mjs', '-'], {
    cwd: project, input: JSON.stringify(example), encoding: 'utf8',
  });
  assert.equal(processResult.status, 0, processResult.stderr);
  assert.deepEqual(JSON.parse(processResult.stdout), analyze(example));
});

test('CLI invalid input exits nonzero without emitting JSON on stdout', () => {
  const processResult = spawnSync(process.execPath, ['scripts/cli.mjs'], {
    cwd: project, input: '{"brief":"Communication","answers":[]}', encoding: 'utf8',
  });
  assert.equal(processResult.status, 1);
  assert.equal(processResult.stdout, '');
  assert.match(processResult.stderr, /ClaimHer Seat/);
});

test('MCP tool discovery, structured result and invalid input over stdio', async () => {
  const client = new Client({ name: 'claimher-tests', version: '1.0.0' });
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: ['scripts/mcp.mjs'], cwd: project }));
    const list = await client.listTools();
    assert.deepEqual(list.tools.map(tool => tool.name), ['map_scholarship_evidence']);
    const valid = await client.callTool({ name: 'map_scholarship_evidence', arguments: example });
    assert.deepEqual(valid.structuredContent, analyze(example));
    const invalid = await client.callTool({ name: 'map_scholarship_evidence', arguments: { ...example, answers: ['  '] } });
    assert.equal(invalid.isError, true);
  } finally {
    await client.close();
  }
});
