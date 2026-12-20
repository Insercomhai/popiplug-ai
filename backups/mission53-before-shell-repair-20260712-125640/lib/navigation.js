export const platformNav = [
  { label: 'Home', href: '/', section: 'Platform' },
  { label: 'AI Studio', href: '/app', section: 'Platform' },
  { label: 'Images', href: '/app/image', section: 'Create' },
  { label: 'Videos', href: '/app/video', section: 'Create' },
  { label: 'Avatars', href: '/app/avatar', section: 'Create' },
  { label: 'Models', href: '/models', section: 'Explore' },
  { label: 'Marketplace', href: '/marketplace', section: 'Explore' },
  { label: 'Gallery', href: '/gallery', section: 'Explore' },
  { label: 'Developers', href: '/developers', section: 'Build' },
  { label: 'Docs', href: '/docs', section: 'Build' },
  { label: 'Pricing', href: '/plans', section: 'Business' },
  { label: 'Billing', href: '/billing', section: 'Business' },
  { label: 'Support', href: '/support', section: 'Support' },
  { label: 'Status', href: '/status', section: 'Support' }
];

export const subdomainMap = [
  ['popiplug.com', 'Public website'],
  ['ai.popiplug.com', 'AI application'],
  ['api.popiplug.com', 'Backend API'],
  ['auth.popiplug.com', 'Authentication'],
  ['account.popiplug.com', 'User account'],
  ['studio.popiplug.com', 'Creator studio'],
  ['image.popiplug.com', 'Image tools'],
  ['video.popiplug.com', 'Video tools'],
  ['gallery.popiplug.com', 'Community gallery'],
  ['marketplace.popiplug.com', 'Apps and templates'],
  ['developers.popiplug.com', 'Developer portal'],
  ['docs.popiplug.com', 'Documentation'],
  ['status.popiplug.com', 'Service status'],
  ['billing.popiplug.com', 'Billing'],
  ['plans.popiplug.com', 'Plans']
];

export const routeCatalog = [
  { href: '/', title: 'Homepage', description: 'Public landing page and platform entry point.' },
  { href: '/app', title: 'Studio Dashboard', description: 'Authenticated creator workspace.' },
  { href: '/app/image', title: 'Image Studio', description: 'Image generation and editing workflows.' },
  { href: '/app/video', title: 'Video Studio', description: 'Video generation, motion and campaign tools.' },
  { href: '/app/avatar', title: 'Avatar Studio', description: 'Talking avatar and streaming avatar workflows.' },
  { href: '/models', title: 'Models', description: 'Available AI engines and providers.' },
  { href: '/marketplace', title: 'Marketplace', description: 'Templates, agents, effects and app modules.' },
  { href: '/gallery', title: 'Gallery', description: 'Community creations and recent predictions.' },
  { href: '/developers', title: 'Developers', description: 'API, SDKs and integration resources.' },
  { href: '/docs', title: 'Docs', description: 'Guides for deploying, building and operating PopiPlug AI.' },
  { href: '/plans', title: 'Plans', description: 'Pricing, credits and subscriptions.' },
  { href: '/billing', title: 'Billing', description: 'Billing center and invoices.' },
  { href: '/support', title: 'Support', description: 'Help and support channels.' },
  { href: '/status', title: 'Status', description: 'Operational health and incidents.' }
];

export function navSections() {
  return platformNav.reduce((groups, item) => {
    groups[item.section] ||= [];
    groups[item.section].push(item);
    return groups;
  }, {});
}

export function pageTitleFromPath(pathname) {
  if (!pathname || pathname === '/') return 'Home';
  const match = routeCatalog.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  if (match) return match.title;

  return pathname
    .split('/')
    .filter(Boolean)
    .at(-1)
    ?.replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase()) || 'Page';
}
