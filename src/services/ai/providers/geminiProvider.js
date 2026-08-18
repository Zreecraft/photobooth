/**
 * Google Gemini Provider
 * Routes through backend to avoid CORS.
 */

export const providerInfo = {
  id: 'gemini',
  name: 'Gemini Imagen 3',
  free: true,
  requiresApiKey: true,
  envKey: 'VITE_GEMINI_KEY',
};

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000';

export async function generate({ prompt, negativePrompt, width, height }) {
  const geminiKey = import.meta.env?.VITE_GEMINI_KEY;

  if (!geminiKey) {
    return { success: false, error: 'VITE_GEMINI_KEY belum di-set', provider: 'gemini' };
  }

  // Try direct call from browser first
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${geminiKey}`;
    const fullPrompt = prompt + (negativePrompt ? `. Avoid: ${negativePrompt}` : '');

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Generate an image: ${fullPrompt}` }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const candidates = data.candidates || [];
      if (candidates.length > 0) {
        const parts = candidates[0].content?.parts || [];
        for (const part of parts) {
          if (part.inlineData) {
            const b64 = part.inlineData.data;
            const mime = part.inlineData.mimeType || 'image/png';
            return { success: true, imageDataUrl: `data:${mime};base64,${b64}`, provider: 'gemini' };
          }
        }
      }
      return { success: false, error: 'Gemini tidak menghasilkan gambar', provider: 'gemini' };
    } else {
      const err = await res.json().catch(() => ({}));
      const errMsg = err.error?.message || `HTTP ${res.status}`;
      return { success: false, error: errMsg, provider: 'gemini' };
    }
  } catch (e) {
    // Fallback to backend proxy
    try {
      const res = await fetch(`${API_BASE}/api/ai/gemini`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, negative_prompt: negativePrompt || '', width, height }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, error: err.detail || `Gemini error: ${res.status}`, provider: 'gemini' };
      }

      const data = await res.json();
      return { success: true, imageDataUrl: data.image_url, provider: 'gemini' };
    } catch (e2) {
      return { success: false, error: `Gemini gagal: ${e2.message}`, provider: 'gemini' };
    }
  }
}
