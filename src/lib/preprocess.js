/**
 * Image preprocessing for the EfficientNet-B3 classifier.
 *
 * Reproduces the torchvision pipeline used in training and in notebook 05:
 *   Resize(332) -> CenterCrop(300) -> ToTensor() -> Normalize(ImageNet mean/std)
 *
 * The resize is a port of Pillow's antialiased bilinear resampling
 * (libImaging/Resample.c), including its 22-bit fixed-point coefficients and
 * uint8 rounding between the horizontal and vertical passes. Browser canvas
 * scaling uses different filters and would shift the model's inputs.
 */

export const RESIZE_SIZE = 332;
export const INPUT_SIZE = 300;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

const PRECISION_BITS = 22; // 32 - 8 - 2, as in Pillow for 8-bit images
const PRECISION_SCALE = 1 << PRECISION_BITS;
const HALF = 1 << (PRECISION_BITS - 1);

function bilinearFilter(x) {
  x = Math.abs(x);
  return x < 1 ? 1 - x : 0;
}

/** Per-output-pixel source ranges and integer weights (Pillow precompute_coeffs). */
function computeCoeffs(inSize, outSize) {
  const scale = inSize / outSize;
  const filterScale = Math.max(scale, 1);
  const support = filterScale; // bilinear support is 1.0
  const bounds = new Int32Array(outSize * 2);
  const weights = [];

  for (let xx = 0; xx < outSize; xx++) {
    const center = (xx + 0.5) * scale;
    const xmin = Math.max(Math.trunc(center - support + 0.5), 0);
    const xmax = Math.min(Math.trunc(center + support + 0.5), inSize) - xmin;

    const k = new Float64Array(xmax);
    let total = 0;
    for (let x = 0; x < xmax; x++) {
      k[x] = bilinearFilter((x + xmin - center + 0.5) / filterScale);
      total += k[x];
    }
    const kInt = new Int32Array(xmax);
    for (let x = 0; x < xmax; x++) {
      const w = total !== 0 ? k[x] / total : k[x];
      kInt[x] = Math.trunc(w * PRECISION_SCALE + (w < 0 ? -0.5 : 0.5));
    }
    bounds[xx * 2] = xmin;
    bounds[xx * 2 + 1] = xmax;
    weights.push(kInt);
  }
  return { bounds, weights };
}

function clip8(sum) {
  const v = Math.floor(sum / PRECISION_SCALE);
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/** torchvision's Resize(int): shorter side -> size, longer side truncated. */
export function resizedDimensions(width, height, size = RESIZE_SIZE) {
  if (width <= height) {
    return { width: size, height: Math.trunc((size * height) / width) };
  }
  return { width: Math.trunc((size * width) / height), height: size };
}

/** Python's round(): halves go to the nearest even integer. */
function roundHalfEven(x) {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/**
 * Resize + center-crop an RGBA image to INPUT_SIZE x INPUT_SIZE RGB uint8.
 * Only the output pixels inside the crop window are computed, which gives the
 * same result as resizing the whole image and then cropping.
 *
 * @param {Uint8Array|Uint8ClampedArray} rgba - source pixels, 4 bytes per pixel
 * @returns {Uint8Array} RGB pixels, length INPUT_SIZE * INPUT_SIZE * 3
 */
export function resizeAndCrop(rgba, width, height) {
  const out = resizedDimensions(width, height);
  const top = roundHalfEven((out.height - INPUT_SIZE) / 2);
  const left = roundHalfEven((out.width - INPUT_SIZE) / 2);

  const horiz = computeCoeffs(width, out.width);
  const vert = computeCoeffs(height, out.height);

  // Source rows needed by the vertical pass for the cropped output rows
  const rowStart = vert.bounds[top * 2];
  const lastRow = top + INPUT_SIZE - 1;
  const rowEnd = vert.bounds[lastRow * 2] + vert.bounds[lastRow * 2 + 1];

  // Horizontal pass: source rows [rowStart, rowEnd) x cropped output columns
  const tmpRows = rowEnd - rowStart;
  const tmp = new Uint8Array(tmpRows * INPUT_SIZE * 3);
  for (let y = 0; y < tmpRows; y++) {
    const srcRow = (y + rowStart) * width * 4;
    for (let cx = 0; cx < INPUT_SIZE; cx++) {
      const xx = cx + left;
      const xmin = horiz.bounds[xx * 2];
      const xmax = horiz.bounds[xx * 2 + 1];
      const k = horiz.weights[xx];
      let r = HALF, g = HALF, b = HALF;
      for (let x = 0; x < xmax; x++) {
        const p = srcRow + (x + xmin) * 4;
        r += rgba[p] * k[x];
        g += rgba[p + 1] * k[x];
        b += rgba[p + 2] * k[x];
      }
      const t = (y * INPUT_SIZE + cx) * 3;
      tmp[t] = clip8(r);
      tmp[t + 1] = clip8(g);
      tmp[t + 2] = clip8(b);
    }
  }

  // Vertical pass on the cropped columns
  const rgb = new Uint8Array(INPUT_SIZE * INPUT_SIZE * 3);
  for (let cy = 0; cy < INPUT_SIZE; cy++) {
    const yy = cy + top;
    const ymin = vert.bounds[yy * 2] - rowStart;
    const ymax = vert.bounds[yy * 2 + 1];
    const k = vert.weights[yy];
    for (let cx = 0; cx < INPUT_SIZE; cx++) {
      let r = HALF, g = HALF, b = HALF;
      for (let y = 0; y < ymax; y++) {
        const t = ((y + ymin) * INPUT_SIZE + cx) * 3;
        r += tmp[t] * k[y];
        g += tmp[t + 1] * k[y];
        b += tmp[t + 2] * k[y];
      }
      const o = (cy * INPUT_SIZE + cx) * 3;
      rgb[o] = clip8(r);
      rgb[o + 1] = clip8(g);
      rgb[o + 2] = clip8(b);
    }
  }
  return rgb;
}

/** ToTensor + Normalize: HWC uint8 -> CHW float32. */
export function toNormalizedTensor(rgb) {
  const plane = INPUT_SIZE * INPUT_SIZE;
  const data = new Float32Array(plane * 3);
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) {
      data[c * plane + i] = (rgb[i * 3 + c] / 255 - MEAN[c]) / STD[c];
    }
  }
  return data;
}

export function preprocess(rgba, width, height) {
  return toNormalizedTensor(resizeAndCrop(rgba, width, height));
}

/**
 * Decode an image File/Blob in the browser to RGBA pixels.
 * EXIF orientation is applied, so phone photos come out upright.
 */
export async function decodeImage(blob) {
  const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const canvas = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(bitmap.width, bitmap.height)
    : Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  const result = { data, width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return result;
}
