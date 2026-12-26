import './styles/main.css';
import { PHOTO_METHODS, getMethodById, type PhotoMethodId } from './data/methods';
import { CameraEngine } from './engine/camera';
import {
  downloadCanvasImage,
  loadUploadedImageToCanvas,
  processCapturedImage,
  type CaptureResult,
} from './engine/capturePipeline';
import { getSpecimenSvg } from './ui/specimenIcons';

type AppView = 'index' | 'camera' | 'result';

// DOM references
const viewIndex = document.getElementById('view-index') as HTMLElement;
const viewCamera = document.getElementById('view-camera') as HTMLElement;
const viewResult = document.getElementById('view-result') as HTMLElement;
const methodGrid = document.getElementById('method-grid') as HTMLElement;

// Camera screen elements
const btnBackIndex = document.getElementById('btn-back-index') as HTMLButtonElement;
const btnCameraInfo = document.getElementById('btn-camera-info') as HTMLButtonElement;
const btnFlipCamera = document.getElementById('btn-flip-camera') as HTMLButtonElement;
const cameraMethodName = document.getElementById('camera-method-name') as HTMLElement;
const cameraMethodHint = document.getElementById('camera-method-hint') as HTMLElement;
const cameraLiveNote = document.getElementById('camera-live-note') as HTMLElement;
const cameraVideo = document.getElementById('camera-video') as HTMLVideoElement;
const cameraCanvas = document.getElementById('camera-canvas') as HTMLCanvasElement;
const exposureOverlay = document.getElementById('exposure-overlay') as HTMLElement;
const exposureStatusText = document.getElementById('exposure-status-text') as HTMLElement;
const exposureBarFill = document.getElementById('exposure-bar-fill') as HTMLElement;
const cameraFallback = document.getElementById('camera-fallback') as HTMLElement;
const cameraFallbackTitle = document.getElementById('camera-fallback-title') as HTMLElement;
const cameraFallbackDesc = document.getElementById('camera-fallback-desc') as HTMLElement;
const btnRetryCamera = document.getElementById('btn-retry-camera') as HTMLButtonElement;
const btnFallbackUpload = document.getElementById('btn-fallback-upload') as HTMLButtonElement;
const btnUploadPhoto = document.getElementById('btn-upload-photo') as HTMLButtonElement;
const btnShutter = document.getElementById('btn-shutter') as HTMLButtonElement;
const shutterRingProgress = document.getElementById(
  'shutter-ring-progress',
) as unknown as SVGCircleElement;

// Result screen elements
const btnResultIndex = document.getElementById('btn-result-index') as HTMLButtonElement;
const btnResultInfo = document.getElementById('btn-result-info') as HTMLButtonElement;
const resultMethodName = document.getElementById('result-method-name') as HTMLElement;
const resultStageLabel = document.getElementById('result-stage-label') as HTMLElement;
const resultImage = document.getElementById('result-image') as HTMLImageElement;
const calotypePositiveLayer = document.getElementById(
  'calotype-positive-layer',
) as HTMLImageElement;
const calotypeExposureWash = document.getElementById('calotype-exposure-wash') as HTMLElement;
const dagMountStage = document.getElementById('dag-mount-stage') as HTMLElement;
const dagPlateLayer = document.getElementById('dag-plate-layer') as HTMLImageElement;
const dagFrameLayer = document.getElementById('dag-frame-layer') as HTMLImageElement;
const stageStatusBadge = document.getElementById('stage-status-badge') as HTMLElement;
const stageStatusText = document.getElementById('stage-status-text') as HTMLElement;
const calotypePanel = document.getElementById('calotype-panel') as HTMLElement;
const calotypeStatusCopy = document.getElementById('calotype-status-copy') as HTMLElement;
const btnDevelopCalotype = document.getElementById('btn-develop-calotype') as HTMLButtonElement;
const calotypeToggle = document.getElementById('calotype-toggle') as HTMLElement;
const btnViewNegative = document.getElementById('btn-view-negative') as HTMLButtonElement;
const btnViewPositive = document.getElementById('btn-view-positive') as HTMLButtonElement;
const resultCaption = document.getElementById('result-caption') as HTMLElement;
const btnRetake = document.getElementById('btn-retake') as HTMLButtonElement;
const btnDownload = document.getElementById('btn-download') as HTMLButtonElement;

