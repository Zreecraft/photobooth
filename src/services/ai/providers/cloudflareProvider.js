/**
 * Cloudflare Workers AI Provider
 * Uses FLUX.1 schnell model via backend proxy (avoids CORS).
 * Includes proportional sizing & canvas cover-crop to prevent squishing.
 */

export const providerInfo = {
  id: 'cloudflare',
  name: 'Cloudflare FLUX.1',
  free: true,
  requiresApiKey: true,
  envKey: 'VITE_CF_API_TOKEN',
};

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000';

// Hitung ukuran generate yang PROPORSIONAL ke rasio canvas target
function getGenerationSize(targetWidth, targetHeight, maxSide = 1024) {
  const ratio = targetWidth / targetHeight;
  let genW, genH;

  if (targetWidth >= targetHeight) {
    genW = maxSide;
    genH = Math.round(maxSide / ratio);
  } else {
    genH = maxSide;
    genW = Math.round(maxSide * ratio);
  }

  genW = Math.max(256, Math.round(genW / 32) * 32);
  genH = Math.max(256, Math.round(genH / 32) * 32);

  return { width: genW, height: genH };
}

// Cover-crop: isi PENUH ukuran canvas asli, potong kelebihan dari tengah.
function resizeImageToTarget(dataUrl, width, height) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      const scale = Math.max(width / img.width, height / img.height);
      const sw = width / scale;
      const sh = height / scale;
      const sx = (img.width - sw) / 2;
      const sy = (img.height - sh) / 2;

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export async function generate({ prompt, negativePrompt, width = 1200, height = 1800 }) {
  const cfToken = import.meta.env?.VITE_CF_API_TOKEN;
  const cfAccountId = import.meta.env?.VITE_CF_ACCOUNT_ID;

  if (!cfToken || !cfAccountId) {
    return {
      success: false,
      error: 'VITE_CF_API_TOKEN atau VITE_CF_ACCOUNT_ID belum di-set di file .env',
      provider: 'cloudflare',
    };
  }

  const fullPrompt = prompt + (negativePrompt ? `. Avoid: ${negativePrompt}` : '');
  const genSize = getGenerationSize(width, height);

  try {
    console.log(`[Cloudflare Proxy] Memproses request (Tanpa Auto-Retry)...`);

    const res = await fetch(`${API_BASE}/api/ai/cloudflare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: fullPrompt,
        width: genSize.width,
        height: genSize.height,
      }),
    });

    // Jika rate limit, LANGSUNG berhenti dan kirim error ke layar
    if (res.status === 429) {
      return {
        success: false,
        error: 'Cloudflare sedang rate-limit. Harap tunggu 2-3 menit dan JANGAN klik Generate berulang kali.',
        provider: 'cloudflare',
      };
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Cloudflare HTTP error: ${res.status}`);
    }

    const data = await res.json();

    if (!data.image_url) {
      throw new Error('Respon dari backend proxy tidak memiliki image_url');
    }

    // Crop-fit ke ukuran CANVAS ASLI agar pas persis Paper Size (2R / 4R)
    const imageDataUrl = await resizeImageToTarget(data.image_url, width, height);

    return {
      success: true,
      imageDataUrl,
      provider: 'cloudflare',
    };
  } catch (e) {
    console.warn(`[Cloudflare Proxy] Gagal: ${e.message}`);
    return {
      success: false,
      error: `Cloudflare gagal: ${e.message}. Pastikan backend running (python -m uvicorn main:app --reload)`,
      provider: 'cloudflare',
    };
  }
}

// Default export untuk menjamin kompatibilitas dynamic import Vite
export default {
  providerInfo,
  generate,
};