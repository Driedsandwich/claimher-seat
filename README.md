# ClaimHer Seat

**Education & Opportunity** · Free to use · Runs on your device

High-school girls whose parents did not attend college and girls from immigrant families, can feel they have little to write about if they have never held a formal title or won an award. ClaimHer Seat helps them notice the skills in things they already do, such as translating a school message, caring for siblings, or organizing a shift. It connects their exact words to a scholarship rubric, turns those details into an essay plan, and prepares a one-page recommendation request for a teacher.

## Try it in 30 seconds

1. Press **Try an example**. Sample mode fills in a sample brief and three short answers. A **3 possible matches found · See results** link appears beside the button, and the page scrolls to the results summary.
2. Under **How your answers match the scholarship criteria**, look at the Communication match, then check its original sentence and the Resilience gap. The essay outline appears beside or below the matches.
3. Follow **Go to teacher memo** for a handout that can be printed or saved to PDF. Use **Clear session** to remove the draft from the page.

You can use your own text right away in **Sample mode**. Choose one of eight sample briefs or paste an English review rubric, then answer in your own words and select **Match my answers to the criteria**. For tailored questions and AI-assisted outline ordering, you can optionally select **Enable local AI**, wait for **Local AI ready**, then choose **Write AI questions**. Local AI requires WebGPU and downloads about 0.66 GB on first use.

## What the AI does

