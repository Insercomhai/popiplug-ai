import { prisma } from '../db/prisma.js';
import { normalizeWorkflowDefinition, safeJson } from './workflow-engine.service.js';

export const BUILTIN_WORKFLOW_TEMPLATES = [
  {
    slug: 'content-campaign-starter',
    title: 'Content Campaign Starter',
    description: 'Prompt enhancement, image generation, thumbnail processing and media-library output.',
    category: 'marketing',
    tags: ['image', 'marketing', 'campaign'],
    sortOrder: 10,
    definition: {
      nodes: [
        { nodeKey: 'prompt', type: 'text_input', label: 'Campaign prompt' },
        { nodeKey: 'enhance', type: 'prompt_enhancement', label: 'Enhance prompt' },
        { nodeKey: 'image', type: 'image_generation', label: 'Generate campaign image' },
        { nodeKey: 'thumb', type: 'thumbnail', label: 'Create thumbnail' },
        { nodeKey: 'save', type: 'save_to_media_library', label: 'Save output' }
      ],
      edges: [
        { edgeKey: 'prompt_enhance', sourceNodeKey: 'prompt', targetNodeKey: 'enhance' },
        { edgeKey: 'enhance_image', sourceNodeKey: 'enhance', targetNodeKey: 'image' },
        { edgeKey: 'image_thumb', sourceNodeKey: 'image', targetNodeKey: 'thumb' },
        { edgeKey: 'thumb_save', sourceNodeKey: 'thumb', targetNodeKey: 'save' }
      ],
      variables: [{ key: 'brand_voice', label: 'Brand voice', type: 'string', required: false }]
    }
  },
  {
    slug: 'video-localization-shell',
    title: 'Video Localization Shell',
    description: 'Video upload, OCR, translation, voice generation and downloadable response foundation.',
    category: 'video',
    tags: ['video', 'translation', 'voice'],
    sortOrder: 20,
    definition: {
      nodes: [
        { nodeKey: 'source_video', type: 'video_upload', label: 'Source video' },
        { nodeKey: 'ocr', type: 'ocr', label: 'Extract captions' },
        { nodeKey: 'translate', type: 'translation', label: 'Translate script' },
        { nodeKey: 'voice', type: 'voice_generation', label: 'Generate voiceover' },
        { nodeKey: 'download', type: 'download', label: 'Download package' }
      ],
      edges: [
        { edgeKey: 'video_ocr', sourceNodeKey: 'source_video', targetNodeKey: 'ocr' },
        { edgeKey: 'ocr_translate', sourceNodeKey: 'ocr', targetNodeKey: 'translate' },
        { edgeKey: 'translate_voice', sourceNodeKey: 'translate', targetNodeKey: 'voice' },
        { edgeKey: 'voice_download', sourceNodeKey: 'voice', targetNodeKey: 'download' }
      ],
      variables: [{ key: 'target_language', label: 'Target language', type: 'string', required: true }]
    }
  },
  {
    slug: 'marketplace-publisher-shell',
    title: 'Marketplace Publisher Shell',
    description: 'Input, media transforms, watermarking and publish-to-marketplace output foundation.',
    category: 'commerce',
    tags: ['marketplace', 'media', 'publishing'],
    sortOrder: 30,
    definition: {
      nodes: [
        { nodeKey: 'asset', type: 'image_upload', label: 'Product asset' },
        { nodeKey: 'resize', type: 'resize', label: 'Resize preview' },
        { nodeKey: 'watermark', type: 'watermark', label: 'Watermark preview' },
        { nodeKey: 'publish', type: 'publish_to_marketplace', label: 'Publish draft' }
      ],
      edges: [
        { edgeKey: 'asset_resize', sourceNodeKey: 'asset', targetNodeKey: 'resize' },
        { edgeKey: 'resize_watermark', sourceNodeKey: 'resize', targetNodeKey: 'watermark' },
        { edgeKey: 'watermark_publish', sourceNodeKey: 'watermark', targetNodeKey: 'publish' }
      ],
      variables: [{ key: 'price_credits', label: 'Price credits', type: 'number', required: false }]
    }
  }
];

export async function seedBuiltinWorkflowTemplates() {
  if (!prisma.workflowTemplate?.upsert) return BUILTIN_WORKFLOW_TEMPLATES;
  return Promise.all(BUILTIN_WORKFLOW_TEMPLATES.map((template) => prisma.workflowTemplate.upsert({
    where: { slug: template.slug },
    update: {
      title: template.title,
      description: template.description,
      category: template.category,
      tags: template.tags,
      definition: normalizeWorkflowDefinition(template.definition),
      status: 'published',
      sortOrder: template.sortOrder
    },
    create: {
      slug: template.slug,
      title: template.title,
      description: template.description,
      category: template.category,
      tags: template.tags,
      definition: normalizeWorkflowDefinition(template.definition),
      status: 'published',
      sortOrder: template.sortOrder
    }
  }).catch(() => ({ ...template, definition: normalizeWorkflowDefinition(template.definition) }))));
}

export async function listWorkflowTemplates({ query = {} } = {}) {
  await seedBuiltinWorkflowTemplates().catch(() => null);
  const where = { status: 'published' };
  if (query.category) where.category = String(query.category);
  const rows = await prisma.workflowTemplate?.findMany({ where, orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }], take: Math.min(Number(query.limit || 100), 200) }).catch(() => []);
  return rows?.length ? rows : BUILTIN_WORKFLOW_TEMPLATES.map((template) => ({ ...template, definition: safeJson(template.definition) }));
}

export async function getWorkflowTemplate(slug) {
  await seedBuiltinWorkflowTemplates().catch(() => null);
  const template = await prisma.workflowTemplate?.findUnique({ where: { slug } }).catch(() => null);
  return template || BUILTIN_WORKFLOW_TEMPLATES.find((item) => item.slug === slug) || null;
}