// Modal elements
const modalInfo = document.getElementById('modal-info') as HTMLElement;
const modalYear = document.getElementById('modal-year') as HTMLElement;
const modalTitle = document.getElementById('modal-title') as HTMLElement;
const modalInventor = document.getElementById('modal-inventor') as HTMLElement;
const modalHistory = document.getElementById('modal-history') as HTMLElement;
const modalVirtues = document.getElementById('modal-virtues') as HTMLUListElement;
const modalDifficulties = document.getElementById('modal-difficulties') as HTMLUListElement;
const modalTip = document.getElementById('modal-tip') as HTMLElement;
const btnCloseModal = document.getElementById('btn-close-modal') as HTMLButtonElement;
const btnModalOpenCamera = document.getElementById('btn-modal-open-camera') as HTMLButtonElement;

const fileUploadInput = document.getElementById('file-upload-input') as HTMLInputElement;

const SHUTTER_CIRCUMFERENCE = 2 * Math.PI * 38;
const CALOTYPE_REVEAL_MS = 2500;
const DAGUERREOTYPE_MOUNT_MS = 1650;

// App state
let currentView: AppView = 'index';
let activeMethodId: PhotoMethodId = 'daguerrotipo';
let modalMethodId: PhotoMethodId = 'daguerrotipo';
let lastCapture: CaptureResult | null = null;
let calotypeDeveloped = false;
let calotypeViewingNegative = true;
let isCapturing = false;
let isAnimatingResult = false;
let activeTimeouts: number[] = [];

const cameraEngine = new CameraEngine(cameraVideo, cameraCanvas);

function clearPendingAnimations(): void {
  for (const id of activeTimeouts) {
    window.clearTimeout(id);
  }
  activeTimeouts = [];
  isAnimatingResult = false;

  calotypePositiveLayer.hidden = true;
  calotypePositiveLayer.classList.remove('is-exposing');
  calotypeExposureWash.hidden = true;
  calotypeExposureWash.classList.remove('is-exposing');

  dagMountStage.hidden = true;
  dagMountStage.classList.remove('is-mounting');

  stageStatusBadge.hidden = true;
  resultImage.hidden = false;
  btnDownload.disabled = false;
  btnRetake.disabled = false;
  btnDevelopCalotype.disabled = false;
}

function scheduleTimer(fn: () => void, ms: number): void {
  const id = window.setTimeout(fn, ms);
  activeTimeouts.push(id);
}

function setShutterProgress(progress: number): void {
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = SHUTTER_CIRCUMFERENCE * (1 - clamped);
  shutterRingProgress.style.strokeDashoffset = String(offset);
}

function setView(view: AppView): void {
  currentView = view;
  viewIndex.hidden = view !== 'index';
  viewCamera.hidden = view !== 'camera';
  viewResult.hidden = view !== 'result';
}

function renderMethodCards(): void {
  methodGrid.innerHTML = '';

  for (const method of PHOTO_METHODS) {
    const card = document.createElement('article');
    card.className = 'method-card';
    card.innerHTML = `
      <div class="method-card-top">
        <div class="specimen-thumb">${getSpecimenSvg(method.id)}</div>
        <div class="method-meta">
          <div class="method-year-row">
            <h2 class="method-name">${method.name}</h2>
            <span class="method-year">${method.year}</span>
          </div>
          <p class="method-inventor">${method.inventor}</p>
          <p class="method-subtitle">${method.subtitle}</p>
        </div>
      </div>

      <span class="method-constraint">
        <span class="method-dot" style="background:${method.accentColor}"></span>
        ${method.constraintTag}
      </span>

      <div class="method-card-actions">
        <button type="button" class="btn-brass" data-open-method="${method.id}">
          Usar cámara
        </button>
        <button type="button" class="btn-secondary" data-info-method="${method.id}">
          Ficha histórica
        </button>
      </div>
    `;
    methodGrid.appendChild(card);
  }

  methodGrid.querySelectorAll<HTMLButtonElement>('[data-open-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.openMethod as PhotoMethodId;
      void openCameraForMethod(id);
    });
  });

  methodGrid.querySelectorAll<HTMLButtonElement>('[data-info-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.infoMethod as PhotoMethodId;
      openInfoModal(id);
    });
  });
}

