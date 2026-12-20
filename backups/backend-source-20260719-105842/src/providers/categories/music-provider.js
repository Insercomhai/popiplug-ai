import { createMusicProviderAdapter } from '../adapters/http-ai.adapter.js';
import { createReplicateProvider } from '../adapters/replicate.adapter.js';

export function registerMusicProviders(manager) {
  manager.register(createMusicProviderAdapter());
  manager.register(createReplicateProvider({ id: 'replicate-music', name: 'Replicate Music', category: 'music', model: process.env.REPLICATE_MUSIC_MODEL, priority: Number(process.env.REPLICATE_MUSIC_PRIORITY || 70), capabilities: ['music-generator', 'background-music', 'lyrics', 'sound-effects'] }));
}
