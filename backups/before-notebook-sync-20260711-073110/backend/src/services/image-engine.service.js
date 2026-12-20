import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { auditLog } from '../middleware/security.js';
import { createJob, getJob } from './job-engine.service.js';
import { getToolCreditCost } from './credits.service.js';
import { moderateText, improvePrompt } from './ai.service.js';
import { createMarketplaceItem } from './marketplace.service.js';

export const IMAGE_OPERATIONS = {
  generate: 'text-to-image',
  edit: 'image-editing',
  upscale: 'upscale',
  removeBackground: 'background-removal',
  replaceBackground: 'background-replacement',
  inpaint: 'inpainting',
  outpaint: 'outpainting',
  variation: 'image-variation',
  imageToImage: 'image-to-image',
  faceRestore: 'face-restoration',
  faceSwap: 'face-swap',
  sketchToImage: 'sketch-to-image',
  lineArt: 'line-art',
  colorization: 'colorization',
  relighting: 'relighting'
};

export const IMAGE_STYLES = [
  'photorealistic', 'anime', 'cinematic', 'fantasy', 'illustration', '3d-render', 'oil-painting', 'watercolor', 'sketch', 'comic', 'pixel-art', 'cyberpunk', 'minimalist', 'logo', 'fashion', 'architecture', 'product-photography', 'food-photography', 'portrait', 'landscape'
];

export const SUPPORTED_IMAGE_MODELS = [
  'flux-dev', 'flux-pro', 'flux-kontext', 'gpt-image', 'stable-diffusion-xl', 'stable-diffusion-3', 'stable-diffusion-turbo', 'juggernaut', 'realvisxl', 'dreamshaper', 'pony-diffusion', 'comfyui-workflows', 'automatic1111', 'future-models'
];

const SAMPLERS = ['euler', 'euler-a', 'dpmpp-2m', 'dpmpp-sde', 'ddim', 'plms', 'uni-pc'];
const SCHEDULERS = ['normal', 'karras', 'exponential', 'simple', 'sgm-uniform'];

