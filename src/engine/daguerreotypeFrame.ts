/**
 * Procedurally renders an authentic 19th-century aged, tarnished, hammered metallic
 * gold-brass Daguerreotype preserver frame & worn leather case.
 *
 * Also exposes `createDaguerreotypeFrameOverlay` (with a transparent inner aperture)
 * so the UI can animate the gold metal frame descending and locking onto the silver plate.
 */

export interface FrameLayoutMetrics {
  frameWidth: number;
  frameHeight: number;
  outerRim: number;
  goldMat: number;
  totalPad: number;
  apertureCut: number;
}

export function getDaguerreotypeFrameMetrics(
  photoW: number,
  photoH: number,
): FrameLayoutMetrics {
  const baseUnit = Math.min(photoW, photoH);
  const outerRim = Math.round(baseUnit * 0.04);
  const goldMat = Math.round(baseUnit * 0.135);
  const totalPad = outerRim + goldMat;
  const apertureCut = Math.round(baseUnit * 0.095);

  return {
    frameWidth: photoW + totalPad * 2,
    frameHeight: photoH + totalPad * 2,
    outerRim,
    goldMat,
    totalPad,
    apertureCut,
  };
}

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function traceCushionAperture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
): void {
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.quadraticCurveTo(cx, y - cut * 0.2, x + w - cut, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + cut);
  ctx.quadraticCurveTo(x + w + cut * 0.16, cy, x + w, y + h - cut);
  ctx.quadraticCurveTo(x + w, y + h, x + w - cut, y + h);
  ctx.quadraticCurveTo(cx, y + h + cut * 0.2, x + cut, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - cut);
  ctx.quadraticCurveTo(x - cut * 0.16, cy, x, y + cut);
  ctx.quadraticCurveTo(x, y, x + cut, y);
  ctx.closePath();
}

/**
 * Draws embossed Victorian repoussé corner scrollwork with directional 3D metallic
 * shadow (bottom-right) and burnished highlight (top-left).
 */
function drawAntiqueCornerScroll(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
  size: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, scaleY);

  const traceScrollPaths = () => {
    ctx.beginPath();
    // Outer acanthus curve
    ctx.moveTo(0, size * 0.78);
    ctx.bezierCurveTo(size * 0.04, size * 0.2, size * 0.2, size * 0.04, size * 0.78, 0);
    // Inner volute spiral
    ctx.moveTo(size * 0.12, size * 0.62);
    ctx.bezierCurveTo(size * 0.14, size * 0.22, size * 0.22, size * 0.14, size * 0.62, size * 0.12);
    // Decorative leaf curl
    ctx.moveTo(size * 0.22, size * 0.44);
    ctx.quadraticCurveTo(size * 0.34, size * 0.34, size * 0.44, size * 0.22);
    ctx.stroke();
  };

  // Recessed oxidation groove shadow
  ctx.save();
  ctx.translate(1.5, 1.5);
  ctx.strokeStyle = 'rgba(34, 20, 6, 0.72)';
  ctx.lineWidth = Math.max(2, size * 0.055);
  ctx.lineCap = 'round';
  traceScrollPaths();
  ctx.restore();

  // Raised burnished gold highlight
  ctx.save();
  ctx.translate(-0.8, -0.8);
  ctx.strokeStyle = 'rgba(244, 219, 148, 0.68)';
  ctx.lineWidth = Math.max(1.4, size * 0.032);
  ctx.lineCap = 'round';
  traceScrollPaths();
  ctx.restore();

  // Stamped aged brass rosette stud
  const rx = size * 0.21;
  const ry = size * 0.21;
  const rr = size * 0.095;
  const studGrad = ctx.createRadialGradient(
    rx - rr * 0.35,
    ry - rr * 0.35,
    rr * 0.1,
    rx,
    ry,
    rr,
  );
  studGrad.addColorStop(0, '#EFE0A8');
  studGrad.addColorStop(0.55, '#9F7A33');
  studGrad.addColorStop(1, '#3D290B');

  ctx.fillStyle = studGrad;
  ctx.beginPath();
  ctx.arc(rx, ry, rr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 16, 4, 0.75)';
  ctx.lineWidth = Math.max(1, size * 0.024);
  ctx.stroke();

  ctx.restore();
}

/**
 * Adds authentic aged metal texture: fine horizontal/diagonal brushing, micro-pitting,
 * dark bronze tarnish blotches, and subtle historical wear scratches.
 */
