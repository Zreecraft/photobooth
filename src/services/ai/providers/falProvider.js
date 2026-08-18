/**
 * fal.ai Provider
 * Best quality FLUX Pro. Requires API key (VITE_FAL_KEY).
 * Cost: ~$0.02-0.04 per image. Speed: 2-10 seconds.
 */

export const providerInfo = {
  id: 'fal',
  name: 'FLUX Schnell (Fal.ai)',
  free: false,
};

export async function generate({ prompt, width = 1200, height = 1800 }) {
  const FAL_KEY = import.meta.env.VITE_FAL_KEY;

  if (!FAL_KEY) {
    return { 
      success: false, 
      error: 'VITE_FAL_KEY belum terpasang di file .env!' 
    };
  }

  try {
    const response = await fetch('https://fal.run/fal-ai/flux/schnell', {
      method: 'POST',
      headers: {
        'Authorization': `Key ${FAL_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: prompt,
        image_size: { width, height },
        num_inference_steps: 4, // 4 steps sudah sangat cepat & tajam
        enable_safety_checker: false
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Error HTTP ${response.status}`);
    }

    const data = await response.json();
    const imageUrl = data.images?.[0]?.url;

    return {
      success: true,
      imageDataUrl: imageUrl,
      provider: 'fal',
    };
  } catch (error) {
    return {
      success: false,
      error: `Fal.ai gagal: ${error.message}`,
      provider: 'fal',
    };
  }
}