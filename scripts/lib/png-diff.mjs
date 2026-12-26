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

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

/**
 * @param {Buffer} buffer
 */
function readPngDimensions(buffer) {
  if (
    buffer.length >= 24 &&
    buffer.subarray(0, 8).equals(PNG_SIGNATURE) &&
    buffer.toString('ascii', 12, 16) === 'IHDR'
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  const decoded = decodePng(buffer);
  return { width: decoded.width, height: decoded.height };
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
    const presentBuffer = /** @type {Buffer} */ (baseBuffer || headBuffer);
    const { width, height } = readPngDimensions(presentBuffer);
    return {
      width,
      height,
      mismatchedPixels: width * height,
      mismatchPercent: 100,
      diffPng: presentBuffer,
    };
  }

  if (baseBuffer.equals(headBuffer)) {
    const { width, height } = readPngDimensions(baseBuffer);
    return {
      width,
      height,
      mismatchedPixels: 0,
      mismatchPercent: 0,
      diffPng: baseBuffer,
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