function slug(value) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function clampNumber(value, min, max, fallback) {
  const n = Number(value ?? fallback);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function imageConfig() {
  return {
    defaultProvider: process.env.DEFAULT_IMAGE_PROVIDER || null,
    defaultModel: process.env.DEFAULT_IMAGE_MODEL || null,
    maxResolution: Number(process.env.MAX_IMAGE_RESOLUTION || 2048),
    maxBatchSize: Number(process.env.MAX_BATCH_SIZE || 4),
    nsfwFilter: String(process.env.ENABLE_NSFW_FILTER || 'true') === 'true',
    promptEnhancer: String(process.env.ENABLE_PROMPT_ENHANCER || 'true') === 'true',
    history: String(process.env.ENABLE_IMAGE_HISTORY || 'true') === 'true',
    publishing: String(process.env.ENABLE_IMAGE_PUBLISHING || 'true') === 'true'
  };
}

export function normalizeImageParams(body = {}, operation = 'text-to-image') {
  const config = imageConfig();
  const prompt = String(body.prompt || body.description || '').trim();
  if (!prompt && !['upscale', 'background-removal'].includes(operation)) {
    throw Object.assign(new Error('Prompt is required for this image operation.'), { statusCode: 400, code: 'prompt_required' });
  }
  const width = clampNumber(body.width, 64, config.maxResolution, body.aspectRatio === '16:9' ? 1344 : 1024);
  const height = clampNumber(body.height, 64, config.maxResolution, body.aspectRatio === '9:16' ? 1344 : 1024);
  if (width * height > config.maxResolution * config.maxResolution) {
    throw Object.assign(new Error('Image resolution exceeds MAX_IMAGE_RESOLUTION.'), { statusCode: 400, code: 'resolution_too_large' });
  }
  const batchSize = clampNumber(body.batchSize || body.batch_size || body.count, 1, config.maxBatchSize, 1);
  const style = slug(body.style || 'photorealistic');
  return {
    prompt,
    negativePrompt: String(body.negativePrompt || body.negative_prompt || '').trim() || null,
    width,
    height,
    aspectRatio: String(body.aspectRatio || body.aspect_ratio || `${width}:${height}`),
    seed: body.seed === undefined || body.seed === null || body.seed === '' ? crypto.randomInt(1, 2147483647).toString() : String(body.seed),
    cfgScale: clampNumber(body.cfgScale || body.cfg_scale, 0, 30, 7),
    steps: clampNumber(body.steps, 1, 150, 28),
    sampler: SAMPLERS.includes(slug(body.sampler)) ? slug(body.sampler) : 'euler',
    scheduler: SCHEDULERS.includes(slug(body.scheduler)) ? slug(body.scheduler) : 'normal',
    batchSize,
    guidance: clampNumber(body.guidance, 0, 30, 7),
    creativity: clampNumber(body.creativity, 0, 1, 0.5),
    quality: String(body.quality || 'standard'),
    style: IMAGE_STYLES.includes(style) ? style : 'photorealistic',
    safetyLevel: String(body.safetyLevel || body.safety_level || 'standard'),
    sourceImageId: body.sourceImageId || body.imageId || null,
    maskImageId: body.maskImageId || body.maskId || null,
    backgroundPrompt: body.backgroundPrompt || null,
    model: body.model || imageConfig().defaultModel,
    provider: body.provider || imageConfig().defaultProvider,
    metadata: body.metadata || {}
  };
}

export async function selectImageModel({ model = null, operation = 'text-to-image' } = {}) {
  const where = { status: { in: ['active', 'beta'] }, category: { slug: 'image' } };
  const models = await prisma.aiModel?.findMany({ where, include: { provider: true, category: true, pricing: { where: { active: true }, take: 1 } }, orderBy: [{ creditsCost: 'asc' }, { name: 'asc' }] }).catch(() => []) || [];
  return models.find((item) => item.slug === model || item.id === model)
    || models.find((item) => (item.tags || []).includes(operation))
    || models[0]
    || null;
}

export async function processPrompt(params, operation) {
  const config = imageConfig();
  const moderation = await moderateText({ text: params.prompt });
  if (config.nsfwFilter && !moderation.allowed) {
    throw Object.assign(new Error(moderation.reason || 'Prompt blocked by moderation.'), { statusCode: 400, code: 'prompt_moderation_blocked' });
  }
  if (!config.promptEnhancer) return { ...params, moderation, enhancedPrompt: params.prompt };
  const improved = await improvePrompt({ prompt: params.prompt, negativePrompt: params.negativePrompt, tool: operation, type: operation, options: params }).catch(() => null);
  return { ...params, moderation, enhancedPrompt: improved?.enhancedPrompt || params.prompt, negativePrompt: params.negativePrompt || improved?.negativePrompt || null };
}

export async function submitImageGeneration({ user, operation, body = {}, req = null }) {
  if (!user?.id) throw Object.assign(new Error('Login required.'), { statusCode: 401 });
  const params = await processPrompt(normalizeImageParams(body, operation), operation);
  const model = await selectImageModel({ model: params.model, operation });
  const modelSlug = model?.slug || params.model || imageConfig().defaultModel || 'auto-image-model';
  const providerCode = model?.provider?.code || params.provider || imageConfig().defaultProvider || null;
  const cost = getToolCreditCost(operation, { ...params, quantity: params.batchSize, model: modelSlug });
  const result = await createJob({
    user,
    source: 'image_engine',
    body: {
      type: operation,
      prompt: params.enhancedPrompt,
      input: { ...params, prompt: params.enhancedPrompt, originalPrompt: params.prompt, model: modelSlug, provider: providerCode, category: 'image' },
      options: params,
      model: modelSlug,
      provider: providerCode,
      seed: params.seed,
      resolution: `${params.width}x${params.height}`,
      aspectRatio: params.aspectRatio,
      cost,
      idempotencyKey: body.idempotencyKey || req?.headers?.['idempotency-key'] || null,
      maxRetries: body.maxRetries || process.env.IMAGE_JOB_MAX_RETRIES || 3
    }
  });
  const generation = imageConfig().history ? await prisma.imageGeneration?.create({ data: { userId: user.id, jobId: result.job.id, operation, status: result.job.status, prompt: params.prompt, negativePrompt: params.negativePrompt, model: modelSlug, provider: providerCode, seed: params.seed, width: params.width, height: params.height, aspectRatio: params.aspectRatio, style: params.style, batchSize: params.batchSize, creditsUsed: cost, metadata: { params, moderation: params.moderation, modelId: model?.id || null, duplicate: result.duplicate } } }).catch(() => null) : null;
  await prisma.securityLog?.create({ data: { userId: user.id, action: 'image.generation.submitted', metadata: { generationId: generation?.id || null, jobId: result.job.id, operation, model: modelSlug, provider: providerCode } } }).catch(() => null);
  if (req) auditLog('image.generation.submitted', req, { generationId: generation?.id || null, jobId: result.job.id, operation });
  return { ...result, generation, image: { operation, model: modelSlug, provider: providerCode, params } };
}

export async function getImageJob({ user, id }) {
  const generation = await prisma.imageGeneration?.findFirst({ where: { OR: [{ id }, { jobId: id }], userId: user.id }, include: { job: true, mediaFile: { include: { thumbnails: true } } } }).catch(() => null);
  if (generation) return { generation, job: generation.job };
  return { job: await getJob(id, { user }) };
}

export async function listImageHistory({ user, query = {}, admin = false }) {
  const where = admin ? {} : { userId: user.id };
  if (query.status) where.status = String(query.status);
  if (query.operation) where.operation = String(query.operation);
  if (query.style) where.style = String(query.style);
  return prisma.imageGeneration?.findMany({ where, include: { job: true, mediaFile: { include: { thumbnails: true } } }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) }).catch(() => []) || [];
}

