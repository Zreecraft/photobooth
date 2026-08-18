/**
 * Provider Comparison Table
 * =========================
 * 
 * | Provider      | Free? | Cost/Image      | API Key | Speed    | Quality (Structured) | Models                    |
 * |---------------|-------|-----------------|---------|----------|----------------------|---------------------------|
 * | Hugging Face  | Yes   | $0 (rate limit) | Yes     | 3-15s    | High                 | FLUX.1-dev                |
 * | fal.ai        | No    | $0.02-0.04      | Yes     | 2-10s    | High                 | flux-pro, flux-schnell    |
 * | Replicate     | No    | $0.001-0.002/s  | Yes     | 5-30s    | High                 | flux, sdxl, sd3           |
 * | Stability AI  | Trial | $50/5000cr      | Yes     | 3-15s    | High                 | sd3, sd3.5, sdxl          |
 * 
 * Priority Order (current config):
 * 1. Hugging Face (FLUX.1-dev) — Primary, gratis
 * 2. fal.ai (FLUX Pro) — Fallback if HF fails
 * 3. Replicate (FLUX) — Fallback if fal fails
 * 4. Stability AI (SDXL) — Fallback if replicate fails
 */

export const PROVIDER_COMPARISON = [
  {
    id: 'huggingface',
    name: 'FLUX.1-dev (Hugging Face)',
    description: 'Primary provider. Gratis dengan rate limit.',
    free: true,
    costPerImage: '$0',
    speed: '3-15 detik',
    quality: 'High',
    models: ['FLUX.1-dev'],
    requiresApiKey: true,
    envKey: 'VITE_HF_API_KEY',
  },
  {
    id: 'fal',
    name: 'FLUX Pro (fal.ai)',
    description: 'Kualitas terbaik, sangat cepat. Butuh API key.',
    free: false,
    costPerImage: '$0.02-0.04',
    speed: '2-10 detik',
    quality: 'High',
    models: ['fal-ai/flux-pro/v1.1', 'fal-ai/flux-schnell'],
    requiresApiKey: true,
    envKey: 'VITE_FAL_KEY',
  },
  {
    id: 'replicate',
    name: 'FLUX (Replicate)',
    description: 'Fleksibel, banyak model. Butuh API key.',
    free: false,
    costPerImage: '$0.001-0.002/detik',
    speed: '5-30 detik',
    quality: 'High',
    models: ['black-forest-labs/flux-2-pro', 'stability-ai/sdxl'],
    requiresApiKey: true,
    envKey: 'VITE_REPLICATE_TOKEN',
  },
  {
    id: 'stability',
    name: 'Stable Diffusion (Stability AI)',
    description: 'Official SD models. Trial gratis 1000 credits.',
    free: false,
    costPerImage: '~$0.01-0.03',
    speed: '3-15 detik',
    quality: 'High',
    models: ['sd3', 'sd3.5', 'sdxl'],
    requiresApiKey: true,
    envKey: 'VITE_STABILITY_KEY',
  },
];
