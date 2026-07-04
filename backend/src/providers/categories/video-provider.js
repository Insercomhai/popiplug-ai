import { createFalProvider, createVideoProviderAdapter } from '../adapters/http-ai.adapter.js';
import { createReplicateProvider } from '../adapters/replicate.adapter.js';

export function registerVideoProviders(manager) {
  manager.register(createReplicateProvider({ id: 'replicate-kling', name: 'Replicate Kling', category: 'video', model: process.env.REPLICATE_KLING_MODEL || 'kwaivgi/kling-v1.6-standard', priority: Number(process.env.REPLICATE_VIDEO_PRIORITY || 20), capabilities: ['text-to-video', 'image-to-video', 'camera-control', 'motion-brush'], defaults: { duration: 5, aspect_ratio: '16:9', negative_prompt: 'low quality, distorted, blurry, watermark' } }));
  manager.register(createReplicateProvider({ id: 'replicate-wan', name: 'Replicate Wan Video', category: 'video', model: process.env.REPLICATE_WAN_MODEL || 'wavespeedai/wan-2.1-i2v-480p', priority: Number(process.env.REPLICATE_WAN_PRIORITY || 30), capabilities: ['image-to-video', 'frame-interpolation', 'video-extend'], defaults: { duration: 5, aspect_ratio: '16:9', negative_prompt: 'low quality, distorted, blurry, watermark' } }));
  manager.register(createFalProvider({ category: 'video', id: 'fal-video', model: process.env.FAL_VIDEO_MODEL || 'fal-ai/ltx-video' }));
  manager.register(createVideoProviderAdapter({ id: 'runway-video', provider: 'runway', name: 'Runway', envUrl: 'RUNWAY_API_URL', modelEnv: 'RUNWAY_MODEL', priority: Number(process.env.RUNWAY_PRIORITY || 55) }));
  manager.register(createVideoProviderAdapter({ id: 'kling-video', provider: 'kling', name: 'Kling', envUrl: 'KLING_API_URL', modelEnv: 'KLING_MODEL', priority: Number(process.env.KLING_PRIORITY || 50) }));
  manager.register(createVideoProviderAdapter({ id: 'pixverse-video', provider: 'pixverse', name: 'PixVerse', envUrl: 'PIXVERSE_API_URL', modelEnv: 'PIXVERSE_MODEL', priority: Number(process.env.PIXVERSE_PRIORITY || 60) }));
}
