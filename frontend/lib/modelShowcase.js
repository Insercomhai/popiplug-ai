/**
 * Catálogo partilhado de modelos + tema visual de cada um.
 *
 * Usado pelas duas "telas de modelos":
 *   - /models        (ModelHub  -> ModelDirectory / ModelDetail)
 *   - /app/models    (ModelsManager)
 *
 * Porquê um catálogo local?
 *   As telas públicas buscam em `${appConfig.apiUrl}/api/models`
 *   (https://api.popiplug.com). Quando essa API não responde, a grade
 *   fica VAZIA — não há cards nenhures. A chamada continua a ser feita
 *   (a ligação não é removida); este catálogo entra apenas como
 *   *fallback* para a tela nunca ficar sem conteúdo.
 *
 * A imagem e o vídeo de cada modelo sao gerados localmente com ffmpeg a
 * partir de /public/video — sem URLs externas.
 *   /public/models/{theme}.jpg   (capa, extraida do vídeo)
 *   /public/video/{theme}.mp4    (loop 12s, ping-pong)
 */

/* ------------------------------------------------------------------
   1. Temas — 10 paletas, uma por vídeo/capa existente
   accent = cor viva (sobre fundo escuro)
   ink    = cor legível (sobre fundo claro)
   glow   = rgb() para gradientes / sombras
   ------------------------------------------------------------------ */
export const modelThemes = {
  violet: { key: 'violet', accent: '#8b7cff', ink: '#6d28d9', glow: '139,124,255' },
  magenta: { key: 'magenta', accent: '#ff4f9a', ink: '#be185d', glow: '255,79,154' },
  cyan: { key: 'cyan', accent: '#27d5ff', ink: '#0369a1', glow: '39,213,255' },
  indigo: { key: 'indigo', accent: '#818cf8', ink: '#4338ca', glow: '129,140,248' },
  teal: { key: 'teal', accent: '#2dd4bf', ink: '#0f766e', glow: '45,212,191' },
  crimson: { key: 'crimson', accent: '#fb7185', ink: '#be123c', glow: '251,113,133' },
  rose: { key: 'rose', accent: '#fda4af', ink: '#be123c', glow: '253,164,175' },
  gold: { key: 'gold', accent: '#fbbf24', ink: '#b45309', glow: '251,191,36' },
  amber: { key: 'amber', accent: '#fb923c', ink: '#c2410c', glow: '251,146,60' },
  emerald: { key: 'emerald', accent: '#42e8a4', ink: '#047857', glow: '66,232,164' }
};

export const themeKeys = Object.keys(modelThemes);

/** Tema determinístico a partir de um slug/nome (para dados vindos da API). */
export function themeFor(seed) {
  const text = String(seed || '');
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return themeKeys[hash % themeKeys.length];
}

export function readTheme(key) {
  return modelThemes[key] || modelThemes[themeFor(key)];
}

/** Caminhos locais da capa e do vídeo de um tema. */
export function themeMedia(key) {
  const theme = themeKeys.includes(key) ? key : themeFor(key);
  return { cover: `/models/${theme}.jpg`, video: `/video/${theme}.mp4`, theme };
}

/* ------------------------------------------------------------------
   2. Catálogo — os 11 modelos da tela /app/models
   Os campos id, name, family, status, quality, cost, routes e
   description sao EXATAMENTE os que já existiam em ModelsManager.
   Os demais (theme, provider, credits, ...) sao acrescidos para o card.
   ------------------------------------------------------------------ */
