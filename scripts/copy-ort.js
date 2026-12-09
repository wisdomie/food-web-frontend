/**
 * Copies ONNX Runtime Web's self-contained browser build into public/ort/.
 *
 * The runtime is served as-is rather than bundled by Vite: its worker threads
 * re-import the runtime's own file, and a bundled chunk would share helpers
 * with (and so load) the React app inside every worker.
 *
 * Runs automatically before `npm run dev` and `npm run build`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'node_modules', 'onnxruntime-web', 'dist');
const dest = path.join(root, 'public', 'ort');
const FILES = ['ort.wasm.bundle.min.mjs', 'ort-wasm-simd-threaded.wasm'];

fs.mkdirSync(dest, { recursive: true });
for (const file of FILES) {
  fs.copyFileSync(path.join(src, file), path.join(dest, file));
}
console.log(`Copied ONNX Runtime Web (${FILES.join(', ')}) to public/ort/`);