function openInfoModal(methodId: PhotoMethodId): void {
  const method = getMethodById(methodId);
  modalMethodId = methodId;

  modalYear.textContent = method.year;
  modalTitle.textContent = method.name;
  modalInventor.textContent = method.inventor;
  modalHistory.textContent = method.history;
  modalTip.textContent = method.tip;

  modalVirtues.innerHTML = method.virtues.map((v) => `<li>${v}</li>`).join('');
  modalDifficulties.innerHTML = method.difficulties
    .map((d) => `<li>${d}</li>`)
    .join('');

  btnModalOpenCamera.textContent =
    currentView === 'index' ? `Abrir ${method.name} en cámara` : 'Cerrar ficha';

  modalInfo.hidden = false;
  btnCloseModal.focus();
}

function closeInfoModal(): void {
  modalInfo.hidden = true;
}

function resetCameraControls(): void {
  isCapturing = false;
  btnShutter.disabled = false;
  btnShutter.classList.remove('is-exposing');
  btnUploadPhoto.disabled = false;
  btnFlipCamera.disabled = false;
  exposureOverlay.hidden = true;
  exposureBarFill.style.width = '0%';
  setShutterProgress(0);
}

async function startCameraStream(): Promise<void> {
  cameraFallback.hidden = true;
  btnShutter.disabled = true;

  try {
    await cameraEngine.start(cameraEngine.getFacingMode());
    btnShutter.disabled = false;
    btnFlipCamera.disabled = false;
  } catch (err) {
    const isInsecureOrigin =
      window.location.protocol !== 'https:' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';

    cameraFallbackTitle.textContent = isInsecureOrigin
      ? 'La cámara requiere conexión segura (HTTPS)'
      : 'No pudimos acceder a la cámara';

    cameraFallbackDesc.textContent = isInsecureOrigin
      ? 'En celulares, el navegador solo habilita la cámara desde direcciones HTTPS. Mientras tanto, puedes probar este proceso subiendo una foto.'
      : err instanceof Error && err.message
        ? `${err.message} Puedes reintentar o subir una imagen desde tu dispositivo.`
        : 'Revisa los permisos de cámara del navegador o sube una imagen de tu dispositivo para probar este proceso.';

    cameraFallback.hidden = false;
    btnShutter.disabled = true;
    btnFlipCamera.disabled = true;
  }
}

async function openCameraForMethod(methodId: PhotoMethodId): Promise<void> {
  clearPendingAnimations();
  const method = getMethodById(methodId);
  activeMethodId = methodId;
  cameraEngine.setMethod(methodId);

  cameraMethodName.textContent = method.name;
  cameraMethodHint.textContent = method.constraintTag;
  cameraLiveNote.textContent = method.liveNote;

  resetCameraControls();
  setView('camera');
  await startCameraStream();
}

function returnToIndex(): void {
  clearPendingAnimations();
  cameraEngine.stop();
  lastCapture = null;
  resetCameraControls();
  setView('index');
}

function renderCanvasIntoResultImg(canvas: HTMLCanvasElement): void {
  resultImage.src = canvas.toDataURL('image/png');
}

