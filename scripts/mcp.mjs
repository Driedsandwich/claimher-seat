import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { analyze } from '../src/core.mjs';
import { inputShape } from './agent-input.mjs';

const source = z.object({ id: z.string(), answer: z.number().int(), quote: z.string() });
const server = new McpServer({ name: 'claimher-seat', version: '1.0.0' });
server.registerTool('map_scholarship_evidence', {
  title: 'Map scholarship evidence',
  description: 'Suggest possible rubric matches and a quote-backed outline from an English brief and the applicant’s own words. Rule-based and local.',
  inputSchema: inputShape,
  outputSchema: {
    sources: z.array(source),
    mapping: z.array(z.object({
      id: z.string(), label: z.string(), quote: z.string(), evidence: z.array(source),
      status: z.enum(['possible-match', 'needs-evidence']),
    })),
    outline: z.array(z.object({
      role: z.enum(['open', 'develop', 'reflect']), criterionId: z.string(), text: z.string(), source,
    })),
  },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}, input => {
  const data = analyze(input);
  return { structuredContent: data, content: [{ type: 'text', text: JSON.stringify(data) }] };
});
await server.connect(new StdioServerTransport());
