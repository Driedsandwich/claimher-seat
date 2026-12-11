import type { Prompt, Reply, Work } from './inference.worker';

export class Coach {
  failed = false;
  private readonly worker = new Worker(new URL('./inference.worker.ts', import.meta.url), { type: 'module' });
  private pending?: { reject: (reason: Error) => void };

  close() {
    this.worker.terminate();
    this.pending?.reject(new Error('Local AI session closed.'));
  }

  request(work: Work, onProgress?: (progress: number) => void): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const finish = () => {
        clearTimeout(timer);
        this.pending = undefined;
        this.worker.onmessage = null;
        this.worker.onerror = null;
      };
      const fail = (error: Error) => {
        finish();
        reject(error);
      };
      const abort = (message: string) => {
        this.failed = true;
        this.worker.terminate();
        fail(new Error(message));
      };
      const timer = setTimeout(() => abort('Local AI timed out.'), work.action === 'load' ? 360_000 : 180_000);
      this.pending = { reject: fail };
      this.worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if ('progress' in data) onProgress?.(data.progress);
        else if ('error' in data) fail(new Error(data.error));
        else {
          finish();
          resolve(data.result);
        }
      };
      this.worker.onerror = () => abort('Local AI worker could not run.');
      this.worker.postMessage(work);
    });
  }

  generate(prompt: Prompt) {
    return this.request({ action: 'generate', prompt });
  }
}