export const modelCatalog = [
  {
    id: 'flux', name: 'Flux', family: 'Imagem', status: 'Ativo', quality: 'Alta', cost: 'Médio',
    routes: ['Text to Image', 'Image to Image'],
    description: 'Modelo base para imagens comerciais, editoriais e criativas.',
    theme: 'violet', provider: 'Black Forest Labs', credits: 4,
    context: '4K', resolution: '2048px', version: '1.1', languages: ['pt', 'en', 'es'],
    parameters: ['Guidance', 'Steps', 'Seed'], runs: '128k', likes: '9.4k'
  },
  {
    id: 'flux-kontext', name: 'FLUX Kontext', family: 'Imagem', status: 'Ativo', quality: 'Alta', cost: 'Médio',
    routes: ['Inpainting', 'Image editing'],
    description: 'Edição contextual com preservação de cena, produto e estilo.',
    theme: 'magenta', provider: 'Black Forest Labs', credits: 6,
    context: '4K', resolution: '2048px', version: '1.0', languages: ['pt', 'en'],
    parameters: ['Reference', 'Strength', 'Seed'], runs: '74k', likes: '6.1k'
  },
  {
    id: 'sdxl', name: 'SDXL', family: 'Imagem', status: 'Ativo', quality: 'Alta', cost: 'Baixo',
    routes: ['Text to Image', 'Styles', 'LoRAs'],
    description: 'Base estável para estilos, LoRAs, checkpoints e variações rápidas.',
    theme: 'cyan', provider: 'Stability AI', credits: 2,
    context: '2K', resolution: '1024px', version: '1.0', languages: ['pt', 'en', 'fr'],
    parameters: ['Sampler', 'CFG', 'Steps'], runs: '412k', likes: '21.7k'
  },
  {
    id: 'wan', name: 'Wan', family: 'Video', status: 'Ativo', quality: 'Alta', cost: 'Médio',
    routes: ['Text to Video', 'Image to Video'],
    description: 'Modelo de vídeo para cenas curtas, movimento e continuidade visual.',
    theme: 'teal', provider: 'Alibaba', credits: 9,
    context: '5s', resolution: '1080p', version: '2.1', languages: ['pt', 'en', 'zh'],
    parameters: ['Duration', 'Motion', 'Seed'], runs: '96k', likes: '7.8k'
  },
  {
    id: 'kling', name: 'Kling', family: 'Video', status: 'Ativo', quality: 'Premium', cost: 'Alto',
    routes: ['Image to Video', 'Camera Control'],
    description: 'Geração de vídeo com movimento cinematográfico e controle de câmera.',
    theme: 'crimson', provider: 'Kuaishou', credits: 14,
    context: '10s', resolution: '1080p', version: '1.6', languages: ['pt', 'en'],
    parameters: ['Camera', 'Relevance', 'Duration'], runs: '187k', likes: '15.2k'
  },
  {
    id: 'hailuo', name: 'Hailuo', family: 'Video', status: 'Ativo', quality: 'Alta', cost: 'Médio',
    routes: ['Text to Video', 'Character'],
    description: 'Vídeo criativo com personagens, cenas sociais e narrativa curta.',
    theme: 'rose', provider: 'MiniMax', credits: 8,
    context: '6s', resolution: '768p', version: '02', languages: ['pt', 'en'],
    parameters: ['Character', 'Duration', 'Seed'], runs: '63k', likes: '5.5k'
  },
  {
    id: 'seedance', name: 'Seedance', family: 'Video', status: 'Ativo', quality: 'Premium', cost: 'Alto',
    routes: ['Video Extend', 'Motion'],
    description: 'Modelo para movimento consistente, extensão e cenas com ritmo.',
    theme: 'gold', provider: 'ByteDance', credits: 12,
    context: '12s', resolution: '1080p', version: '1.0', languages: ['pt', 'en'],
    parameters: ['Extend', 'Motion', 'Seed'], runs: '51k', likes: '4.9k'
  },
  {
    id: 'gpt-image', name: 'GPT Image', family: 'Imagem', status: 'Ativo', quality: 'Premium', cost: 'Médio',
    routes: ['Prompt to Image', 'Edit'],
    description: 'Imagem guiada por prompt com excelente aderência semântica.',
    theme: 'indigo', provider: 'OpenAI', credits: 7,
    context: '4K', resolution: '1536px', version: '1.0', languages: ['pt', 'en', 'es', 'fr'],
    parameters: ['Quality', 'Size', 'Seed'], runs: '233k', likes: '18.3k'
  },
  {
    id: 'veo', name: 'VEO', family: 'Video', status: 'Planejado', quality: 'Premium', cost: 'Alto',
    routes: ['Text to Video', 'Film'],
    description: 'Preparado para vídeos de alta qualidade e cenas mais longas.',
    theme: 'amber', provider: 'Google DeepMind', credits: 16,
    context: '15s', resolution: '4K', version: '3.0', languages: ['pt', 'en'],
    parameters: ['Duration', 'Film Look', 'Seed'], runs: '—', likes: '3.2k'
  },
  {
    id: 'pixverse', name: 'PixVerse', family: 'Video', status: 'Ativo', quality: 'Alta', cost: 'Médio',
    routes: ['Image to Video', 'Social'],
    description: 'Vídeos rápidos para campanhas, clipes sociais e variações visuais.',
    theme: 'emerald', provider: 'PixVerse', credits: 6,
    context: '4s', resolution: '1080p', version: '4.0', languages: ['pt', 'en'],
    parameters: ['Style', 'Duration', 'Seed'], runs: '118k', likes: '8.6k'
  },
  {
    id: 'future', name: 'Modelos futuros', family: 'Roadmap', status: 'Preparado', quality: 'Variável', cost: 'Variável',
    routes: ['Plugins', 'Providers'],
    description: 'Camada reservada para adicionar novos providers e modelos sem reestruturar o app.',
    theme: 'violet', provider: 'PopiPlug Core', credits: 0,
    context: '—', resolution: '—', version: '—', languages: ['pt', 'en'],
    parameters: ['Provider', 'Route'], runs: '—', likes: '—',
    placeholder: true
  }
];

