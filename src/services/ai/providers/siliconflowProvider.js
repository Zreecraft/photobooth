/**
 * SiliconFlow Provider
 * Free tier: 1000 images/day. Supports FLUX, SDXL, etc.
 * Routes through backend.
 */

export const providerInfo = {
  id: 'siliconflow',
  name: 'FLUX Schnell (SiliconFlow)',
  free: true,
  requiresApiKey: true,
  envKey: 'VITE_SF_KEY',
};

const API_BASE = 'http://localhost:8000';

export async function generate({ prompt, negativePrompt, width, height }) {
  try {
    const res = await fetch(`${API_BASE}/api/ai/siliconflow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, negative_prompt: negativePrompt || '', width, height }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.detail || `SiliconFlow error: ${res.status}`, provider: 'siliconflow' };
    }

    const data = await res.json();
    return { success: true, imageDataUrl: data.image_url, provider: 'siliconflow' };
  } catch (e) {
    return { success: false, error: `SiliconFlow gagal: ${e.message}`, provider: 'siliconflow' };
  }
}
