/**
 * Stability AI Provider
 * Official Stable Diffusion models. Requires API key.
 * Trial: 1000 free credits. Cost: ~$0.01-0.03 per image.
 */

export const providerInfo = {
  id: 'stability',
  name: 'Stable Diffusion XL',
  free: false,
  requiresApiKey: true,
  envKey: 'VITE_STABILITY_KEY',
};

function getAspect(w, h) {
  const ratio = w / h;
  if (Math.abs(ratio - 1) < 0.1) return '1:1';
  if (ratio > 1.5) return '16:9';
  if (ratio > 1.1) return '4:3';
  if (ratio < 0.67) return '9:16';
  if (ratio < 0.8) return '3:4';
  return '1:1';
}

export async function generate({ prompt, negativePrompt, width, height }) {
  const apiKey = import.meta.env?.VITE_STABILITY_KEY || localStorage.getItem('STABILITY_KEY');
  if (!apiKey) {
    return { success: false, error: 'VITE_STABILITY_KEY belum di-set di .env', provider: 'stability' };
  }

  try {
    const formData = new FormData();
    formData.append('prompt', prompt);
    formData.append('negative_prompt', negativePrompt || '');
    formData.append('aspect_ratio', getAspect(width, height));
    formData.append('output_format', 'png');

    const res = await fetch('https://api.stability.ai/v2beta/stable-image/generate/sdxl', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'image/*',
      },
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.message || `Stability error: ${res.status}`, provider: 'stability' };
    }

    const blob = await res.blob();
    const imageUrl = URL.createObjectURL(blob);
    return { success: true, imageDataUrl: imageUrl, provider: 'stability' };
  } catch (e) {
    return { success: false, error: `Stability gagal: ${e.message}`, provider: 'stability' };
  }
}
