import { services, productHref } from './products';
import {
  aiTools,
  createEffects,
  createImageModels,
  createVideoModels,
  modelDetails,
  workflowApps,
  appTemplates
} from './serviceCatalog';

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

/* ---------------------------------------------------------------------------
   Submenus de servicos para o menu lateral.
   Os itens passam de links simples para listas expansiveis com os nomes
   reais dos servicos que existem no projeto (catalogo + rotas reconstruidas).
   Nada foi apagado: apenas se acrescentam filhos aos itens que ja la estavam.
--------------------------------------------------------------------------- */

/* Por href, para nao repetir o mesmo servico duas vezes no mesmo submenu. */
function dedupe(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (!item?.href || seen.has(item.href)) return false;
    seen.add(item.href);
    return true;
  });
}

/* Por nome tambem: o catalogo tem pares com o mesmo nome em ids distintos. */
function dedupeByLabel(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = String(item.label).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* Uma lista pode receber entradas vindas de fontes diferentes (catalogo,
   modelos, produtos). Aplica-se sempre a limpeza dupla para o menu nao
   mostrar duas vezes o mesmo servico nem dois itens com o mesmo nome. */
const clean = (items) => dedupeByLabel(dedupe(items));

const tool = (item) => ({ label: item.name, href: `/ai-tools/${item.slug}` });

/* O mesmo id existe no catalogo de detalhe e nos catalogos de criacao
   (ex.: dbdqdsde... = "Kling AI" em modelDetails, "Kling 4.0" em
   createVideoModels). A pagina /models/detail/[id] resolve por modelDetails
   primeiro, portanto o nome canonico e o de modelDetails — sem isto o
   submenu de Videos mostrava um nome que nao correspondia ao titulo da
   pagina de destino. */
const canonicalModelName = new Map(modelDetails.map((item) => [item.id, item.name]));
const model = (item) => ({
  label: canonicalModelName.get(item.id) || item.name,
  href: `/models/detail/${item.id}`
});
const workflow = (item) => ({ label: item.name, href: `/workFlowAppDetail/${item.id}` });
const appModule = (item) => ({ label: item.name, href: `/app/${item.id}` });
const effect = (item) => ({ label: item.name, href: `/create/effect/${item.id}` });
const product = (item) => ({ label: item.name, href: productHref(item.slug) });

export function serviceSubmenus() {
  const imageTools = aiTools.filter((item) => item.group === 'Imagem').map(tool);
  const videoTools = aiTools.filter((item) => item.group === 'Video').map(tool);
  const imageModels = createImageModels.map(model);
  const videoModels = createVideoModels.map(model);

  const avatarProducts = services
    .filter((item) => /avatar/i.test(item.name))
    .map(product);

  return {
    '/app/image': clean([
      { label: 'AI Image Generator', href: '/create/image' },
      ...imageTools,
      ...imageModels
    ]),
    '/app/video': clean([
      { label: 'AI Video Generator', href: '/create/video' },
      { label: 'Reference to Video', href: '/create/element' },
      { label: 'AI Lip Sync', href: '/create/lipsync' },
      ...videoTools,
      ...videoModels
    ]),
    '/app/avatar': clean(avatarProducts),
    '/models': clean([
      ...modelDetails.map(model),
      ...imageModels,
      ...videoModels
    ]),
    '/marketplace': clean([
      ...createEffects.map(effect),
      ...workflowApps.map(workflow),
      ...appTemplates.map(appModule)
    ])
  };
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
