import type { PhotoMethodId } from '../data/methods';
import { applyMethodFilter } from './filters';
import {
  composeDaguerreotypeGoldFrame,
  createDaguerreotypeFrameOverlay,
  getDaguerreotypeFrameMetrics,
  type FrameLayoutMetrics,
} from './daguerreotypeFrame';

export interface CaptureResult {
  methodId: PhotoMethodId;
  primaryCanvas: HTMLCanvasElement;
  /** Present for Calotipo: the initial inverted sepia paper negative. */
  negativeCanvas?: HTMLCanvasElement;
  /** Present for Daguerrotipo: raw filtered plate & transparent antique gold frame for insertion animation. */
  daguerreotypeParts?: {
    plateCanvas: HTMLCanvasElement;
    frameOverlayCanvas: HTMLCanvasElement;
    metrics: FrameLayoutMetrics;
  };
}

/**
 * Runs the final high-quality processing pipeline for a captured or uploaded frame:
 * - Daguerrotipo: silver-aqua + vignette + aged antique gold metal frame
 * - Calotipo: generates both sepia negative and sepia positive (3 pts Gaussian blur)
 * - Cianotipia: fixed binary threshold + inverted cyanotype blue/white
 * - Heliografía: low-res + 9 pts Gaussian blur + digital noise + monochrome
 */
export function processCapturedImage(
  rawCanvas: HTMLCanvasElement,
  methodId: PhotoMethodId,
): CaptureResult {
  const width = rawCanvas.width;
  const height = rawCanvas.height;

  if (methodId === 'daguerrotipo') {
    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = width;
    plateCanvas.height = height;
    applyMethodFilter(rawCanvas, plateCanvas, 'daguerrotipo', {
      isLivePreview: false,
    });

    const metrics = getDaguerreotypeFrameMetrics(width, height);
    const frameOverlayCanvas = createDaguerreotypeFrameOverlay(width, height);
    const framed = composeDaguerreotypeGoldFrame(plateCanvas, frameOverlayCanvas);

    return {
      methodId,
      primaryCanvas: framed,
      daguerreotypeParts: {
        plateCanvas,
        frameOverlayCanvas,
        metrics,
      },
    };
  }

  if (methodId === 'calotipo') {
    const negativeCanvas = document.createElement('canvas');
    negativeCanvas.width = width;
    negativeCanvas.height = height;
    applyMethodFilter(rawCanvas, negativeCanvas, 'calotipo', {
      negative: true,
      isLivePreview: false,
    });

    const positiveCanvas = document.createElement('canvas');
    positiveCanvas.width = width;
    positiveCanvas.height = height;
    applyMethodFilter(rawCanvas, positiveCanvas, 'calotipo', {
      negative: false,
      isLivePreview: false,
    });

    return {
      methodId,
      primaryCanvas: positiveCanvas,
      negativeCanvas,
    };
  }

  const output = document.createElement('canvas');
  output.width = width;
  output.height = height;
  applyMethodFilter(rawCanvas, output, methodId, {
    isLivePreview: false,
  });

  return {
    methodId,
    primaryCanvas: output,
  };
}

/**
 * Loads an uploaded image file into an HTMLCanvasElement capped at 1440px on its longest side.
 */
export function loadUploadedImageToCanvas(
  file: File,
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxLongEdge = 1440;
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      const scale = longest > maxLongEdge ? maxLongEdge / longest : 1;
      const w = Math.max(32, Math.round(img.naturalWidth * scale));
      const h = Math.max(32, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No se pudo inicializar el lienzo de imagen.'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer el archivo de imagen seleccionado.'));
    };

    img.src = url;
  });
}

function buildTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  );
}

/**
 * Triggers a direct download of the given canvas to the user's device.
 */
export function downloadCanvasImage(
  canvas: HTMLCanvasElement,
  filePrefix: string,
): void {
  const filename = `${filePrefix}-${buildTimestamp()}.png`;

  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }, 'image/png');
    return;
  }

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  link.click();
}
