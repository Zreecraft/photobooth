/**
 * Filter Presets Registry
 * ========================
 * Kumpulan preset filter yang bisa diaplikasikan ke foto user atau frame.
 * Menggunakan Konva.Filters secara internal.
 */
import Konva from 'konva';

/**
 * Custom Sepia Filter (kompatibel dengan format Konva.Filters)
 * Konva filter menerima imageData dan memodifikasinya in-place.
 */
function _sepiaFilter(imageData) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    data[i]     = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189); // Red
    data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168); // Green
    data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131); // Blue
    // Alpha tetap (data[i + 3])
  }
}

export const FILTER_PRESETS = {
  none: {
    label: 'Original',
    filters: [],
    attrs: {},
  },
  grayscale: {
    label: 'Grayscale',
    filters: [Konva.Filters.Grayscale],
    attrs: {},
  },
  sepia: {
    label: 'Sepia',
    filters: [_sepiaFilter],
    attrs: {},
  },
  bright: {
    label: 'Bright',
    filters: [Konva.Filters.Brighten],
    attrs: { brightness: 0.15 },
  },
  dim: {
    label: 'Dim',
    filters: [Konva.Filters.Brighten],
    attrs: { brightness: -0.15 },
  },
  contrast: {
    label: 'High Contrast',
    filters: [Konva.Filters.Contrast],
    attrs: { contrast: 30 },
  },
  blur: {
    label: 'Soft Blur',
    filters: [Konva.Filters.Blur],
    attrs: { blurRadius: 5 },
  },
  sharpen: {
    label: 'Sharpen',
    filters: [Konva.Filters.Enhance],
    attrs: { enhance: 0.4 },
  },
  vintage: {
    label: 'Vintage',
    filters: [_sepiaFilter, Konva.Filters.Brighten],
    attrs: { brightness: -0.05 },
  },
};

/**
 * Helper: dapatkan daftar semua preset sebagai array untuk UI selector
 * @returns {Array<{key: string, label: string}>}
 */
export function getFilterPresetList() {
  return Object.entries(FILTER_PRESETS).map(([key, val]) => ({
    key,
    label: val.label,
  }));
}