function syncCalotypeView(): void {
  if (!lastCapture || lastCapture.methodId !== 'calotipo') return;

  if (calotypeViewingNegative && lastCapture.negativeCanvas) {
    renderCanvasIntoResultImg(lastCapture.negativeCanvas);
    resultStageLabel.textContent = 'Negativo en papel (sepia)';
    btnDownload.textContent = 'Descargar negativo';
    resultCaption.textContent =
      'Negativo de papel: las luces aparecen oscuras y las sombras claras.';
  } else {
    renderCanvasIntoResultImg(lastCapture.primaryCanvas);
    resultStageLabel.textContent = 'Copia positivada';
    btnDownload.textContent = 'Descargar positivo';
    resultCaption.textContent = getMethodById('calotipo').resultCaption;
  }

  btnViewNegative.classList.toggle('is-selected', calotypeViewingNegative);
  btnViewPositive.classList.toggle('is-selected', !calotypeViewingNegative);
}

function showResultView(capture: CaptureResult): void {
  clearPendingAnimations();
  const method = getMethodById(capture.methodId);
  lastCapture = capture;

  cameraEngine.stop();
  resetCameraControls();

  resultMethodName.textContent = method.name;

  if (capture.methodId === 'calotipo' && capture.negativeCanvas) {
    calotypeDeveloped = false;
    calotypeViewingNegative = true;

    calotypePanel.hidden = false;
    btnDevelopCalotype.hidden = false;
    calotypeToggle.hidden = true;
    calotypeStatusCopy.textContent =
      'El calotipo captura primero un negativo en papel. Pulsa el botón para exponer progresivamente la imagen real.';

    syncCalotypeView();
  } else {
    calotypePanel.hidden = true;
    resultStageLabel.textContent = method.hasGoldFrame
      ? 'Placa montada en marco de oro antiguo'
      : 'Resultado final';
    btnDownload.textContent = method.hasGoldFrame
      ? 'Exportar en marco de oro'
      : 'Descargar foto';
    resultCaption.textContent = method.resultCaption;
    renderCanvasIntoResultImg(capture.primaryCanvas);
  }

  setView('result');
}

async function handleShutterPress(): Promise<void> {
  if (isCapturing || !cameraEngine.isRunning()) return;

  const method = getMethodById(activeMethodId);
  isCapturing = true;
  btnShutter.disabled = true;
  btnUploadPhoto.disabled = true;
  btnFlipCamera.disabled = true;

  if (method.exposureMs > 0) {
    btnShutter.classList.add('is-exposing');
    exposureOverlay.hidden = false;
    exposureStatusText.textContent = `Mantén firme · ${(method.exposureMs / 1000).toFixed(1)} s`;
  }

  try {
    const rawCanvas = await cameraEngine.captureRawFrame(
      method.exposureMs,
      ({ progress, remainingSec }) => {
        setShutterProgress(progress);
        exposureBarFill.style.width = `${Math.round(progress * 100)}%`;
        exposureStatusText.textContent = `Mantén firme · ${remainingSec.toFixed(1)} s`;
      },
    );

    const processed = processCapturedImage(rawCanvas, activeMethodId);
    showResultView(processed);
  } catch {
    resetCameraControls();
  }
}

async function handleFileUpload(file: File): Promise<void> {
  try {
    const rawCanvas = await loadUploadedImageToCanvas(file);
    const processed = processCapturedImage(rawCanvas, activeMethodId);
    showResultView(processed);
  } catch (err) {
    cameraFallbackTitle.textContent = 'No se pudo procesar la imagen';
    cameraFallbackDesc.textContent =
      err instanceof Error ? err.message : 'Intenta con otra imagen JPG o PNG.';
    cameraFallback.hidden = false;
  } finally {
    fileUploadInput.value = '';
  }
}

/**
 * Progressive darkroom exposure reveal for Calotipo:
 * Keeps the negative visible underneath while the real positive image gradually
 * emerges and deepens over 2.5 seconds like a contact print exposing under light.
 */
