import { appConfig } from './config';

export const services = [
  { name: 'Image to Video', slug: 'image-to-video', group: 'Video', badge: 'Hot', description: 'Veo, Sora, Seedance, Wan, Kling... All in one.', tone: 'violet' },
  { name: 'Streaming Avatar', slug: 'streaming-avatar', group: 'Featured', description: 'Real-time avatar chat via voice, text, or camera.', tone: 'blue' },
  { name: 'Video Translation', slug: 'video-translation', group: 'Video', description: 'Seamless video translation with realistic lip-syncing.', tone: 'green' },
  { name: 'Face Swap', slug: 'face-swap', group: 'Video', badge: 'New', description: 'Studio-quality face swap with photos and videos.', tone: 'purple' },
  { name: 'Effects', slug: 'effects', group: 'Featured', description: 'One-click templates for instant creative results.', tone: 'orange' },
  { name: 'Text to Video', slug: 'text-to-video', group: 'Video', description: 'Turn your words into studio-quality videos in seconds.' },
  { name: 'Video to Video', slug: 'video-to-video', group: 'Video', description: 'Reimagine any video with a completely new look and style.' },
  { name: 'Character Swap', slug: 'character-swap', group: 'Video', badge: 'New', description: 'Swap the whole character in your video.' },
  { name: 'Avatar Video', slug: 'avatar-video', group: 'Video', badge: 'Unlimited', description: 'Create videos without a camera, just your avatar and script.' },
  { name: 'Convert PPT/PDF to Video', slug: 'ppt-pdf-to-video', group: 'Video', badge: 'Unlimited', description: 'Convert your PPT/PDF to video with AI.' },
  { name: 'Reference to Video', slug: 'reference-to-video', group: 'Video', description: 'Create video from visual references.' },
  { name: 'Popiplug Production', slug: 'popiplug-production', group: 'Video', description: 'Deliver natural, human-edited video at scale.' },
  { name: 'Talking Avatar', slug: 'talking-avatar', group: 'Video', description: 'Rewrite, redub, voice clone and lip-sync.' },
  { name: 'Talking Photo', slug: 'talking-photo', group: 'Video', description: 'Bring any photo to life with AI-powered animation.' },
  { name: 'AI Video Editor', slug: 'ai-video-editor', group: 'Video', description: 'AI-powered editing, effortless pro results.' },
  { name: 'E-commerce Product Ads', slug: 'ecommerce-product-ads', group: 'Video', badge: 'New', description: 'Create e-commerce product showcase ads with AI.' },
  { name: 'Video Enhancer', slug: 'video-enhancer', group: 'Video', description: 'Upscale, sharpen and restore video quality with AI.' },
  { name: 'Image Face Swap', slug: 'image-face-swap', group: 'Image', badge: 'New', description: 'Studio-quality face swap for photos and campaign assets.' },
  { name: 'Image Generator', slug: 'image-generator', group: 'Image', description: 'Generate stunning images with simple prompts.' },
  { name: 'Image to Image', slug: 'image-to-image', group: 'Image', description: 'Edit, swap and transform images with creative control.' },
  { name: 'Background Change', slug: 'background-change', group: 'Image', description: 'Auto-detect the subject and change any background.' },
  { name: 'Jarvis Moderator', slug: 'jarvis-moderator', group: 'Image', description: 'Automate content moderation to cut costs.' },
  { name: 'Product Background', slug: 'product-background', group: 'Image', description: 'Generate clean product backgrounds for marketplaces.' },
  { name: 'Image Upscaler', slug: 'image-upscaler', group: 'Image', description: 'Increase image resolution while preserving details.' },
  { name: 'Object Remover', slug: 'object-remover', group: 'Image', description: 'Remove unwanted objects and clean visual assets.' },
  { name: 'AI Headshot', slug: 'ai-headshot', group: 'Image', description: 'Create polished profile photos and team headshots.' },
  { name: 'Brand Kit Generator', slug: 'brand-kit-generator', group: 'Business', description: 'Generate campaign-ready colors, copy and visuals.' },
  { name: 'Voice Lab', slug: 'voice-lab', group: 'Business', description: 'Generate, clone and modify voices for narration workflows.' },
  { name: 'Voice Clone', slug: 'voice-clone', group: 'Business', description: 'Clone voices for dubbing, avatar and narration workflows.' },
  { name: 'Subtitle Generator', slug: 'subtitle-generator', group: 'Business', description: 'Create accurate captions and subtitle files automatically.' },
  { name: 'Social Clips', slug: 'social-clips', group: 'Business', description: 'Cut long videos into short vertical clips for social media.' },
  { name: 'Campaign Studio', slug: 'campaign-studio', group: 'Business', description: 'Plan, generate and manage complete marketing campaigns.' }
];

export const featuredSlugs = ['image-to-video', 'streaming-avatar', 'video-translation', 'face-swap', 'effects'];

export const productGroups = [
  {
    title: 'Featured',
    layout: 'cards',
    items: featuredSlugs.map((slug) => services.find((service) => service.slug === slug))
  },
  {
    title: 'Video',
    items: services.filter((service) => service.group === 'Video')
  },
  {
    title: 'Image',
    items: services.filter((service) => service.group === 'Image')
  },
  {
    title: 'Business',
    items: services.filter((service) => service.group === 'Business')
  }
];

export const productItems = services;

export function productHref(slug) {
  // Caminho relativo: mantem o clique dentro do mesmo dominio em qualquer
  // ambiente (localhost, preview ou producao), em vez de sair para appUrl.
  return `/pt-pt/apps/${slug}/edit`;
}

export function findProduct(slug) {
  return services.find((item) => item.slug === slug) || services[0];
}


