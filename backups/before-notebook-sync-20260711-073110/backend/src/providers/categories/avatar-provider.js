import { createReplicateProvider } from '../adapters/replicate.adapter.js';

export function registerAvatarProviders(manager) {
  manager.register(createReplicateProvider({
    id: 'replicate-avatar',
    name: 'Replicate Avatar',
    category: 'avatar',
    model: process.env.REPLICATE_AVATAR_MODEL,
    priority: Number(process.env.REPLICATE_AVATAR_PRIORITY || 20),
    capabilities: ['avatar', 'talking-avatar', 'ai-influencer', 'ai-presenter']
  }));
}
