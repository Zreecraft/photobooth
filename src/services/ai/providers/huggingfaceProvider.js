/**
 * Hugging Face Multi-Model Provider
 * Tries multiple models/providers via HF Router.
 * Auto-fallback: model 1 gagal → model 2 → model 3 → dst.
 */

export const providerInfo = {
  id: 'huggingface',
  name: 'Hugging Face (Multi-Model)',
  free: true,
  requiresApiKey: true,
};

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000';

// Chain of models to try, in priority order
const HF_MODELS = [
  {
    name: 'FLUX.1-dev (fal-ai)',
    url: 'https://router.huggingface.co/fal-ai/fal-ai/flux/dev',
    format: 'fal-ai',
  },
  {
    name: 'SDXL (hf-inference)',
    url: 'https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-xl-base-1.0',
    format: 'standard',
  },
  {
    name: 'SD 3.5 Medium (hf-inference)',
    url: 'https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-3.5-medium',
    format: 'standard',
  },
  {
    name: 'Qwen-Image (hf-inference)',
    url: 'https://router.huggingface.co/hf-inference/models/Qwen/Qwen-Image',
    format: 'standard',
  },
  {
    name: 'FLUX.1-Krea-dev (hf-inference)',
    url: 'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-Krea-dev',
    format: 'standard',
  },
];

function buildPayload(model, prompt, width, height) {
  if (model.format === 'fal-ai') {
    return {
      prompt: prompt,
      image_size: { width: Math.min(width, 1024), height: Math.min(height, 1024) },
      num_images: 1,
    };
  }
  // standard HF format
  return {
    inputs: prompt,
    parameters: { width: Math.min(width, 1024), height: Math.min(height, 1024) },
  };
}

function extractImageUrl(model, data) {
  if (model.format === 'fal-ai') {
    return data.images?.[0]?.url || null;
  }
  // standard format returns raw image bytes or JSON with URL
  if (data.url) return data.url;
  if (data.image_url) return data.image_url;
  return null;
}

export async function generate({ prompt, negativePrompt, width = 1024, height = 1024 }) {
  const hfKey = import.meta.env?.VITE_HF_API_KEY;

  if (!hfKey) {
    return { success: false, error: 'VITE_HF_API_KEY belum di-set', provider: 'huggingface' };
  }

  const errors = [];

  // Try each model in the chain
  for (const model of HF_MODELS) {
    try {
      const payload = buildPayload(model, prompt, width, height);

      const res = await fetch(model.url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${hfKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 200) {
        const contentType = res.headers.get('content-type') || '';

        // If response is JSON (fal-ai style)
        if (contentType.includes('application/json')) {
          const data = await res.json();
          const imageUrl = extractImageUrl(model, data);
          if (imageUrl) {
            return { success: true, imageDataUrl: imageUrl, provider: 'huggingface', model: model.name };
          }
        }

        // If response is raw image bytes
        if (contentType.includes('image/')) {
          const blob = await res.blob();
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          return { success: true, imageDataUrl: dataUrl, provider: 'huggingface', model: model.name };
        }

        // Try to parse as JSON anyway
        try {
          const data = await res.json();
          const imageUrl = extractImageUrl(model, data);
          if (imageUrl) {
            return { success: true, imageDataUrl: imageUrl, provider: 'huggingface', model: model.name };
          }
          // Maybe it's raw base64 in JSON
          if (data.image_bytes || data.b64_json) {
            const b64 = data.image_bytes || data.b64_json;
            return { success: true, imageDataUrl: `data:image/png;base64,${b64}`, provider: 'huggingface', model: model.name };
          }
        } catch {}

        errors.push(`${model.name}: unexpected response format`);
      } else {
        let errMsg = `HTTP ${res.status}`;
        try {
          const errData = await res.json();
          errMsg = errData.error || errData.detail || errMsg;
        } catch {}
        errors.push(`${model.name}: ${errMsg}`);

        // If 402 (Payment Required) or 429 (Rate Limit) or 410 (Gone), try next model
        if (res.status === 402 || res.status === 429 || res.status === 410 || res.status === 403) {
          continue;
        }
        // For other errors, also try next model
        continue;
      }
    } catch (e) {
      errors.push(`${model.name}: ${e.message}`);
      continue;
    }
  }

  // All models failed, try backend proxy as last resort
  try {
    const res = await fetch(`${API_BASE}/api/ai/huggingface`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        negative_prompt: negativePrompt || '',
        width: Math.min(width, 1024),
        height: Math.min(height, 1024),
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.image_url) {
        return { success: true, imageDataUrl: data.image_url, provider: 'huggingface', model: 'backend-proxy' };
      }
    }
  } catch (e) {
    errors.push(`backend-proxy: ${e.message}`);
  }

  return {
    success: false,
    error: `Semua model HF gagal: ${errors.join(' | ')}`,
    provider: 'huggingface',
  };
}