function handleDevelopCalotype(): void {
  if (
    !lastCapture ||
    lastCapture.methodId !== 'calotipo' ||
    calotypeDeveloped ||
    isAnimatingResult
  ) {
    return;
  }

  isAnimatingResult = true;
  btnDevelopCalotype.disabled = true;
  btnDownload.disabled = true;
  btnRetake.disabled = true;

  resultStageLabel.textContent = 'Exponiendo copia por contacto...';
  stageStatusText.textContent = 'Exponiendo imagen desde el negativo...';
  stageStatusBadge.hidden = false;

  // Prepare the real positive image directly over the negative
  calotypePositiveLayer.src = lastCapture.primaryCanvas.toDataURL('image/png');
  calotypePositiveLayer.hidden = false;
  calotypeExposureWash.hidden = false;

  // Force reflow so keyframe animation reliably starts from 0%
  calotypePositiveLayer.classList.remove('is-exposing');
  calotypeExposureWash.classList.remove('is-exposing');
  void calotypePositiveLayer.offsetWidth;
  calotypePositiveLayer.classList.add('is-exposing');
  calotypeExposureWash.classList.add('is-exposing');

  scheduleTimer(() => {
    stageStatusText.textContent = 'Revelando tonos en papel salado...';
  }, Math.round(CALOTYPE_REVEAL_MS * 0.45));

  scheduleTimer(() => {
    calotypeDeveloped = true;
    calotypeViewingNegative = false;
    isAnimatingResult = false;

    calotypePositiveLayer.hidden = true;
    calotypePositiveLayer.classList.remove('is-exposing');
    calotypeExposureWash.hidden = true;
    calotypeExposureWash.classList.remove('is-exposing');
    stageStatusBadge.hidden = true;

    btnDevelopCalotype.hidden = true;
    btnDevelopCalotype.disabled = false;
    btnDownload.disabled = false;
    btnRetake.disabled = false;
    calotypeToggle.hidden = false;
    calotypeStatusCopy.textContent =
      'Fotografía positivada. Puedes alternar entre el negativo y el positivo para comparar o descargar cualquiera de los dos.';

    syncCalotypeView();
  }, CALOTYPE_REVEAL_MS);
}

/**
 * Plays the antique gold-frame insertion animation when exporting a Daguerrotipo,
 * seating the silver plate and locking the aged metallic frame over it before downloading.
 */
function runDaguerreotypeExportAnimation(capture: CaptureResult): void {
  const parts = capture.daguerreotypeParts;
  if (!parts) {
    downloadCanvasImage(capture.primaryCanvas, 'daguerrotipo');
    return;
  }

  isAnimatingResult = true;
  btnDownload.disabled = true;
  btnRetake.disabled = true;
  btnDownload.textContent = 'Incrustando en marco...';

  const { frameWidth, frameHeight, totalPad } = parts.metrics;
  const displayedW = resultImage.clientWidth || 320;
  const displayedH = resultImage.clientHeight || Math.round((displayedW * frameHeight) / frameWidth);

  dagMountStage.style.width = `${displayedW}px`;
  dagMountStage.style.height = `${displayedH}px`;

  // Position the unframed silver plate cleanly inside the antique frame's aperture bounds
  const padXPercent = (totalPad / frameWidth) * 100;
  const padYPercent = (totalPad / frameHeight) * 100;
  const plateWPercent = 100 - padXPercent * 2;
  const plateHPercent = 100 - padYPercent * 2;

  dagPlateLayer.style.left = `${padXPercent}%`;
  dagPlateLayer.style.top = `${padYPercent}%`;
  dagPlateLayer.style.width = `${plateWPercent}%`;
  dagPlateLayer.style.height = `${plateHPercent}%`;

  dagPlateLayer.src = parts.plateCanvas.toDataURL('image/png');
  dagFrameLayer.src = parts.frameOverlayCanvas.toDataURL('image/png');

  resultImage.hidden = true;
  dagMountStage.hidden = false;
  stageStatusText.textContent = 'Insertando placa en marco de oro...';
  stageStatusBadge.hidden = false;

  dagMountStage.classList.remove('is-mounting');
  void dagMountStage.offsetWidth;
  dagMountStage.classList.add('is-mounting');

  scheduleTimer(() => {
    stageStatusText.textContent = 'Sellando estuche metálico...';
  }, Math.round(DAGUERREOTYPE_MOUNT_MS * 0.58));

  scheduleTimer(() => {
    downloadCanvasImage(capture.primaryCanvas, 'daguerrotipo');

    dagMountStage.hidden = true;
    dagMountStage.classList.remove('is-mounting');
    stageStatusBadge.hidden = true;
    resultImage.hidden = false;

    isAnimatingResult = false;
    btnDownload.disabled = false;
    btnRetake.disabled = false;
    btnDownload.textContent = 'Exportar en marco de oro';
  }, DAGUERREOTYPE_MOUNT_MS);
}

