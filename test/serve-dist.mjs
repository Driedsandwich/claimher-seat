// Serve the built artifact at a Pages-style base path, with no SPA rewrite.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const prefix = '/claimher-seat/';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain' };

createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (!path.startsWith(prefix)) throw new Error();
    const filename = resolve(root, decodeURIComponent(path.slice(prefix.length)) || 'index.html');
    if (!filename.startsWith(resolve(root) + sep)) throw new Error();
    const body = await readFile(filename);
    response.writeHead(200, { 'Content-Type': mime[extname(filename)] ?? 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(4177, '127.0.0.1');
