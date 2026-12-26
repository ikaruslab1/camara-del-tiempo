import type { PhotoMethodId } from '../data/methods';
import { gaussianBlurPixels } from './blur';

export interface FilterOptions {
  /** Only used for Calotipo: renders inverted sepia paper negative. */
  negative?: boolean;
  /** Preview mode uses slightly smaller working buffers for silky mobile FPS. */
  isLivePreview?: boolean;
  /** Optional deterministic seed for Heliografía grain (useful in tests/captures). */
  noiseSeed?: number;
}

/** Fixed luminance midpoint (0..255) for Cianotipia: forces students to seek real contrast. */
export const CYANOTYPE_THRESHOLD = 128;

/** Prussian blue color for bright exposed areas in Cianotipia. */
export const CYANOTYPE_BLUE = { r: 12, g: 77, b: 134 } as const;

/** Crisp paper white for unexposed shadow areas in Cianotipia. */
export const CYANOTYPE_WHITE = { r: 255, g: 255, b: 255 } as const;

/** Configured Gaussian blur radii (in points at reference scale). */
export const CALOTYPE_BLUR_PTS = 3;
export const HELIOGRAPHY_BLUR_PTS = 9;

function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

/** Fast deterministic PRNG (Mulberry32) for organic digital noise in Heliografía. */
function createNoiseGenerator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Daguerrotipo pixel pass:
 * - Preserves full native sharpness
 * - Silver monochrome plate with cool blue-aqua tint
 * - Smooth radial vignette darkening the corners
 */
export function applyDaguerreotypePixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): void {
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const invHalfW = halfW > 0 ? 1 / halfW : 1;
  const invHalfH = halfH > 0 ? 1 / halfH : 1;

  for (let y = 0; y < height; y++) {
    const ny = (y - halfH) * invHalfH;
    const ny2 = ny * ny;
    const rowBase = y * width * 4;

    for (let x = 0; x < width; x++) {
      const idx = rowBase + x * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];

      // Subtle silver-plate S-curve for metallic highlights & deep darks
      const norm = lum / 255;
      const curved = norm * 0.72 + norm * norm * (3 - 2 * norm) * 0.28;

      // Elliptical darkened edges (vignette)
      const nx = (x - halfW) * invHalfW;
      const dist = Math.sqrt(nx * nx + ny2);
      const vignetteSpan = Math.max(0, Math.min(1, (dist - 0.42) / 0.98));
      const vignette = 1 - vignetteSpan * vignetteSpan * 0.68;

      const silver = curved * 255 * vignette;

      // Cool silver-aqua tint
      data[idx] = clampByte(silver * 0.87);
      data[idx + 1] = clampByte(silver * 0.99 + 2 * vignette);
      data[idx + 2] = clampByte(silver * 1.1 + 7 * vignette);
      data[idx + 3] = 255;
    }
  }
}

/**
 * Calotipo pixel pass:
 * - Warm sepia monochrome (either positive or inverted paper negative)
 * - Soft paper tone range
 */
export function applyCalotypePixels(
  data: Uint8ClampedArray,
  negative: boolean,
): void {
  for (let i = 0; i < data.length; i += 4) {
    let lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (negative) {
      lum = 255 - lum;
    }

    const t = lum / 255;

    if (negative) {
      // Waxed paper negative: dark amber-brown where light hit, pale cream where shadowed
      data[i] = clampByte(32 + t * 204);
      data[i + 1] = clampByte(20 + t * 178);
      data[i + 2] = clampByte(12 + t * 138);
    } else {
      // Salted-paper sepia positive
      data[i] = clampByte(34 + t * 208);
      data[i + 1] = clampByte(22 + t * 176);
      data[i + 2] = clampByte(12 + t * 132);
    }
    data[i + 3] = 255;
  }
}

/**
 * Cianotipia pixel pass:
 * - Strict binary threshold (no midtones/grays) at fixed CYANOTYPE_THRESHOLD
 * - Inverted color mapping: bright pixels -> Prussian blue, dark pixels -> white
 */
export function applyCyanotypePixels(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum >= CYANOTYPE_THRESHOLD) {
      data[i] = CYANOTYPE_BLUE.r;
      data[i + 1] = CYANOTYPE_BLUE.g;
      data[i + 2] = CYANOTYPE_BLUE.b;
    } else {
      data[i] = CYANOTYPE_WHITE.r;
      data[i + 1] = CYANOTYPE_WHITE.g;
      data[i + 2] = CYANOTYPE_WHITE.b;
    }
    data[i + 3] = 255;
  }
}

/**
 * Heliografía pixel pass (Vista desde la ventana en Le Gras, 1826):
 * - Monochrome pewter/bitumen grayscale with compressed historical tonal range
 * - Pronounced digital noise + gentle edge darkening
 */
