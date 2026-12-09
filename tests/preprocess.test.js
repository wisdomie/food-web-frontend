/**
 * Preprocessing geometry must match torchvision's Resize(332) + CenterCrop(300).
 * (Pixel-exact agreement with Pillow was verified separately on all sample
 * images; see the README.)
 */

import { describe, expect, it } from 'vitest';
import { INPUT_SIZE, preprocess, resizeAndCrop, resizedDimensions } from '../src/lib/preprocess';

describe('resizedDimensions', () => {
  it('scales the shorter side to 332 and truncates the longer side', () => {
    expect(resizedDimensions(1500, 1000)).toEqual({ width: 498, height: 332 });
    expect(resizedDimensions(640, 773)).toEqual({ width: 332, height: 400 });
    expect(resizedDimensions(300, 300)).toEqual({ width: 332, height: 332 });
  });
});

describe('resizeAndCrop', () => {
  it('returns a 300x300 RGB image', () => {
    const rgba = new Uint8Array(640 * 480 * 4).fill(128);
    expect(resizeAndCrop(rgba, 640, 480)).toHaveLength(INPUT_SIZE * INPUT_SIZE * 3);
  });

  it('keeps a flat colour unchanged', () => {
    const rgba = new Uint8Array(500 * 400 * 4);
    for (let i = 0; i < rgba.length; i += 4) rgba.set([10, 200, 77, 255], i);
    const rgb = resizeAndCrop(rgba, 500, 400);
    expect([rgb[0], rgb[1], rgb[2]]).toEqual([10, 200, 77]);
    expect([rgb.at(-3), rgb.at(-2), rgb.at(-1)]).toEqual([10, 200, 77]);
  });
});

describe('preprocess', () => {
  it('normalises with ImageNet mean/std into CHW order', () => {
    const rgba = new Uint8Array(332 * 332 * 4).fill(255);
    const tensor = preprocess(rgba, 332, 332);
    const plane = INPUT_SIZE * INPUT_SIZE;
    expect(tensor).toHaveLength(plane * 3);
    expect(tensor[0]).toBeCloseTo((1 - 0.485) / 0.229, 5); // R
    expect(tensor[plane]).toBeCloseTo((1 - 0.456) / 0.224, 5); // G
    expect(tensor[2 * plane]).toBeCloseTo((1 - 0.406) / 0.225, 5); // B
  });
});
