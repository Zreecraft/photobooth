/**
 * Layout Helper
 * Compute photo slot positions + QR code for the canvas.
 * Supports grouped orders: multiple slots can share the same order number,
 * so one photo fills all slots with that order.
 */

export function computeLayout(cw, ch, numSlots, orientation) {
  const margin = Math.round(Math.min(cw, ch) * 0.08);
  const slotGap = Math.round(cw * 0.02);
  const qrSize = Math.round(cw * 0.10);
  const bottomMargin = Math.round(ch * 0.06);
  const topMargin = Math.round(ch * 0.04);
  const availableW = cw - 2 * margin;
  const availableH = ch - topMargin - bottomMargin - qrSize - slotGap;

  const slots = [];

  if (numSlots === 1) {
    const w = Math.round(availableW * 0.6);
    const h = Math.round(availableH * 0.7);
    slots.push({ type: 'photo-slot', x: Math.round((cw - w) / 2), y: topMargin + Math.round((availableH - h) / 2), width: w, height: h, rotation: 0, zIndex: 0, order: 1 });
  } else if (numSlots === 2) {
    if (orientation === 'landscape') {
      const w = Math.round((availableW - slotGap) / 2);
      const h = Math.round(availableH * 0.8);
      const y = topMargin + Math.round((availableH - h) / 2);
      slots.push({ type: 'photo-slot', x: margin, y, width: w, height: h, rotation: 0, zIndex: 0, order: 1 });
      slots.push({ type: 'photo-slot', x: margin + w + slotGap, y, width: w, height: h, rotation: 0, zIndex: 1, order: 2 });
    } else {
      const w = Math.round(availableW * 0.85);
      const h = Math.round((availableH - slotGap) / 2);
      const x = Math.round((cw - w) / 2);
      slots.push({ type: 'photo-slot', x, y: topMargin, width: w, height: h, rotation: 0, zIndex: 0, order: 1 });
      slots.push({ type: 'photo-slot', x, y: topMargin + h + slotGap, width: w, height: h, rotation: 0, zIndex: 1, order: 2 });
    }
  } else if (numSlots === 3) {
    // Ditumpuk 1 kolom vertikal ke bawah (bukan 1 besar + 2 nyamping lagi)
    const w = Math.round(availableW * 0.9);
    const h = Math.round((availableH - 2 * slotGap) / 3);
    const x = Math.round((cw - w) / 2);
    for (let i = 0; i < 3; i++) {
      slots.push({
        type: 'photo-slot',
        x,
        y: topMargin + i * (h + slotGap),
        width: w,
        height: h,
        rotation: 0,
        zIndex: i,
        order: i + 1,
      });
    }
  } else if (numSlots === 4) {
    const w = Math.round((availableW - slotGap) / 2);
    const h = Math.round((availableH - slotGap) / 2);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const order = row * 2 + col + 1;
        slots.push({ type: 'photo-slot', x: margin + col * (w + slotGap), y: topMargin + row * (h + slotGap), width: w, height: h, rotation: 0, zIndex: order - 1, order });
      }
    }
  } else if (numSlots === 6) {
    const w = Math.round((availableW - 2 * slotGap) / 3);
    const h = Math.round((availableH - slotGap) / 2);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const order = row * 3 + col + 1;
        slots.push({ type: 'photo-slot', x: margin + col * (w + slotGap), y: topMargin + row * (h + slotGap), width: w, height: h, rotation: 0, zIndex: order - 1, order });
      }
    }
  } else if (numSlots === 9) {
    const w = Math.round((availableW - 2 * slotGap) / 3);
    const h = Math.round((availableH - 2 * slotGap) / 3);
    const orderMap = [
      [1, 2, 3],
      [3, 2, 2],
      [2, 3, 1],
    ];
    let idx = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const order = orderMap[row][col];
        slots.push({ type: 'photo-slot', x: margin + col * (w + slotGap), y: topMargin + row * (h + slotGap), width: w, height: h, rotation: 0, zIndex: idx, order });
        idx++;
      }
    }
  }

  const qr = { type: 'qr-code', x: cw - margin - qrSize, y: ch - bottomMargin - qrSize, width: qrSize, height: qrSize, rotation: 0, zIndex: 999 };

  return { slots, qr };
}

export function getUniquePhotoCount(elements) {
  const slots = elements.filter(e => e.type === 'photo-slot');
  const orders = new Set(slots.map(s => s.order || s.props_json?.order));
  return orders.size;
}

export function mapPhotosToSlots(capturedPhotos, photoSlots) {
  const result = [];
  const sorted = [...photoSlots].sort((a, b) => ((a.order || a.props_json?.order) || 0) - ((b.order || b.props_json?.order) || 0));
  const orders = [...new Set(sorted.map(s => s.order || s.props_json?.order))];

  for (const slot of sorted) {
    const photoIdx = orders.indexOf(slot.order || slot.props_json?.order);
    if (photoIdx >= 0 && photoIdx < capturedPhotos.length) {
      result.push({ slot, photo: capturedPhotos[photoIdx] });
    } else {
      result.push({ slot, photo: null });
    }
  }
  return result;
}

// ==========================================
// CANVAS CUTOUT & MERGE HELPER
// Menggunakan engine terpusat dari imageProcessor.js
// ==========================================

import { mergeComposite } from '../utils/imageProcessor';

/**
 * Menggabungkan foto user + frame AI menjadi hasil akhir photobooth.
 * Delegasi ke mergeComposite() di imageProcessor.js
 *
 * @param {Object} params
 * @param {string} params.aiFrameUrl - URL/DataURL gambar frame AI
 * @param {string[]} params.userPhotoUrls - Array DataURL foto user
 * @param {Array} params.slots - Array slot foto [{x, y, width, height, order, ...}]
 * @param {number} [params.width=1200] - Lebar canvas output
 * @param {number} [params.height=1800] - Tinggi canvas output
 * @param {Object} [params.photoFilter] - Filter preset untuk foto user (opsional)
 * @param {Object} [params.frameFilter] - Filter preset untuk frame (opsional)
 * @returns {Promise<string>} - DataURL PNG hasil akhir
 */
export async function mergePhotoboothFrame({
  aiFrameUrl,
  userPhotoUrls,
  slots,
  width = 1200,
  height = 1800,
  photoFilter = null,
  frameFilter = null,
}) {
  return mergeComposite({
    frameUrl: aiFrameUrl,
    photoUrls: userPhotoUrls,
    slots,
    width,
    height,
    photoFilter,
    frameFilter,
  });
}