import { CreateMLCEngine, deleteModelAllInfoInCache, type ChatCompletionMessageParam, type MLCEngineInterface } from '@mlc-ai/web-llm';
import { modelId, sampling, type questionsRequest } from './prompts.mjs';

export type Prompt = ReturnType<typeof questionsRequest> | ReturnType<typeof import('./prompts.mjs').planRequest>;
export type Work = { action: 'load' | 'remove' } | { action: 'generate'; prompt: Prompt };
export type Reply =
  | { progress: number }
  | { result: unknown }
  | { error: string };

let engine: MLCEngineInterface | undefined;
self.addEventListener('message', async ({ data }: MessageEvent<Work>) => {
  try {
    if (data.action === 'load') {
      engine = await CreateMLCEngine(modelId, {
        logLevel: 'WARN',
        initProgressCallback: ({ progress }) => self.postMessage({ progress } satisfies Reply),
      });
      self.postMessage({ result: null } satisfies Reply);
    } else if (data.action === 'remove') {
      await deleteModelAllInfoInCache(modelId);
      // WebLLM 0.2.89 can leave the tensor manifest in its model cache.
      const cache = await caches.open('webllm/model');
      const leftovers = (await cache.keys()).filter(request => new URL(request.url).pathname.split('/').includes(modelId));
      await Promise.all(leftovers.map(request => cache.delete(request)));
      self.postMessage({ result: null } satisfies Reply);
    } else if ('prompt' in data && engine) {
      const completion = await engine.chat.completions.create({
        ...sampling,
        messages: data.prompt.messages as ChatCompletionMessageParam[],
        response_format: { type: 'json_object', schema: JSON.stringify(data.prompt.schema) },
        max_tokens: data.prompt.max_tokens,
        stream: false,
      });
      const response = completion.choices[0]?.message.content;
      // Discard transient prompt history in the engine as soon as the reply is available.
      await engine.resetChat();
      self.postMessage({ result: JSON.parse(response ?? '') } satisfies Reply);
    } else {
      throw new Error('Local AI has not been loaded.');
    }
  } catch (error) {
    if (data.action === 'generate') await engine?.resetChat().catch(() => {});
    self.postMessage({ error: error instanceof Error ? error.message : 'Local AI failed.' } satisfies Reply);
  }
});
