import { createFalProvider, createStabilityProvider, createComfyUiProvider, createCustomHttpProvider } from '../adapters/http-ai.adapter.js';
import { createOpenAiImageProvider } from '../adapters/openai.adapter.js';
import { createReplicateProvider } from '../adapters/replicate.adapter.js';

export function registerImageProviders(manager) {
  manager.register(createReplicateProvider({
    id: 'replicate-flux',
    name: 'Replicate FLUX',
    category: 'image',
    model: process.env.REPLICATE_FLUX_MODEL || 'black-forest-labs/flux-schnell',
    priority: Number(process.env.REPLICATE_IMAGE_PRIORITY || 20),
    capabilities: ['text-to-image', 'image-to-image', 'upscaler', 'controlnet'],
    defaults: { go_fast: true, num_outputs: 1, aspect_ratio: '1:1', output_format: 'webp', output_quality: 90 }
  }));
  manager.register(createOpenAiImageProvider());
  manager.register(createStabilityProvider());
  manager.register(createFalProvider({ category: 'image', id: 'fal-image', model: process.env.FAL_IMAGE_MODEL || 'fal-ai/flux/dev' }));
  manager.register(createComfyUiProvider());
  manager.register(createCustomHttpProvider());
}