function applyAgedMetalPatina(
  ctx: CanvasRenderingContext2D,
  matX: number,
  matY: number,
  matW: number,
  matH: number,
  baseUnit: number,
): void {
  const rand = createSeededRandom(1839);

  // 1. Dark oxidized bronze tarnish patches (concentrated organically around corners & crevices)
  for (let i = 0; i < 48; i++) {
    const px = matX + rand() * matW;
    const py = matY + rand() * matH;
    const radius = baseUnit * (0.04 + rand() * 0.11);
    const alpha = 0.06 + rand() * 0.12;
    const isVerdigrisTint = rand() > 0.78;

    const spot = ctx.createRadialGradient(px, py, 0, px, py, radius);
    if (isVerdigrisTint) {
      // Subtle aged olive-bronze oxidation
      spot.addColorStop(0, `rgba(54, 48, 22, ${alpha.toFixed(3)})`);
      spot.addColorStop(1, 'rgba(54, 48, 22, 0)');
    } else {
      // Deep umber tarnish
      spot.addColorStop(0, `rgba(32, 19, 6, ${alpha.toFixed(3)})`);
      spot.addColorStop(1, 'rgba(32, 19, 6, 0)');
    }
    ctx.fillStyle = spot;
    ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
  }

  // 2. Fine brushed metallic grain lines (subtle anisotropic sheen)
  ctx.save();
  ctx.lineWidth = Math.max(0.7, baseUnit * 0.0012);
  const brushCount = Math.min(420, Math.max(180, Math.round(baseUnit * 0.45)));
  for (let i = 0; i < brushCount; i++) {
    const bx = matX + rand() * matW;
    const by = matY + rand() * matH;
    const len = baseUnit * (0.03 + rand() * 0.14);
    const angle = (rand() - 0.5) * 0.35; // mostly horizontal metal-rolling grain
    const bright = rand() > 0.52;

    ctx.strokeStyle = bright
      ? `rgba(248, 226, 160, ${(0.05 + rand() * 0.08).toFixed(3)})`
      : `rgba(38, 22, 6, ${(0.06 + rand() * 0.1).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle) * len, by + Math.sin(angle) * len);
    ctx.stroke();
  }

  // 3. Historical micro-scratches & tiny tarnish pits
  for (let i = 0; i < 65; i++) {
    const sx = matX + rand() * matW;
    const sy = matY + rand() * matH;
    const len = baseUnit * (0.012 + rand() * 0.055);
    const angle = rand() * Math.PI * 2;
    ctx.strokeStyle =
      rand() > 0.35
        ? `rgba(28, 16, 4, ${(0.16 + rand() * 0.18).toFixed(3)})`
        : `rgba(255, 238, 185, ${(0.18 + rand() * 0.16).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.6, baseUnit * 0.0014);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Tiny oxidized pitting specks
  for (let i = 0; i < 240; i++) {
    const px = matX + rand() * matW;
    const py = matY + rand() * matH;
    const r = Math.max(0.6, baseUnit * (0.0008 + rand() * 0.0022));
    ctx.fillStyle =
      rand() > 0.25
        ? `rgba(30, 18, 5, ${(0.18 + rand() * 0.25).toFixed(3)})`
        : `rgba(250, 228, 165, ${(0.15 + rand() * 0.15).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws a 3D stamped rectangular metal bevel (bright top-left, dark bottom-right).
 */
function drawBeveledRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  lineW: number,
  inset: boolean,
): void {
  const lightColor = 'rgba(246, 224, 158, 0.62)';
  const darkColor = 'rgba(34, 20, 6, 0.78)';
  const topLeft = inset ? darkColor : lightColor;
  const bottomRight = inset ? lightColor : darkColor;

  ctx.lineWidth = lineW;

  // Top & Left edges
  ctx.strokeStyle = topLeft;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();

  // Bottom & Right edges
  ctx.strokeStyle = bottomRight;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.stroke();
}

/**
 * Creates a standalone canvas containing ONLY the aged metallic gold Daguerreotype
 * frame with a transparent inner aperture (used both to composite final exports and
 * to animate the frame seating onto the silver plate).
 */
export function createDaguerreotypeFrameOverlay(
  photoW: number,
  photoH: number,
): HTMLCanvasElement {
  const metrics = getDaguerreotypeFrameMetrics(photoW, photoH);
  const { frameWidth: W, frameHeight: H, outerRim, goldMat, totalPad, apertureCut } =
    metrics;
  const baseUnit = Math.min(photoW, photoH);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Worn antique dark leather / gutta-percha outer case rim
  const caseGrad = ctx.createLinearGradient(0, 0, W, H);
  caseGrad.addColorStop(0, '#2B1F15');
  caseGrad.addColorStop(0.35, '#19110A');
  caseGrad.addColorStop(0.75, '#251910');
  caseGrad.addColorStop(1, '#120C07');
  ctx.fillStyle = caseGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle worn leather scuff highlight on outer rim
  drawBeveledRect(ctx, 2, 2, W - 4, H - 4, Math.max(2, baseUnit * 0.004), false);

  // 2. Aged metallic antique gold-brass mat (complex tarnished directional sheen)
  const matX = outerRim;
  const matY = outerRim;
  const matW = W - outerRim * 2;
  const matH = H - outerRim * 2;

  const goldGrad = ctx.createLinearGradient(matX, matY, matX + matW, matY + matH);
  goldGrad.addColorStop(0.0, '#6F501C');
  goldGrad.addColorStop(0.14, '#B99247');
  goldGrad.addColorStop(0.27, '#896627');
  goldGrad.addColorStop(0.42, '#D3B267');
  goldGrad.addColorStop(0.56, '#7C5A21');
  goldGrad.addColorStop(0.72, '#B58D42');
  goldGrad.addColorStop(0.86, '#654617');
  goldGrad.addColorStop(1.0, '#49310E');

  ctx.fillStyle = goldGrad;
  ctx.fillRect(matX, matY, matW, matH);

  // Secondary cross-reflection mimicking uneven hand-burnished 1840s brass sheet
  const crossRefl = ctx.createLinearGradient(matX + matW, matY, matX, matY + matH);
  crossRefl.addColorStop(0.0, 'rgba(24, 14, 4, 0.32)');
  crossRefl.addColorStop(0.32, 'rgba(248, 224, 152, 0.16)');
  crossRefl.addColorStop(0.62, 'rgba(30, 18, 5, 0.24)');
  crossRefl.addColorStop(1.0, 'rgba(232, 198, 120, 0.12)');
  ctx.fillStyle = crossRefl;
  ctx.fillRect(matX, matY, matW, matH);

  // Heavy oxidation vignette darkening the outer edges of the brass plate
  const edgeTarnish = ctx.createRadialGradient(
    W * 0.48,
    H * 0.46,
    baseUnit * 0.24,
    W * 0.5,
    H * 0.5,
    Math.max(W, H) * 0.72,
  );
  edgeTarnish.addColorStop(0, 'rgba(255, 236, 178, 0.12)');
  edgeTarnish.addColorStop(0.65, 'rgba(42, 26, 8, 0.12)');
  edgeTarnish.addColorStop(1, 'rgba(20, 11, 3, 0.56)');
  ctx.fillStyle = edgeTarnish;
  ctx.fillRect(matX, matY, matW, matH);

  // Apply realistic aged metal scratches, brushed grain, and tarnish patina
  ctx.save();
  ctx.beginPath();
  ctx.rect(matX, matY, matW, matH);
  ctx.clip();
  applyAgedMetalPatina(ctx, matX, matY, matW, matH, baseUnit);
  ctx.restore();

  // 3. Stamped 3D brass preserver moldings (outer raised ridge + recessed engraved channel)
  drawBeveledRect(
    ctx,
    matX + 1,
    matY + 1,
    matW - 2,
    matH - 2,
    Math.max(2.5, baseUnit * 0.0055),
    false,
  );

  const ridgeInset1 = Math.round(goldMat * 0.16);
  const ridgeInset2 = Math.round(goldMat * 0.34);

  drawBeveledRect(
    ctx,
    matX + ridgeInset1,
    matY + ridgeInset1,
    matW - ridgeInset1 * 2,
    matH - ridgeInset1 * 2,
    Math.max(2, baseUnit * 0.0045),
    true,
  );

  drawBeveledRect(
    ctx,
    matX + ridgeInset2,
    matY + ridgeInset2,
    matW - ridgeInset2 * 2,
    matH - ridgeInset2 * 2,
    Math.max(2, baseUnit * 0.0045),
    false,
  );

  // Embossed pearl beading inside the recessed antique channel
  const beadInset = Math.round(goldMat * 0.25);
  const beadSpacing = Math.max(11, Math.round(baseUnit * 0.022));
  const beadRadius = Math.max(1.4, baseUnit * 0.003);

  const drawBead = (bx: number, by: number) => {
    ctx.fillStyle = 'rgba(26, 15, 4, 0.72)';
    ctx.beginPath();
    ctx.arc(bx + 0.9, by + 0.9, beadRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(232, 200, 126, 0.75)';
    ctx.beginPath();
    ctx.arc(bx - 0.3, by - 0.3, beadRadius * 0.82, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let bx = matX + beadInset; bx <= matX + matW - beadInset; bx += beadSpacing) {
    drawBead(bx, matY + beadInset);
    drawBead(bx, matY + matH - beadInset);
  }
  for (let by = matY + beadInset + beadSpacing; by < matY + matH - beadInset; by += beadSpacing) {
    drawBead(matX + beadInset, by);
    drawBead(matX + matW - beadInset, by);
  }

  // 4. Four antique repoussé corner ornaments
  const cornerSize = goldMat * 0.68;
  const cornerOffset = ridgeInset2 + goldMat * 0.06;
  drawAntiqueCornerScroll(ctx, matX + cornerOffset, matY + cornerOffset, 1, 1, cornerSize);
  drawAntiqueCornerScroll(
    ctx,
    matX + matW - cornerOffset,
    matY + cornerOffset,
    -1,
    1,
    cornerSize,
  );
  drawAntiqueCornerScroll(
    ctx,
    matX + cornerOffset,
    matY + matH - cornerOffset,
    1,
    -1,
    cornerSize,
  );
  drawAntiqueCornerScroll(
    ctx,
    matX + matW - cornerOffset,
    matY + matH - cornerOffset,
    -1,
    -1,
    cornerSize,
  );

  // 5. Cut out the inner arch-cushion aperture cleanly (making it transparent!)
  const apX = totalPad;
  const apY = totalPad;

  // Raised burnished gold bevel ring right outside the aperture
  ctx.save();
  traceCushionAperture(ctx, apX - 7, apY - 7, photoW + 14, photoH + 14, apertureCut + 6);
  ctx.strokeStyle = 'rgba(34, 20, 6, 0.72)';
  ctx.lineWidth = Math.max(4, baseUnit * 0.009);
  ctx.stroke();

  traceCushionAperture(ctx, apX - 4, apY - 4, photoW + 8, photoH + 8, apertureCut + 3);
  const lipGrad = ctx.createLinearGradient(apX, apY, apX + photoW, apY + photoH);
  lipGrad.addColorStop(0, '#F1D996');
  lipGrad.addColorStop(0.45, '#9F7930');
  lipGrad.addColorStop(0.75, '#E4C476');
  lipGrad.addColorStop(1, '#4C3310');
  ctx.strokeStyle = lipGrad;
  ctx.lineWidth = Math.max(4, baseUnit * 0.0085);
  ctx.stroke();
  ctx.restore();

  // Punch transparent window through the brass mat
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  traceCushionAperture(ctx, apX, apY, photoW, photoH, apertureCut);
  ctx.fill();
  ctx.restore();

  // Deep cast shadow falling slightly INSIDE the aperture edge (stays translucent over photo!)
  ctx.save();
  traceCushionAperture(ctx, apX, apY, photoW, photoH, apertureCut);
  ctx.clip();
  ctx.shadowColor = 'rgba(8, 5, 2, 0.85)';
  ctx.shadowBlur = Math.round(baseUnit * 0.032);
  ctx.strokeStyle = 'rgba(26, 15, 4, 0.92)';
  ctx.lineWidth = Math.max(6, baseUnit * 0.014);
  traceCushionAperture(ctx, apX - 2, apY - 2, photoW + 4, photoH + 4, apertureCut + 1);
  ctx.stroke();
  ctx.restore();

  // Crisp oxidized bronze inner rim line
  ctx.save();
  traceCushionAperture(ctx, apX, apY, photoW, photoH, apertureCut);
  ctx.strokeStyle = 'rgba(44, 27, 8, 0.92)';
  ctx.lineWidth = Math.max(2, baseUnit * 0.0042);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

/**
 * Composites the filtered silver-aqua daguerreotype plate cleanly inside the aged metallic
 * gold frame, returning the final downloadable canvas.
 */
export function composeDaguerreotypeGoldFrame(
  photoCanvas: HTMLCanvasElement,
  existingOverlay?: HTMLCanvasElement,
): HTMLCanvasElement {
  const photoW = photoCanvas.width;
  const photoH = photoCanvas.height;
  const metrics = getDaguerreotypeFrameMetrics(photoW, photoH);

  const overlay = existingOverlay ?? createDaguerreotypeFrameOverlay(photoW, photoH);

  const framed = document.createElement('canvas');
  framed.width = metrics.frameWidth;
  framed.height = metrics.frameHeight;

  const ctx = framed.getContext('2d');
  if (!ctx) return photoCanvas;

  // Draw silver plate underneath the aperture window
  ctx.drawImage(photoCanvas, metrics.totalPad, metrics.totalPad, photoW, photoH);

  // Layer the aged metallic gold frame + inner cast shadow over the plate
  ctx.drawImage(overlay, 0, 0);

  return framed;
}
