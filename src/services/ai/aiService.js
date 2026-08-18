/**
 * AI Service Orchestrator
 * =======================
 * Mengelola eksekusi AI, dynamic loading provider, pemotongan warna (Green Screen),
 * dan penyesuaian ukuran presisi sesuai kertas (Paper Size).
 */

import { getActiveProviders, isProviderEnabled } from './providerConfig';
import { buildEnhancedPrompt } from './promptBuilder';

const providerModules = {
  cloudflare: () => import('./providers/cloudflareProvider.js'),
  gemini: () => import('./providers/geminiProvider.js'),
  huggingface: () => import('./providers/huggingfaceProvider.js'),
};

// ────────────────────────────────────────────
// Util: Konversi HEX ke RGB
// ────────────────────────────────────────────
function hexToRgb(hex) {
  if (!hex) return [0, 255, 0]; // Default fallback hijau
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [0, 255, 0];
}

// ────────────────────────────────────────────
// Util: Hapus Warna Kotak & Fit Ukuran Kertas Presisi
// ────────────────────────────────────────────
function makeColorTransparent(dataUrl, targetRgb, tolerance = 70, targetWidth = 1200, targetHeight = 1800) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      
      // KUNCI: Paksa ukuran canvas hasil editan sama persis dengan ukuran kertas!
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      
      // Gambarkan gambar AI dengan merentangkannya pas ke targetWidth & targetHeight
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const [tr, tg, tb] = targetRgb;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Hitung jarak warna
        const distance = Math.sqrt((r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2);

        if (distance <= tolerance) {
          data[i + 3] = 0; // Transparan
        }
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}

// ────────────────────────────────────────────
// Fungsi Utama: Generate & Proses Frame
// ────────────────────────────────────────────
export async function generateFrameImage({
  prompt: userPrompt,
  photoSlots = 4,
  width = 1200,
  height = 1800,
  orientation = 'portrait',
  style,
  theme,
  colors,
  mood,
  decorations,
  preferredProvider,
  onProviderChange,
}) {
  if (!userPrompt?.trim() && !theme) {
    return { success: false, error: 'Prompt atau Tema tidak boleh kosong', attempts: [] };
  }

  // 1. Kunci & Sesuaikan Dimensi Berdasarkan Orientasi Kertas
  let targetWidth = Number(width);
  let targetHeight = Number(height);

  if (orientation === 'landscape' && targetWidth < targetHeight) {
    [targetWidth, targetHeight] = [targetHeight, targetWidth];
  } else if (orientation === 'portrait' && targetWidth > targetHeight) {
    [targetWidth, targetHeight] = [targetHeight, targetWidth];
  }

  // 2. Dapatkan prompt AI dan warna target hapus
  const enhanced = buildEnhancedPrompt(userPrompt, photoSlots, orientation, {
    style,
    theme,
    colors,
    mood,
    decorations,
    width: targetWidth,
    height: targetHeight,
  });

  const prompt = enhanced.prompt || userPrompt;
  const negativePrompt = enhanced.negativePrompt || '';
  const boxHex = enhanced.colorScheme?.boxHex || '#00FF00';
  const targetRgb = hexToRgb(boxHex);

  const attempts = [];
  const active = getActiveProviders();
  const activeIds = active.map((p) => p.id);

  let providers = [];
  if (preferredProvider && isProviderEnabled(preferredProvider) && activeIds.includes(preferredProvider)) {
    providers = [preferredProvider, ...activeIds.filter((id) => id !== preferredProvider)];
  } else {
    providers = activeIds;
  }

  if (providers.length === 0) {
    return {
      success: false,
      error: 'Tidak ada provider AI yang aktif di konfigurasi.',
      attempts: [],
    };
  }

  // Hitung aspect ratio terdekat
  const aspectRatio = orientation === 'portrait' ? '9:16' : '16:9';

  // 3. Loop Provider untuk Eksekusi
  for (const providerId of providers) {
    try {
      console.log(`[AI Service] Memproses via provider: ${providerId} (${targetWidth}x${targetHeight})`);
      if (onProviderChange) onProviderChange(providerId);

      const loader = providerModules[providerId];
      if (!loader) continue;

      const mod = await loader();
      const generateFn = mod.generate || (mod.default && mod.default.generate) || mod.default;

      if (typeof generateFn !== 'function') throw new Error(`Fungsi generate tidak valid`);

      // Minta AI generate gambar
      const rawResult = await generateFn({ 
        prompt, 
        negativePrompt, 
        width: targetWidth, 
        height: targetHeight, 
        orientation, 
        aspectRatio 
      });

      const rawUrl = rawResult?.imageDataUrl || rawResult?.url || rawResult?.imageUrl || rawResult;

      if (rawResult && (rawResult.success || typeof rawUrl === 'string')) {
        console.log(`[AI Service] Melubangi warna ${boxHex} & Resizing presisi ke ${targetWidth}x${targetHeight} px...`);
        
        // 4. KUNCI UTAMA: Melubangi warna & Memaksa ukuran presisi pas kertas
        const transparentImageUrl = await makeColorTransparent(
          rawUrl, 
          targetRgb, 
          70, 
          targetWidth, 
          targetHeight
        );

        return {
          success: true,
          imageDataUrl: transparentImageUrl,
          url: transparentImageUrl,      // Alias universal
          imageUrl: transparentImageUrl, // Alias universal
          provider: providerId,
          promptUsed: prompt,
          negativePrompt,
          attempts: [...attempts, { provider: providerId, success: true }],
        };
      }

      const errorMsg = rawResult?.error || 'Gagal tanpa pesan spesifik';
      attempts.push({ provider: providerId, success: false, error: errorMsg });

    } catch (e) {
      const cleanError = (e.message?.includes('429') || e.message?.includes('allocation'))
        ? 'Kapasitas server/kuota harian habis (HTTP 429)'
        : e.message;
      attempts.push({ provider: providerId, success: false, error: cleanError });
    }
  }

  return {
    success: false,
    error: 'Semua provider AI gagal diproses. Silakan ganti provider di Pengaturan.',
    attempts,
  };
}