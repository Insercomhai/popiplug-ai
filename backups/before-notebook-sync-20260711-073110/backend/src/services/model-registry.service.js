export const SUPPORTED_PROVIDER_CODES = [
  'openai',
  'google-ai',
  'anthropic',
  'stability-ai',
  'flux',
  'runway',
  'kling',
  'veo',
  'pixverse',
  'pika',
  'luma',
  'replicate',
  'together-ai',
  'fireworks-ai',
  'deepinfra',
  'fal-ai',
  'comfyui',
  'automatic1111',
  'local-gpu'
];

export const MODEL_STATUSES = ['draft', 'active', 'beta', 'deprecated', 'disabled', 'maintenance'];

export const DEFAULT_MODEL_CATEGORIES = [
  { slug: 'text', name: 'Text', description: 'Language, chat, completion and reasoning models.', sortOrder: 10 },
  { slug: 'image', name: 'Image', description: 'Text-to-image, image editing, inpainting and upscaling models.', sortOrder: 20 },
  { slug: 'video', name: 'Video', description: 'Text-to-video, image-to-video, video editing and extension models.', sortOrder: 30 },
  { slug: 'audio', name: 'Audio', description: 'Speech, voice, sound effect and music generation models.', sortOrder: 40 },
  { slug: 'avatar', name: 'Avatar', description: 'Talking avatar, digital human and lip-sync models.', sortOrder: 50 },
  { slug: 'agent', name: 'Agent', description: 'Tool-using, automation and workflow models.', sortOrder: 60 },
  { slug: 'local', name: 'Local GPU', description: 'Self-hosted GPU, ComfyUI and Automatic1111 runtimes.', sortOrder: 70 }
];

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function normalizeSlug(value, fallback) {
  const slug = slugify(value);
  return slug || slugify(fallback);
}

export function normalizeStringArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value).split(',').map((item) => item.trim()).filter(Boolean);
}

export function assertKnownProvider(code) {
  if (!SUPPORTED_PROVIDER_CODES.includes(code)) {
    throw Object.assign(new Error(`Unsupported AI provider code: ${code}`), { status: 400, code: 'unsupported_provider' });
  }
}

export function validateModelStatus(status = 'draft') {
  if (!MODEL_STATUSES.includes(status)) {
    throw Object.assign(new Error(`Unsupported model status: ${status}`), { status: 400, code: 'unsupported_model_status' });
  }
  return status;
}

export function normalizeProviderPayload(body = {}) {
  const code = normalizeSlug(body.code || body.slug || body.name);
  assertKnownProvider(code);
  return {
    code,
    name: String(body.name || code).trim(),
    description: body.description || null,
    status: body.status || 'active',
    homepageUrl: body.homepageUrl || null,
    documentationUrl: body.documentationUrl || null,
    logoUrl: body.logoUrl || null,
    authType: body.authType || null,
    config: body.config || {},
    supportedCategories: normalizeStringArray(body.supportedCategories),
    tags: normalizeStringArray(body.tags)
  };
}

export function normalizeCategoryPayload(body = {}) {
  const slug = normalizeSlug(body.slug || body.name);
  return {
    slug,
    name: String(body.name || slug).trim(),
    description: body.description || null,
    icon: body.icon || null,
    sortOrder: Number(body.sortOrder || 0),
    active: body.active !== false
  };
}

export function normalizeModelPayload(body = {}) {
  const slug = normalizeSlug(body.slug || body.name);
  const status = validateModelStatus(body.status || 'draft');
  return {
    name: String(body.name || slug).trim(),
    slug,
    description: body.description || null,
    providerId: body.providerId,
    categoryId: body.categoryId,
    status,
    creditsCost: Number(body.creditsCost || 0),
    tags: normalizeStringArray(body.tags),
    languages: normalizeStringArray(body.languages),
    maxResolution: body.maxResolution || null,
    maxDuration: body.maxDuration === undefined || body.maxDuration === null ? null : Number(body.maxDuration),
    contextWindow: body.contextWindow === undefined || body.contextWindow === null ? null : Number(body.contextWindow),
    documentationUrl: body.documentationUrl || null,
    homepageUrl: body.homepageUrl || null,
    thumbnailUrl: body.thumbnailUrl || body.thumbnail || null,
    metadata: body.metadata || {}
  };
}

export function modelInclude() {
  return {
    provider: true,
    category: true,
    versions: { orderBy: { createdAt: 'desc' } },
    parameters: { orderBy: { name: 'asc' } },
    pricing: { where: { active: true }, orderBy: { createdAt: 'desc' } },
    capabilities: { include: { capability: true } },
    statusHistory: { orderBy: { createdAt: 'desc' }, take: 5 }
  };
}

export function serializeModel(model) {
  if (!model) return null;
  return {
    ...model,
    capabilities: (model.capabilities || []).map((item) => item.capability || item),
    pricing: model.pricing || [],
    versions: model.versions || [],
    parameters: model.parameters || []
  };
}
