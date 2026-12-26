import { describe, expect, it } from 'vitest';
import { getMethodById } from '../data/methods';
import { gaussianBlurPixels } from './blur';
import {
  CALOTYPE_BLUR_PTS,
  CYANOTYPE_BLUE,
  CYANOTYPE_WHITE,
  HELIOGRAPHY_BLUR_PTS,
  applyCalotypePixels,
  applyCyanotypePixels,
  applyDaguerreotypePixels,
  applyHeliographyPixels,
} from './filters';

function makeSolidBuffer(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  }
  return data;
}

describe('Historical photography configuration & pixel filters', () => {
  it('Configures updated exposure times and Gaussian blur radii accurately', () => {
    expect(getMethodById('daguerrotipo').exposureMs).toBe(20000);
    expect(getMethodById('calotipo').exposureMs).toBe(13000);
    expect(getMethodById('cianotipia').exposureMs).toBe(0);
    expect(getMethodById('heliografia').exposureMs).toBe(30000);

    expect(CALOTYPE_BLUR_PTS).toBe(3);
    expect(HELIOGRAPHY_BLUR_PTS).toBe(9);
  });

  it('Daguerrotipo produces cool silver-aqua tone and darkens corners via vignette', () => {
    const w = 40;
    const h = 40;
    const data = makeSolidBuffer(w, h, 180, 180, 180);

    applyDaguerreotypePixels(data, w, h);

    const centerIdx = (20 * w + 20) * 4;
    const cR = data[centerIdx];
    const cG = data[centerIdx + 1];
    const cB = data[centerIdx + 2];

    expect(cB).toBeGreaterThan(cG);
    expect(cG).toBeGreaterThan(cR);

    const cornerB = data[2];
    expect(cornerB).toBeLessThan(cB * 0.7);
  });

  it('Calotipo produces warm sepia tones and negative inverts brightness', () => {
    const brightPos = makeSolidBuffer(4, 4, 220, 220, 220);
    const brightNeg = makeSolidBuffer(4, 4, 220, 220, 220);

    applyCalotypePixels(brightPos, false);
    applyCalotypePixels(brightNeg, true);

    expect(brightPos[0]).toBeGreaterThan(brightPos[1]);
    expect(brightPos[1]).toBeGreaterThan(brightPos[2]);

    expect(brightNeg[0]).toBeLessThan(90);
    expect(brightPos[0]).toBeGreaterThan(190);
  });

  it('Cianotipia enforces strict binary threshold and inverts light->Prussian blue, dark->white', () => {
    const data = new Uint8ClampedArray([
      200, 200, 200, 255,
      50, 50, 50, 255,
    ]);

    applyCyanotypePixels(data);

    expect([data[0], data[1], data[2]]).toEqual([
      CYANOTYPE_BLUE.r,
      CYANOTYPE_BLUE.g,
      CYANOTYPE_BLUE.b,
    ]);

    expect([data[4], data[5], data[6]]).toEqual([
      CYANOTYPE_WHITE.r,
      CYANOTYPE_WHITE.g,
      CYANOTYPE_WHITE.b,
    ]);
  });

  it('Heliografía outputs strictly monochrome pixels with added digital noise', () => {
    const w = 32;
    const h = 32;
    const data = makeSolidBuffer(w, h, 140, 100, 60);

    applyHeliographyPixels(data, w, h, 1826);

    const uniqueValues = new Set<number>();
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i]).toBe(data[i + 1]);
      expect(data[i + 1]).toBe(data[i + 2]);
      uniqueValues.add(data[i]);
    }

    expect(uniqueValues.size).toBeGreaterThan(15);
  });

  it('gaussianBlurPixels smooths a sharp high-contrast step without zeroing edges', () => {
    const w = 21;
    const h = 21;
    const data = makeSolidBuffer(w, h, 0, 0, 0);
    for (let y = 0; y < h; y++) {
      for (let x = 11; x < w; x++) {
        const idx = (y * w + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
      }
    }

    gaussianBlurPixels(data, w, h, 3);

    const midIdx = (10 * w + 10) * 4;
    expect(data[midIdx]).toBeGreaterThan(40);
    expect(data[midIdx]).toBeLessThan(215);

    const rightIdx = (10 * w + 20) * 4;
    expect(data[rightIdx]).toBeGreaterThan(220);
  });
});
