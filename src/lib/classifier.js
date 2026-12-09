/**
 * Food classifier: EfficientNet-B3 (Food-101, 101 classes) running in the
 * browser through ONNX Runtime Web. Equivalent to PredictionService in
 * notebook 05, without a server.
 */

import classLabels from '../data/class_labels.json';
import { foodInfo } from './nutrition';
import { decodeImage, preprocess, INPUT_SIZE } from './preprocess';

export const MODEL_URL = '/model/food101_efficientnet_b3_fp16.onnx';
// ONNX Runtime Web's own browser build, copied to public/ort by scripts/copy-ort.js.
// It isn't bundled: its worker threads re-import this file, and a bundled
// chunk would drag the React app into every worker.
export const RUNTIME_URL = '/ort/ort.wasm.bundle.min.mjs';

let sessionPromise = null;
let ort = null;

/** Load the runtime and model once; later calls reuse the same session. */
export function loadModel(modelSource = MODEL_URL) {
  if (!sessionPromise) {
    sessionPromise = import(/* @vite-ignore */ RUNTIME_URL).then((module) => {
      ort = module;
      return ort.InferenceSession.create(modelSource, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });
    }).catch((err) => {
      sessionPromise = null; // allow a retry after a failed download
      throw err;
    });
  }
  return sessionPromise;
}

function softmax(logits) {
  const max = Math.max(...logits);
  const exps = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / sum);
}

/** Run the model on preprocessed CHW float32 data and return the top-k classes. */
export async function classifyTensor(data, topK = 5) {
  const session = await loadModel();
  const input = new ort.Tensor('float32', data, [1, 3, INPUT_SIZE, INPUT_SIZE]);
  const { logits } = await session.run({ input });
  const probs = softmax(logits.data);

  return probs
    .map((p, i) => ({ index: i, p }))
    .sort((a, b) => b.p - a.p)
    .slice(0, topK)
    .map(({ index, p }) => {
      const foodClass = classLabels[index];
      return {
        class: foodClass,
        display_name: foodInfo(foodClass)?.display_name ?? foodClass.replace(/_/g, ' '),
        confidence: p * 100,
      };
    });
}

export async function classifyPixels(rgba, width, height, topK = 5) {
  return classifyTensor(preprocess(rgba, width, height), topK);
}

/** Classify an uploaded File/Blob. */
export async function classifyImage(blob, topK = 5) {
  const { data, width, height } = await decodeImage(blob);
  return classifyPixels(data, width, height, topK);
}