- **Model choice.** WebLLM 0.2.89 prebuilt `LFM2.5-1.2B-Instruct-q4f32_1-MLC` is a compact instruction model with 658.5 MB of weight shards and 1,172.18 MB listed VRAM, and this build requires no `shader-f16` feature. I passed on `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` because its listed 1,629.75 MB is above the approximate 1.5 GB target. [WebLLM catalog](https://github.com/mlc-ai/web-llm/blob/main/src/config.ts), [MLC model artifacts](https://huggingface.co/mlc-ai/LFM2.5-1.2B-Instruct-q4f32_1-MLC)
- **Local AI.** WebLLM does inference with WebGPU in a browser worker. It writes three interview questions and can choose the order and references for the outline from a list of rule-checked criterion–quote pairs. It cannot add a student claim to the output. The app renders writing cues from fixed templates and takes every experience quote directly from the input.
- **Rules.** The shared module identifies English rubric terms, looks for matching action patterns, and assigns source IDs such as `A2.1` for answer 2, sentence 1. It keeps a supported criterion visible when it finds no evidence. Unusable AI replies fall back to starter questions or the rules-based outline.
- **Sample mode.** The default view, model-loading state, and WebGPU-unavailable state all display **Sample mode**. One complete example replays three questions and the outline order produced on a CPU from the same original LiquidAI checkpoint. Matching answers to criteria and preparing the teacher request use the same deterministic code as a personal draft. Other sample briefs can be paired with your own notes.
- **Privacy.** Your brief, answers, and draft results stay on this device and disappear when you close the page. **Clear session** discards them and stops the local AI worker. Only public model files are fetched after opting in to local AI, and the browser caches them separately. Use **Remove downloaded model** to delete the local model files. **Print / save as PDF** includes only the teacher request and any selected quotes, with no sending by the app.

## Run and publish

Use Node.js 22.13+ and npm. Run `npm ci` once. Use `npm run dev` for the development site.

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run build` type-checks the TypeScript (`tsc --noEmit`) before Vite builds the site.

Use `npm run preview` to open the built site locally. `dist/` is the ready-to-serve artifact. Vite uses relative asset and worker URLs. The Playwright suite serves the built files at `/claimher-seat/` and uses Chromium with no WebGPU. Use `CLAIMHER_CHROMIUM=/absolute/path/to/chromium` to run against a locally installed Chromium, or set `CLAIMHER_SCREEN_DIR=screens` to capture the tested screens and timing.

After review, add these files to your repository and choose **GitHub Actions** under **Settings → Pages → Build and deployment**. Run **Publish ClaimHer Seat to Pages** manually from Actions. The workflow tests and builds the project before deploying `dist/`. Add the resulting Pages link and repository URL to the submission, and record a 2–3 minute video using the [demo script](DEMO_SCRIPT.md). [Vite Pages deployment guide](https://vite.dev/guide/static-deploy.html)

## Local agent tools

The site exposes [llms.txt](public/llms.txt) and [agent.json](public/agent.json) at its root. The CLI and MCP stdio tool call the same rules module as the browser and require no model, account, or network access after setup.

```sh
node scripts/cli.mjs <<'JSON'
{
  "brief": "Review criteria:\nCommunication\nInitiative",
  "answers": ["I translated school messages for my family.", "I made a checklist."]
}
JSON
```

The CLI also accepts a JSON filename. For MCP, configure your client to launch `node /absolute/path/to/claimher-seat/scripts/mcp.mjs` with transport `stdio`. Call `map_scholarship_evidence` with the same JSON shape. Output includes `sources`, `mapping` (including gaps), and `outline` with a source object beside every writing cue.

## Reproduce the CPU sample

We ran `llama-completion` from [llama.cpp b13146](https://github.com/ggml-org/llama.cpp/releases/tag/b13146) with the [official LiquidAI Q4_K_M GGUF at revision 8ed2880](https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct-GGUF/blob/8ed288026e23958ad9dfa92d53ed773a8eee7125/LFM2.5-1.2B-Instruct-Q4_K_M.gguf). The file's SHA-256 is `b1b3de114215d9507409a662a501a631095a479a419584e8a2ded6304b19b4f5`. GGUF and MLC use different quantizations of the [same base checkpoint](https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct), so live answers can differ.

```sh
npm run sample:generate -- /absolute/path/to/llama-completion /absolute/path/to/LFM2.5-1.2B-Instruct-Q4_K_M.gguf
npm run build
```

The script runs a local process with CPU-only inference, four threads, seed 33 and a 4,096-token context. It uses the sample input in `src/samples.mjs` and the same prompt intent and JSON schemas as the browser. It validates both responses before replacing `src/sample-generated.json`. The repository contains the validated question text and outline IDs. Weights stay outside the repository.

## Limits

The briefs and applicant stories are examples. This is a writing aid for English text. It recognizes a limited vocabulary of criteria and can miss an example or suggest a weak match. Check the original rubric, the meaning of each quote, and the submission requirements yourself. The app does not determine eligibility, give legal advice or a diagnosis, or guarantee any application or safety outcome. Leave out names, contact details, health information and other sensitive details.

## Submission description

**ClaimHer Seat** helps high-school girls who are first-generation college applicants or come from immigrant families see what their everyday responsibilities can show in a scholarship application. In one click, judges can follow a sample answer from a student's exact words to a possible rubric match, a quote-backed essay outline, and a one-page teacher recommendation request. A small on-device language model writes tailored interview questions and orders evidence. A shared rule module keeps claims traceable and also powers a local CLI and MCP tool. The app is free to use, with no account or inference service.

**AI disclosure.** AI tools assisted with implementation, mockup generation, documentation, and the practice materials. The app's runtime AI is local WebLLM. Its bundled example was generated on a CPU with the same original model weights.

## Licenses

| Component | License |
| --- | --- |
| ClaimHer Seat code and documentation | [MIT](LICENSE) |
| LiquidAI LFM2.5-1.2B-Instruct, its MLC and GGUF variants | [LFM Open License v1.0](https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct/blob/main/LICENSE), with commercial-use conditions in section 5 |
| WebLLM, TVM runtime, Web Tokenizers and XGrammar | [Apache-2.0](https://github.com/mlc-ai/web-llm/blob/main/LICENSE), [TVM](https://github.com/apache/tvm/blob/main/LICENSE), [browser bundle notices](public/licenses/NOTICE.txt) |
| MCP TypeScript SDK and Zod | [MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE), [Zod](https://github.com/colinhacks/zod/blob/main/LICENSE) |
| loglevel | [MIT](public/licenses/loglevel-MIT.txt) |
| Vite and TypeScript | [MIT](https://github.com/vitejs/vite/blob/main/LICENSE), [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) |
| WebGPU TypeScript types and Playwright | [BSD-3-Clause](https://github.com/gpuweb/types/blob/main/LICENSE), [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE) |
| llama.cpp for sample generation | [MIT](https://github.com/ggml-org/llama.cpp/blob/master/LICENSE) |
