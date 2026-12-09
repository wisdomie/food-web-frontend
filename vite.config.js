import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Cross-origin isolation lets onnxruntime-web use multi-threaded WebAssembly.
// The same headers are set for production in vercel.json.
const isolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  plugins: [react()],
  server: { headers: isolationHeaders },
  preview: { headers: isolationHeaders },
  build: {
    outDir: 'build',
  },
  test: {
    environment: 'node',
    testTimeout: 120000,
    // In Node, load the runtime's Node build (same wasm kernels) instead of the browser file
    alias: { '/ort/ort.wasm.bundle.min.mjs': 'onnxruntime-web' },
  },
});
