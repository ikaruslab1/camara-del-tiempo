import type { PhotoMethodId } from '../data/methods';
import { applyMethodFilter } from './filters';

export type FacingMode = 'environment' | 'user';

export interface ExposureProgress {
  progress: number; // 0..1
  remainingSec: number;
  framesAccumulated: number;
}

export class CameraEngine {
  private video: HTMLVideoElement;
  private displayCanvas: HTMLCanvasElement;
  private rawCanvas: HTMLCanvasElement;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private facingMode: FacingMode = 'environment';
  private activeMethod: PhotoMethodId = 'daguerrotipo';
  private isExposing = false;
  private cancelExposureFlag = false;

  constructor(video: HTMLVideoElement, displayCanvas: HTMLCanvasElement) {
    this.video = video;
    this.displayCanvas = displayCanvas;
    this.rawCanvas = document.createElement('canvas');
  }

  public getFacingMode(): FacingMode {
    return this.facingMode;
  }

  public isRunning(): boolean {
    return this.stream !== null && this.video.readyState >= 2;
  }

  public setMethod(methodId: PhotoMethodId): void {
    this.activeMethod = methodId;
  }

  public async start(facingMode: FacingMode = this.facingMode): Promise<void> {
    this.stop();
    this.facingMode = facingMode;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(
        'Este navegador no permite acceso a la cámara aquí (en celulares requiere abrirse por HTTPS).',
      );
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
    } catch {
      // Fallback for devices that reject facingMode constraints (e.g., some desktop webcams)
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }

    this.stream = stream;
    this.video.srcObject = stream;
    await this.video.play();

    this.startPreviewLoop();
  }

  public async toggleFacingMode(): Promise<FacingMode> {
    const next: FacingMode =
      this.facingMode === 'environment' ? 'user' : 'environment';
    await this.start(next);
    return next;
  }

  public stop(): void {
    this.cancelExposureFlag = true;
    this.isExposing = false;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }

    this.video.srcObject = null;
  }

  private drawVideoToCanvas(
    target: HTMLCanvasElement,
    maxLongEdge: number,
  ): boolean {
    const vw = this.video.videoWidth;
    const vh = this.video.videoHeight;
    if (!vw || !vh) return false;

    const longest = Math.max(vw, vh);
    const scale = longest > maxLongEdge ? maxLongEdge / longest : 1;
    const w = Math.max(32, Math.round(vw * scale));
    const h = Math.max(32, Math.round(vh * scale));

    if (target.width !== w || target.height !== h) {
      target.width = w;
      target.height = h;
    }

    const ctx = target.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;

    ctx.save();
    if (this.facingMode === 'user') {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(this.video, 0, 0, w, h);
    ctx.restore();
    return true;
  }

  private startPreviewLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }

    const tick = () => {
      if (!this.stream) return;

      if (!this.isExposing && this.video.readyState >= 2) {
        // Keep preview responsive on mobile (~720px long edge)
        const ok = this.drawVideoToCanvas(this.rawCanvas, 720);
        if (ok) {
          if (
            this.displayCanvas.width !== this.rawCanvas.width ||
            this.displayCanvas.height !== this.rawCanvas.height
          ) {
            this.displayCanvas.width = this.rawCanvas.width;
            this.displayCanvas.height = this.rawCanvas.height;
          }
          applyMethodFilter(this.rawCanvas, this.displayCanvas, this.activeMethod, {
            isLivePreview: true,
          });
        }
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  /**
   * Captures a frame cleanly.
   * - When `exposureMs === 0`: captures a single full-resolution frame immediately.
   * - When `exposureMs > 0` (3000 ms Daguerrotipo / 1000 ms Heliografía):
   *   performs real multi-frame exposure averaging so any movement produces genuine motion blur,
   *   while rendering the accumulating average live on the viewfinder!
   */
  public async captureRawFrame(
    exposureMs: number,
    onProgress?: (info: ExposureProgress) => void,
  ): Promise<HTMLCanvasElement> {
    if (!this.isRunning()) {
      throw new Error('La cámara no está activa.');
    }

    // Instant capture (Calotipo / Cianotipia)
    if (exposureMs <= 0) {
      const shot = document.createElement('canvas');
      this.drawVideoToCanvas(shot, 1440);
      return shot;
    }

    // Real long-exposure frame averaging (Daguerrotipo 3 s / Heliografía 1 s)
    this.isExposing = true;
    this.cancelExposureFlag = false;

    // 1080px long edge gives crisp Daguerrotipo detail while keeping 30fps float averaging smooth on phones
    const frameBuf = document.createElement('canvas');
    this.drawVideoToCanvas(frameBuf, 1080);
    const width = frameBuf.width;
    const height = frameBuf.height;
    const pixelCount = width * height;

    const sumR = new Float32Array(pixelCount);
    const sumG = new Float32Array(pixelCount);
    const sumB = new Float32Array(pixelCount);

    const avgCanvas = document.createElement('canvas');
    avgCanvas.width = width;
    avgCanvas.height = height;
    const avgCtx = avgCanvas.getContext('2d', { willReadFrequently: true });
    const avgImage = avgCtx?.createImageData(width, height);

    const startTime = performance.now();
    let frameCount = 0;

    return new Promise<HTMLCanvasElement>((resolve, reject) => {
      const step = (now: number) => {
        if (this.cancelExposureFlag || !this.stream) {
          this.isExposing = false;
          reject(new Error('Exposición cancelada.'));
          return;
        }

        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / exposureMs);
        const remainingSec = Math.max(0, (exposureMs - elapsed) / 1000);

        this.drawVideoToCanvas(frameBuf, 1080);
        const frameCtx = frameBuf.getContext('2d', { willReadFrequently: true });
        if (frameCtx && avgCtx && avgImage) {
          const pixels = frameCtx.getImageData(0, 0, width, height).data;
          frameCount++;
          const invFrames = 1 / frameCount;
          const outData = avgImage.data;

          for (let p = 0, i = 0; p < pixelCount; p++, i += 4) {
            sumR[p] += pixels[i];
            sumG[p] += pixels[i + 1];
            sumB[p] += pixels[i + 2];

            outData[i] = Math.round(sumR[p] * invFrames);
            outData[i + 1] = Math.round(sumG[p] * invFrames);
            outData[i + 2] = Math.round(sumB[p] * invFrames);
            outData[i + 3] = 255;
          }

          avgCtx.putImageData(avgImage, 0, 0);

          // Show the real accumulating blur live inside the viewfinder
          if (
            this.displayCanvas.width !== width ||
            this.displayCanvas.height !== height
          ) {
            this.displayCanvas.width = width;
            this.displayCanvas.height = height;
          }
          applyMethodFilter(avgCanvas, this.displayCanvas, this.activeMethod, {
            isLivePreview: true,
          });
        }

        onProgress?.({
          progress,
          remainingSec,
          framesAccumulated: frameCount,
        });

        if (elapsed >= exposureMs) {
          this.isExposing = false;
          resolve(avgCanvas);
          return;
        }

        requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
    });
  }
}
