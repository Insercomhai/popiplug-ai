import { aiProviderManager } from './provider-manager.js';
import { registerAvatarProviders } from './categories/avatar-provider.js';
import { registerChatProviders } from './categories/chat-provider.js';
import { registerImageProviders } from './categories/image-provider.js';
import { registerMusicProviders } from './categories/music-provider.js';
import { registerVideoProviders } from './categories/video-provider.js';
import { registerVoiceProviders } from './categories/voice-provider.js';

let registered = false;

export function getAiProviderManager() {
  if (!registered) {
    registerImageProviders(aiProviderManager);
    registerVideoProviders(aiProviderManager);
    registerVoiceProviders(aiProviderManager);
    registerMusicProviders(aiProviderManager);
    registerAvatarProviders(aiProviderManager);
    registerChatProviders(aiProviderManager);
    registered = true;
  }

  return aiProviderManager;
}

export async function executeAiProvider(category, operation, payload, context) {
  return getAiProviderManager().execute(category, operation, payload, context);
}
