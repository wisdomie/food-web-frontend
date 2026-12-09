/**
 * Checks that the browser pipeline (JS preprocessing + ONNX Runtime Web)
 * reproduces the PyTorch predictions from notebook 05 on the sample images.
 * Reference predictions come from scripts/export_onnx.py.
 */

import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { beforeAll, describe, expect, it } from 'vitest';
import { classifyPixels, loadModel, MODEL_URL } from '../src/lib/classifier';
import reference from './fixtures/reference_predictions.json';

const PUBLIC = path.resolve(__dirname, '../public');

// jpeg-js decodes JPEGs only; salmon.jpg is really a PNG
const SAMPLES = Object.keys(reference).filter((name) => {
  const bytes = fs.readFileSync(path.join(PUBLIC, 'samples', name));
  return bytes[0] === 0xff && bytes[1] === 0xd8;
});

describe('classifier parity with PyTorch', () => {
  beforeAll(async () => {
    await loadModel(fs.readFileSync(path.join(PUBLIC, MODEL_URL)));
  });

  it.each(SAMPLES)('%s', async (name) => {
    const { data, width, height } = jpeg.decode(fs.readFileSync(path.join(PUBLIC, 'samples', name)), {
      useTArray: true,
      formatAsRGBA: true,
    });
    const predictions = await classifyPixels(data, width, height);
    const expected = reference[name];

    // JPEG decoders and fp16 weights shift probabilities very slightly. Classes
    // the model gives ~0% can swap order, so only compare meaningful ones.
    const meaningful = (list) => list.filter((p) => p.confidence >= 0.5).map((p) => p.class);
    expect(predictions[0].class).toBe(expected[0].class);
    expect(meaningful(predictions)).toEqual(meaningful(expected));
    expect(Math.abs(predictions[0].confidence - expected[0].confidence)).toBeLessThan(1);
  });
});