export function applyHeliographyPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  noiseSeed = 1826,
): void {
  const rand = createNoiseGenerator(noiseSeed);
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const invHalfW = halfW > 0 ? 1 / halfW : 1;
  const invHalfH = halfH > 0 ? 1 / halfH : 1;

  for (let y = 0; y < height; y++) {
    const ny = (y - halfH) * invHalfH;
    const ny2 = ny * ny;
    const rowBase = y * width * 4;

    for (let x = 0; x < width; x++) {
      const idx = rowBase + x * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];

      // Flattened early bitumen contrast + subtle edge darkening
      const nx = (x - halfW) * invHalfW;
      const dist = Math.sqrt(nx * nx + ny2);
      const edgeFalloff = 1 - Math.max(0, Math.min(1, (dist - 0.55) / 0.9)) * 0.34;

      // Combine two uniform samples for triangular-distributed organic grain
      const grain = (rand() + rand() - 1) * 58;
      const baseGray = (28 + lum * 0.76) * edgeFalloff + grain;
      const gray = clampByte(baseGray);

      data[idx] = gray;
      data[idx + 1] = gray;
      data[idx + 2] = gray;
      data[idx + 3] = 255;
    }
  }
}

// Reusable scratch canvas for downscale/upscale stages so live preview doesn't allocate per frame
let scratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(width: number, height: number): HTMLCanvasElement {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
  }
  if (scratchCanvas.width !== width || scratchCanvas.height !== height) {
    scratchCanvas.width = width;
    scratchCanvas.height = height;
  }
  return scratchCanvas;
}

function fitWithinMaxEdge(
  width: number,
  height: number,
  maxEdge: number,
): { w: number; h: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { w: width, h: height };
  }
  const scale = maxEdge / longest;
  return {
    w: Math.max(16, Math.round(width * scale)),
    h: Math.max(16, Math.round(height * scale)),
  };
}

/**
 * Renders `sourceCanvas` onto `targetCanvas` with the selected historical process filter.
 */
export function applyMethodFilter(
  sourceCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  methodId: PhotoMethodId,
  options: FilterOptions = {},
): void {
  const outW = targetCanvas.width;
  const outH = targetCanvas.height;
  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || outW === 0 || outH === 0) return;

  if (methodId === 'daguerrotipo') {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sourceCanvas, 0, 0, outW, outH);
    const imgData = ctx.getImageData(0, 0, outW, outH);
    applyDaguerreotypePixels(imgData.data, outW, outH);
    ctx.putImageData(imgData, 0, 0);
    return;
  }

  if (methodId === 'calotipo') {
    // Medium definition + Gaussian blur of 3 pts + sepia (positive or negative)
    const maxEdge = options.isLivePreview ? 420 : 680;
    const { w: workW, h: workH } = fitWithinMaxEdge(outW, outH, maxEdge);
    const work = getScratchCanvas(workW, workH);
    const workCtx = work.getContext('2d', { willReadFrequently: true });
    if (!workCtx) return;

    workCtx.imageSmoothingEnabled = true;
    workCtx.drawImage(sourceCanvas, 0, 0, workW, workH);
    const imgData = workCtx.getImageData(0, 0, workW, workH);

    // 3 pts Gaussian blur scaled proportionally to working resolution
    const blurRadius = Math.max(
      2,
      Math.round(CALOTYPE_BLUR_PTS * (Math.max(workW, workH) / 720)),
    );
    gaussianBlurPixels(imgData.data, workW, workH, blurRadius);
    applyCalotypePixels(imgData.data, Boolean(options.negative));
    workCtx.putImageData(imgData, 0, 0);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(work, 0, 0, outW, outH);
    return;
  }

  if (methodId === 'cianotipia') {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sourceCanvas, 0, 0, outW, outH);
    const imgData = ctx.getImageData(0, 0, outW, outH);
    applyCyanotypePixels(imgData.data);
    ctx.putImageData(imgData, 0, 0);
    return;
  }

  if (methodId === 'heliografia') {
    // Very low definition + Gaussian blur of 9 pts + digital noise + monochrome
    const lowMaxEdge = options.isLivePreview ? 170 : 240;
    const { w: lowW, h: lowH } = fitWithinMaxEdge(outW, outH, lowMaxEdge);
    const work = getScratchCanvas(lowW, lowH);
    const workCtx = work.getContext('2d', { willReadFrequently: true });
    if (!workCtx) return;

    workCtx.imageSmoothingEnabled = true;
    workCtx.drawImage(sourceCanvas, 0, 0, lowW, lowH);
    const lowData = workCtx.getImageData(0, 0, lowW, lowH);

    // 9 pts Gaussian blur scaled proportionally to low-res buffer
    const lowBlurRadius = Math.max(
      2,
      Math.round(HELIOGRAPHY_BLUR_PTS * (Math.max(lowW, lowH) / 720)),
    );
    gaussianBlurPixels(lowData.data, lowW, lowH, lowBlurRadius);
    workCtx.putImageData(lowData, 0, 0);

    // Upscale back to target and apply gentle smoothing + monochrome bitumen noise
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(work, 0, 0, outW, outH);
    const outData = ctx.getImageData(0, 0, outW, outH);

    if (!options.isLivePreview) {
      gaussianBlurPixels(outData.data, outW, outH, 2);
    }

    const seed = options.noiseSeed ?? (options.isLivePreview ? 1826 : Date.now() & 0xffff);
    applyHeliographyPixels(outData.data, outW, outH, seed);
    ctx.putImageData(outData, 0, 0);
  }
}
