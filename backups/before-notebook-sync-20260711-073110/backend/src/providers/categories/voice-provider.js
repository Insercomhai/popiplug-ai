import { createVoiceProviderAdapter } from '../adapters/http-ai.adapter.js';
import { createReplicateProvider } from '../adapters/replicate.adapter.js';

export function registerVoiceProviders(manager) {
  manager.register(createVoiceProviderAdapter());
  manager.register(createReplicateProvider({ id: 'replicate-voice', name: 'Replicate Voice', category: 'voice', model: process.env.REPLICATE_VOICE_MODEL, priority: Number(process.env.REPLICATE_VOICE_PRIORITY || 60), capabilities: ['text-to-speech', 'voice-clone', 'voice-changer', 'dub'] }));
}
