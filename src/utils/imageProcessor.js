/**
 * Image Processor Engine (Smart Precision & Grid Clustering)
 * =========================================================
 * Engine terpusat untuk semua operasi image processing di photobooth.
 */
import Konva from 'konva';

// Default 2x2 Grid Coordinates (Fallback jika tidak ada warna magenta & data DB kosong)
export const DEFAULT_PHOTO_SLOTS = [
  { id: 'slot-1', order: 1, x: 80,  y: 330, width: 480, height: 480 },
  { id: 'slot-2', order: 2, x: 640, y: 330, width: 480, height: 480 },
  { id: 'slot-3', order: 3, x: 80,  y: 900, width: 480, height: 480 },
  { id: 'slot-4', order: 4, x: 640, y: 900, width: 480, height: 480 },
];

// ──────────────────────────────────────
// Internal Helpers
// ──────────────────────────────────────

/**
 * Load gambar dari URL/DataURL sebagai HTMLImageElement (CORS Safe via Blob)
 */
const loadImage = async (src) => {
  if (!src) return null;

  if (src.startsWith('data:') || src.startsWith('blob:')) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  try {
    const response = await fetch(src);
    const blob = await response.blob();
    const localUrl = URL.createObjectURL(blob);

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(localUrl);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(localUrl);
        reject(err);
      };
      img.src = localUrl;
    });
  } catch (error) {
    console.error("Gagal mem-fetch gambar via Blob, fallback ke Image standard:", error);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }
};

/**
 * Gambar foto ke canvas dengan efek "object-fit: cover"
 */
const drawImageCover = (ctx, img, x, y, w, h) => {
  const imgRatio = img.width / img.height;
  const slotRatio = w / h;
  let sx, sy, sw, sh;

  if (imgRatio > slotRatio) {
    sh = img.height;
    sw = img.height * slotRatio;
    sx = (img.width - sw) / 2;
    sy = 0;
  } else {
    sw = img.width;
    sh = img.width / slotRatio;
    sx = 0;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
};

/**
 * Ekstrak koordinat slot secara konsisten
 */
const resolveSlotCoords = (slot) => ({
  x: slot.x ?? slot.props_json?.x ?? 0,
  y: slot.y ?? slot.props_json?.y ?? 0,
  w: slot.width ?? slot.props_json?.width ?? slot.w ?? 0,
  h: slot.height ?? slot.props_json?.height ?? slot.h ?? 0,
});

/**
 * Helper: Gambar rounded rectangle path (FIXED BUG)
 */
function _drawRoundedRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ──────────────────────────────────────
// 1. SMART SLOT DETECTOR & CUTOUT
// ──────────────────────────────────────

/**
 * Smart Slot Detector (Grid Sampling & Clustering)
 * Bebas dari glitch 600 layer & tidak pernah melar jadi pita raksasa.
 */
export async function detectSlotsFromColor(frameImageUrl, options = {}) {
  const img = await loadImage(frameImageUrl);
  if (!img) return [];

  const width = options.canvasWidth || img.width;
  const height = options.canvasHeight || img.height;
  const expectedSlotsCount = options.expectedSlotsCount || 4;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height).data;
  const magentaPoints = [];
  const STEP = 10; // Sampling tiap 10px (Kencang & Presisi)

  // 1. Ambil sampel koordinat berwarna Magenta Pink (#FF00FF)
  for (let y = 0; y < height; y += STEP) {
    for (let x = 0; x < width; x += STEP) {
      const p = (y * width + x) * 4;
      const r = imgData[p];
      const g = imgData[p + 1];
      const b = imgData[p + 2];

      if (r > 180 && g < 80 && b > 180) {
        magentaPoints.push({ x, y });
      }
    }
  }

  if (magentaPoints.length === 0) return [];

  // 2. Grouping/Clustering titik-titik koordinat
  const clusters = [];
  const DISTANCE_THRESHOLD = 120;

  for (const pt of magentaPoints) {
    let added = false;
    for (const cluster of clusters) {
      if (
        pt.x >= cluster.minX - DISTANCE_THRESHOLD &&
        pt.x <= cluster.maxX + DISTANCE_THRESHOLD &&
        pt.y >= cluster.minY - DISTANCE_THRESHOLD &&
        pt.y <= cluster.maxY + DISTANCE_THRESHOLD
      ) {
        cluster.minX = Math.min(cluster.minX, pt.x);
        cluster.maxX = Math.max(cluster.maxX, pt.x);
        cluster.minY = Math.min(cluster.minY, pt.y);
        cluster.maxY = Math.max(cluster.maxY, pt.y);
        added = true;
        break;
      }
    }

    if (!added) {
      clusters.push({ minX: pt.x, maxX: pt.x, minY: pt.y, maxY: pt.y });
    }
  }

  // 3. Filter ukuran & susun bentuk kotak
  const validSlots = clusters
    .map((c) => ({
      x: c.minX,
      y: c.minY,
      width: c.maxX - c.minX + STEP,
      height: c.maxY - c.minY + STEP,
      area: (c.maxX - c.minX) * (c.maxY - c.minY),
    }))
    .filter((s) => s.width > 100 && s.height > 100 && s.width < width * 0.8)
    .sort((a, b) => b.area - a.area)
    .slice(0, expectedSlotsCount);

  // 4. Urutkan posisi layout: Atas -> Bawah, Kiri -> Kanan
  validSlots.sort((a, b) => {
    if (Math.abs(a.y - b.y) < 80) return a.x - b.x;
    return a.y - b.y;
  });

  return validSlots.map((slot, idx) => ({
    id: `auto-slot-${idx + 1}`,
    order: idx + 1,
    x: slot.x,
    y: slot.y,
    width: slot.width,
    height: slot.height,
  }));
}

