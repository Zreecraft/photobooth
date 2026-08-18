/**
 * Provider Configuration
 * Gemini sebagai provider utama.
 */

const providerConfig = [
  {
    id: 'cloudflare',
    name: 'Cloudflare FLUX.1',
    enabled: true,
    priority: 1,
  },
  {
    id: 'gemini',
    name: 'Gemini Imagen 3',
    enabled: false,
    priority: 99,
  },
  {
    id: 'huggingface',
    name: 'Hugging Face (Multi-Model)',
    enabled: false,
    priority: 99,
  },
  {
    id: 'fal',
    name: 'FLUX Pro (fal.ai)',
    enabled: false,
    priority: 99,
  },
];

export function getActiveProviders() {
  return providerConfig
    .filter(p => p.enabled)
    .sort((a, b) => a.priority - b.priority);
}

export function getProviderById(id) {
  return providerConfig.find(p => p.id === id);
}

export function isProviderEnabled(id) {
  const p = providerConfig.find(p => p.id === id);
  return p?.enabled ?? false;
}

export default providerConfig;
