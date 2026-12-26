/**
 * Fast, browser-consistent Gaussian blur approximation using 3-pass separable
 * sliding-window box blur. Operates in O(width * height) regardless of radius
 * and behaves identically on iOS Safari, Android Chrome, and Desktop browsers.
 */

function boxBlurHorizontal(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): void {
  const windowSize = radius * 2 + 1;
  const invWindow = 1 / windowSize;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;

    // Seed initial window using clamped left edge
    for (let dx = -radius; dx <= radius; dx++) {
      const clampedX = Math.max(0, Math.min(width - 1, dx));
      const idx = rowOffset + clampedX * 4;
      sumR += src[idx];
      sumG += src[idx + 1];
      sumB += src[idx + 2];
    }

    for (let x = 0; x < width; x++) {
      const dstIdx = rowOffset + x * 4;
      dst[dstIdx] = Math.round(sumR * invWindow);
      dst[dstIdx + 1] = Math.round(sumG * invWindow);
      dst[dstIdx + 2] = Math.round(sumB * invWindow);
      dst[dstIdx + 3] = src[dstIdx + 3];

      const removeX = Math.max(0, x - radius);
      const addX = Math.min(width - 1, x + radius + 1);
      const remIdx = rowOffset + removeX * 4;
      const addIdx = rowOffset + addX * 4;

      sumR += src[addIdx] - src[remIdx];
      sumG += src[addIdx + 1] - src[remIdx + 1];
      sumB += src[addIdx + 2] - src[remIdx + 2];
    }
  }
}

function boxBlurVertical(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): void {
  const windowSize = radius * 2 + 1;
  const invWindow = 1 / windowSize;
  const rowStride = width * 4;

  for (let x = 0; x < width; x++) {
    const colOffset = x * 4;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;

    for (let dy = -radius; dy <= radius; dy++) {
      const clampedY = Math.max(0, Math.min(height - 1, dy));
      const idx = clampedY * rowStride + colOffset;
      sumR += src[idx];
      sumG += src[idx + 1];
      sumB += src[idx + 2];
    }

    for (let y = 0; y < height; y++) {
      const dstIdx = y * rowStride + colOffset;
      dst[dstIdx] = Math.round(sumR * invWindow);
      dst[dstIdx + 1] = Math.round(sumG * invWindow);
      dst[dstIdx + 2] = Math.round(sumB * invWindow);
      dst[dstIdx + 3] = src[dstIdx + 3];

      const removeY = Math.max(0, y - radius);
      const addY = Math.min(height - 1, y + radius + 1);
      const remIdx = removeY * rowStride + colOffset;
      const addIdx = addY * rowStride + colOffset;

      sumR += src[addIdx] - src[remIdx];
      sumG += src[addIdx + 1] - src[remIdx + 1];
      sumB += src[addIdx + 2] - src[remIdx + 2];
    }
  }
}

/**
 * Applies a 3-pass separable Gaussian blur approximation in-place on `data`.
 */
export function gaussianBlurPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.round(radius));
  if (r < 1 || width < 2 || height < 2) return;

  // For 3 passes of box blur, ideal box radius per pass ≈ sigma * 0.65
  const passRadius = Math.max(1, Math.round(r * 0.58));
  const temp = new Uint8ClampedArray(data.length);

  for (let pass = 0; pass < 3; pass++) {
    boxBlurHorizontal(data, temp, width, height, passRadius);
    boxBlurVertical(temp, data, width, height, passRadius);
  }
}