/**
 * Membolongi gambar frame di area slot foto menggunakan koordinat pasti.
 */
export async function cutoutFrame(frameImageUrl, slots = DEFAULT_PHOTO_SLOTS, options = {}) {
  const img = await loadImage(frameImageUrl);
  if (!img) throw new Error('Gagal load frame image');

  const width = options.canvasWidth || 1200;
  const height = options.canvasHeight || 1800;
  const cornerRadius = options.cornerRadius || 0;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.drawImage(img, 0, 0, width, height);

  // Bolongi dengan destination-out
  ctx.globalCompositeOperation = 'destination-out';

  const targetSlots = (slots && slots.length > 0) ? slots : DEFAULT_PHOTO_SLOTS;

  targetSlots.forEach((slot) => {
    const { x, y, w, h } = resolveSlotCoords(slot);

    if (cornerRadius > 0) {
      _drawRoundedRect(ctx, x, y, w, h, cornerRadius);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, w, h);
    }
  });

  ctx.globalCompositeOperation = 'source-over';

  return canvas.toDataURL('image/png');
}

export async function processFrameWithFixedCutout(frameUrl, slots, w, h) {
  return cutoutFrame(frameUrl, slots, { canvasWidth: w, canvasHeight: h });
}

// ──────────────────────────────────────
// 2. APPLY FILTER
// ──────────────────────────────────────

export async function applyFilter(imageUrl, filterPreset, options = {}) {
  if (!filterPreset || !filterPreset.filters || filterPreset.filters.length === 0) {
    return imageUrl;
  }

  const img = await loadImage(imageUrl);
  if (!img) throw new Error('Gagal load image untuk filter');

  const width = options.width || img.width;
  const height = options.height || img.height;

  const konvaImage = new Konva.Image({
    image: img,
    width,
    height,
    filters: filterPreset.filters,
  });

  if (filterPreset.attrs) {
    Object.entries(filterPreset.attrs).forEach(([key, value]) => {
      konvaImage[key](value);
    });
  }

  konvaImage.cache();
  return konvaImage.toDataURL({ pixelRatio: 1 });
}

// ──────────────────────────────────────
// 3. MERGE COMPOSITE
// ──────────────────────────────────────

export async function mergeComposite({
  frameUrl,
  photoUrls = [],
  slots = DEFAULT_PHOTO_SLOTS,
  width = 1200,
  height = 1800,
  photoFilter = null,
  frameFilter = null,
}) {
  const activeSlots = (slots && slots.length > 0) ? slots : DEFAULT_PHOTO_SLOTS;

  const userImgs = await Promise.all(
    photoUrls.map((url) => loadImage(url).catch(() => null))
  );

  const mainCanvas = document.createElement('canvas');
  mainCanvas.width = width;
  mainCanvas.height = height;
  const mainCtx = mainCanvas.getContext('2d');

  const rawOrders = activeSlots.map((s) => s.order || s.props_json?.order || 0);
  const uniqueOrders = [...new Set(rawOrders)];

  activeSlots.forEach((slot, idx) => {
    const slotOrder = slot.order || slot.props_json?.order || idx + 1;
    const photoIdx = uniqueOrders.indexOf(slotOrder);
    const img = photoIdx >= 0 && photoIdx < userImgs.length ? userImgs[photoIdx] : userImgs[idx];

    if (img) {
      const { x, y, w, h } = resolveSlotCoords(slot);
      drawImageCover(mainCtx, img, x, y, w, h);
    }
  });

  if (photoFilter && photoFilter.filters && photoFilter.filters.length > 0) {
    const photoDataUrl = mainCanvas.toDataURL('image/png');
    const filteredUrl = await applyFilter(photoDataUrl, photoFilter, { width, height });
    const filteredImg = await loadImage(filteredUrl);
    mainCtx.clearRect(0, 0, width, height);
    if (filteredImg) mainCtx.drawImage(filteredImg, 0, 0, width, height);
  }

  if (frameUrl) {
    let processedFrameUrl = frameUrl;

    if (frameFilter && frameFilter.filters && frameFilter.filters.length > 0) {
      processedFrameUrl = await applyFilter(frameUrl, frameFilter, { width, height });
    }

    const cutoutUrl = await cutoutFrame(processedFrameUrl, activeSlots, {
      canvasWidth: width,
      canvasHeight: height,
    });

    const cutoutImg = await loadImage(cutoutUrl);
    if (cutoutImg) {
      mainCtx.drawImage(cutoutImg, 0, 0, width, height);
    }
  }

  return mainCanvas.toDataURL('image/png');
}

// ──────────────────────────────────────
// BACKWARD COMPATIBILITY
// ──────────────────────────────────────

export async function makeFrameTransparent(imageUrl, slots) {
  return cutoutFrame(imageUrl, slots);
}

export async function autoCutoutAndDetectHoles(frameImageUrl, options = {}) {
  const detectedSlots = await detectSlotsFromColor(frameImageUrl, options);
  const activeSlots = detectedSlots.length > 0 ? detectedSlots : DEFAULT_PHOTO_SLOTS;
  const processedFrameUrl = await cutoutFrame(frameImageUrl, activeSlots, options);
  return { processedFrameUrl, detectedSlots: activeSlots };
}

export async function processChromaKeyFrame(imageUrl, options = {}) {
  const detectedSlots = await detectSlotsFromColor(imageUrl, options);
  const activeSlots = detectedSlots.length > 0 ? detectedSlots : DEFAULT_PHOTO_SLOTS;
  const processedFrameUrl = await cutoutFrame(imageUrl, activeSlots, options);
  return { processedFrameUrl, detectedSlots: activeSlots };
}