function handleDownloadCurrent(): void {
  if (!lastCapture || isAnimatingResult) return;

  if (lastCapture.methodId === 'daguerrotipo') {
    runDaguerreotypeExportAnimation(lastCapture);
    return;
  }

  if (lastCapture.methodId === 'calotipo') {
    if (calotypeViewingNegative && lastCapture.negativeCanvas) {
      downloadCanvasImage(lastCapture.negativeCanvas, 'calotipo-negativo');
    } else {
      downloadCanvasImage(lastCapture.primaryCanvas, 'calotipo-positivo');
    }
    return;
  }

  downloadCanvasImage(lastCapture.primaryCanvas, lastCapture.methodId);
}

// Event bindings
btnBackIndex.addEventListener('click', returnToIndex);
btnResultIndex.addEventListener('click', returnToIndex);

btnCameraInfo.addEventListener('click', () => openInfoModal(activeMethodId));
btnResultInfo.addEventListener('click', () => openInfoModal(activeMethodId));

btnCloseModal.addEventListener('click', closeInfoModal);
modalInfo.addEventListener('click', (event) => {
  if (event.target === modalInfo) {
    closeInfoModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modalInfo.hidden) {
    closeInfoModal();
  }
});

btnModalOpenCamera.addEventListener('click', () => {
  const target = modalMethodId;
  closeInfoModal();
  if (currentView === 'index') {
    void openCameraForMethod(target);
  }
});

btnFlipCamera.addEventListener('click', async () => {
  if (isCapturing) return;
  btnFlipCamera.disabled = true;
  try {
    await cameraEngine.toggleFacingMode();
  } catch {
    // Keep existing error handling if device has only one camera
  } finally {
    btnFlipCamera.disabled = !cameraEngine.isRunning();
  }
});

btnRetryCamera.addEventListener('click', () => {
  void startCameraStream();
});

const triggerUploadPicker = () => fileUploadInput.click();
btnUploadPhoto.addEventListener('click', triggerUploadPicker);
btnFallbackUpload.addEventListener('click', triggerUploadPicker);

fileUploadInput.addEventListener('change', () => {
  const file = fileUploadInput.files?.[0];
  if (file) {
    void handleFileUpload(file);
  }
});

btnShutter.addEventListener('click', () => {
  void handleShutterPress();
});

btnDevelopCalotype.addEventListener('click', handleDevelopCalotype);

btnViewNegative.addEventListener('click', () => {
  if (isAnimatingResult) return;
  calotypeViewingNegative = true;
  syncCalotypeView();
});

btnViewPositive.addEventListener('click', () => {
  if (isAnimatingResult) return;
  calotypeViewingNegative = false;
  syncCalotypeView();
});

btnRetake.addEventListener('click', () => {
  void openCameraForMethod(activeMethodId);
});

btnDownload.addEventListener('click', handleDownloadCurrent);

// Stop camera cleanly if tab becomes hidden (saves battery on phones)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && currentView === 'camera') {
    cameraEngine.stop();
  } else if (!document.hidden && currentView === 'camera' && !isCapturing) {
    void startCameraStream();
  }
});

// Initialize app
renderMethodCards();
setView('index');