/** Capa + vídeo do item (o "Modelos futuros" fica só com gradiente). */
export function showcaseMedia(item) {
  if (item?.placeholder) return { cover: null, video: null, theme: item.theme || 'violet' };
  const media = themeMedia(item?.theme);
  return {
    cover: item?.cover || item?.thumbnailUrl || media.cover,
    video: item?.video ?? item?.videoUrl ?? media.video,
    theme: media.theme
  };
}

/* ------------------------------------------------------------------
   3. Catálogo no formato da API /api/models
   Espelha o shape que ModelHub já consome, para o fallback ser
   indistinguível de uma resposta real do backend.
   ------------------------------------------------------------------ */
export function registrySeed() {
  return modelCatalog.map((item) => {
    const media = showcaseMedia(item);
    return {
      id: `local-${item.id}`,
      slug: item.id,
      name: item.name,
      description: item.description,
      status: item.status === 'Ativo' ? 'active' : item.status === 'Planejado' ? 'planned' : 'draft',
      creditsCost: item.credits,
      contextWindow: item.context,
      maxResolution: item.resolution,
      theme: media.theme,
      thumbnailUrl: media.cover,
      videoUrl: media.video,
      placeholder: Boolean(item.placeholder),
      provider: { name: item.provider },
      category: { name: item.family, slug: item.family.toLowerCase() },
      tags: item.routes,
      capabilities: item.routes.map((route) => ({ name: route })),
      languages: item.languages,
      versions: [{ version: item.version }],
      pricing: [{ creditsCost: item.credits, unit: 'run' }],
      parameters: item.parameters.map((name) => ({ name })),
      documentationUrl: '',
      homepageUrl: '',
      local: true
    };
  });
}

export function registryCategories() {
  const seen = new Map();
  registrySeed().forEach((model) => seen.set(model.category.slug, model.category.name));
  return [...seen].map(([slug, name]) => ({ slug, name }));
}

export function registryProviders() {
  const seen = new Map();
  registrySeed().forEach((model) => seen.set(model.provider.name, model.provider.name));
  return [...seen].map(([name]) => ({ name }));
}

/* ------------------------------------------------------------------
   4. Normalização de um registro vindo da API para o formato do card
   ------------------------------------------------------------------ */
export function normalizeRegistryModel(raw, index = 0) {
  const slug = raw.slug || raw.id || `model-${index}`;
  const media = themeMedia(raw.theme || themeFor(slug));
  const capabilities = Array.isArray(raw.capabilities)
    ? raw.capabilities.map((cap) => (typeof cap === 'string' ? cap : cap.name)).filter(Boolean)
    : [];

  return {
    ...raw,
    slug,
    theme: raw.theme || media.theme,
    thumbnailUrl: raw.thumbnailUrl || media.cover,
    videoUrl: raw.videoUrl ?? media.video,
    placeholder: Boolean(raw.placeholder),
    routes: capabilities.length ? capabilities : (raw.tags || []).slice(0, 3),
    local: Boolean(raw.local)
  };
}
