/**
 * Together AI Provider
 * Free tier: 1000 images/day with FLUX Schnell.
 * High quality, fast. Routes through backend.
 */

export const providerInfo = {
  id: 'together',
  name: 'FLUX Schnell (Together AI)',
  free: true,
  requiresApiKey: true,
  envKey: 'VITE_TOGETHER_KEY',
};

const API_BASE = 'http://localhost:8000';

export async function generate({ prompt, negativePrompt, width, height }) {
  try {
    const res = await fetch(`${API_BASE}/api/ai/together`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, negative_prompt: negativePrompt || '', width, height }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.detail || `Together AI error: ${res.status}`, provider: 'together' };
    }

    const data = await res.json();
    return { success: true, imageDataUrl: data.image_url, provider: 'together' };
  } catch (e) {
    return { success: false, error: `Together AI gagal: ${e.message}`, provider: 'together' };
  }
}