export async function publishImageToCommunity({ user, generationId }) {
  if (!imageConfig().publishing) throw Object.assign(new Error('Image publishing is disabled.'), { statusCode: 403 });
  const generation = await prisma.imageGeneration.findFirst({ where: { id: generationId, userId: user.id }, include: { mediaFile: true } });
  if (!generation) throw Object.assign(new Error('Image generation not found.'), { statusCode: 404 });
  await prisma.mediaFile?.updateMany({ where: { id: generation.mediaFileId || '__none__', ownerId: user.id }, data: { visibility: 'community' } }).catch(() => null);
  const updated = await prisma.imageGeneration.update({ where: { id: generation.id }, data: { publishedCommunityAt: new Date(), metadata: { ...(generation.metadata || {}), community: { status: 'published_placeholder' } } } });
  await prisma.securityLog?.create({ data: { userId: user.id, action: 'image.community.published', metadata: { generationId } } }).catch(() => null);
  return { generation: updated, community: { status: 'published', mediaFileId: generation.mediaFileId } };
}

export async function publishImageToMarketplace({ user, generationId, body = {} }) {
  if (!imageConfig().publishing) throw Object.assign(new Error('Image publishing is disabled.'), { statusCode: 403 });
  const generation = await prisma.imageGeneration.findFirst({ where: { id: generationId, userId: user.id } });
  if (!generation) throw Object.assign(new Error('Image generation not found.'), { statusCode: 404 });
  const item = await createMarketplaceItem({ userId: user.id, body: { title: body.title || `Prompt: ${generation.prompt.slice(0, 48)}`, summary: body.summary || generation.prompt, description: body.description || generation.negativePrompt || generation.prompt, type: 'image-prompt', categorySlug: 'image-prompts', priceCredits: body.priceCredits || 0, previewUrls: generation.generatedImages || [], tags: ['image-engine', generation.style, generation.model].filter(Boolean), files: [{ fileName: `${generation.id}.json`, mimeType: 'application/json', sizeBytes: 512, metadata: { generationId } }], metadata: { generationId, prompt: generation.prompt, negativePrompt: generation.negativePrompt, model: generation.model, provider: generation.provider, workflow: generation.metadata } } });
  await prisma.imageGeneration.update({ where: { id: generation.id }, data: { publishedMarketplaceAt: new Date() } });
  return { item };
}

export async function getImageStatistics() {
  const [total, successful, failed, credits, rows] = await Promise.all([
    prisma.imageGeneration?.count().catch(() => 0),
    prisma.imageGeneration?.count({ where: { status: { in: ['completed', 'succeeded'] } } }).catch(() => 0),
    prisma.imageGeneration?.count({ where: { status: 'failed' } }).catch(() => 0),
    prisma.imageGeneration?.aggregate({ _sum: { creditsUsed: true }, _avg: { executionTimeMs: true } }).catch(() => null),
    prisma.imageGeneration?.findMany({ select: { model: true, style: true, provider: true }, take: 1000, orderBy: { createdAt: 'desc' } }).catch(() => [])
  ]);
  const countBy = (key) => Object.entries(rows.reduce((acc, row) => { const value = row[key] || 'unknown'; acc[value] = (acc[value] || 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count }));
  return { totalImages: total, successfulJobs: successful, failedJobs: failed, averageGenerationTime: Math.round(credits?._avg?.executionTimeMs || 0), creditsUsed: Number(credits?._sum?.creditsUsed || 0), popularModels: countBy('model'), popularStyles: countBy('style'), providerPerformance: countBy('provider') };
}
