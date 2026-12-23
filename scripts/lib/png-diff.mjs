import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

/**
 * @param {Buffer} buffer
 */
export function decodePng(buffer) {
  return PNG.sync.read(buffer);
}

/**
 * @param {PNG} png
 */
export function encodePng(png) {
  return PNG.sync.write(png);
}

/**
 * @param {number} width
 * @param {number} height
 */
function createPng(width, height) {
  const png = new PNG({ width, height });
  png.data.fill(0);
  return png;
}

/**
 * @param {PNG} source
 * @param {number} width
 * @param {number} height
 */
function padPng(source, width, height) {
  if (source.width === width && source.height === height) {
    return source;
  }
  const padded = createPng(width, height);
  PNG.bitblt(source, padded, 0, 0, source.width, source.height, 0, 0);
  return padded;
}

/**
 * @param {Buffer | null} baseBuffer
 * @param {Buffer | null} headBuffer
 */
export function diffPngBuffers(baseBuffer, headBuffer) {
  if (!baseBuffer && !headBuffer) {
    throw new Error('Cannot diff two missing screenshots.');
  }

  if (!baseBuffer || !headBuffer) {
    const present = decodePng(/** @type {Buffer} */ (baseBuffer || headBuffer));
    return {
      width: present.width,
      height: present.height,
      mismatchedPixels: present.width * present.height,
      mismatchPercent: 100,
      diffPng: encodePng(present),
    };
  }

  const base = decodePng(baseBuffer);
  const head = decodePng(headBuffer);
  const width = Math.max(base.width, head.width);
  const height = Math.max(base.height, head.height);
  const basePadded = padPng(base, width, height);
  const headPadded = padPng(head, width, height);
  const diff = createPng(width, height);
  const mismatchedPixels = pixelmatch(
    basePadded.data,
    headPadded.data,
    diff.data,
    width,
    height,
    { threshold: 0.1 },
  );
  const totalPixels = width * height;
  const mismatchPercent =
    totalPixels === 0 ? 0 : (mismatchedPixels / totalPixels) * 100;

  return {
    width,
    height,
    mismatchedPixels,
    mismatchPercent,
    diffPng: encodePng(diff),
  };
}

/**
 * @param {Buffer} buffer
 */
export function pngToDataUri(buffer) {
  return `data:image/png;base64,${buffer.toString('base64')}`;
}
