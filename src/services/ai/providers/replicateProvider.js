/**
 * Replicate Provider
 * Flexible, many models (FLUX, SDXL, SD3). Requires API key.
 * Cost: ~$0.001-0.002/second GPU. Speed: 5-30 seconds.
 */

export const providerInfo = {
  id: 'replicate',
  name: 'FLUX (Replicate)',
  free: false,
  requiresApiKey: true,
  envKey: 'VITE_REPLICATE_TOKEN',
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
  const apiKey = import.meta.env?.VITE_REPLICATE_TOKEN || localStorage.getItem('REPLICATE_TOKEN');
  if (!apiKey) {
    return { success: false, error: 'VITE_REPLICATE_TOKEN belum di-set di .env', provider: 'replicate' };
  }

  try {
    // Use FLUX via Replicate
    const res = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-2-pro/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'wait',
      },
      body: JSON.stringify({
        input: {
          prompt,
          negative_prompt: negativePrompt || '',
          aspect_ratio: getAspect(width, height),
          output_format: 'png',
          output_quality: 90,
          num_outputs: 1,
        },
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.detail || `Replicate error: ${res.status}`, provider: 'replicate' };
    }

    const data = await res.json();
    const output = data?.output;
    const imageUrl = Array.isArray(output) ? output[0] : output;
    if (!imageUrl) return { success: false, error: 'Tidak ada gambar dari Replicate', provider: 'replicate' };

    return { success: true, imageDataUrl: imageUrl, provider: 'replicate' };
  } catch (e) {
    return { success: false, error: `Replicate gagal: ${e.message}`, provider: 'replicate' };
  }
}
