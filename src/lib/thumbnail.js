/**
 * Small square JPEG thumbnail (as a data URL) for the meal log. Kept tiny
 * (~5 KB) so many meals fit in localStorage.
 */

const SIZE = 112;
const QUALITY = 0.7;

export async function makeThumbnail(blob) {
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    canvas.getContext('2d').drawImage(
      bitmap,
      (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
      0, 0, SIZE, SIZE
    );
    bitmap.close();
    return canvas.toDataURL('image/jpeg', QUALITY);
  } catch {
    return null; // the meal is still logged, just without a picture
  }
}
