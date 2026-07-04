import { executeAiRouter } from './ai-router.service.js';
import { prisma } from '../db/prisma.js';
import { confirmReservedCredits, refundReservedCredits } from './credits.service.js';

const REPLICATE_API_URL = 'https://api.replicate.com/v1';

const MODEL_CONFIG = {
  flux: {
    provider: 'replicate',
    label: 'FLUX Schnell',
    model: process.env.REPLICATE_FLUX_MODEL || 'black-forest-labs/flux-schnell',
    defaults: {
      go_fast: true,
      num_outputs: 1,
      aspect_ratio: '1:1',
      output_format: 'webp',
      output_quality: 90
    }
  },
  kling: {
    provider: 'replicate',
    label: 'Kling',
    model: process.env.REPLICATE_KLING_MODEL || 'kwaivgi/kling-v1.6-standard',
    defaults: {
      duration: 5,
      aspect_ratio: '16:9',
      negative_prompt: 'low quality, distorted, blurry, watermark'
    }
  },
  wan: {
    provider: 'replicate',
    label: 'Wan Video',
    model: process.env.REPLICATE_WAN_MODEL || 'wavespeedai/wan-2.1-i2v-480p',
    defaults: {
      duration: 5,
      aspect_ratio: '16:9',
      negative_prompt: 'low quality, distorted, blurry, watermark'
    }
  }
};

function hasReplicateToken() {
  const token = process.env.REPLICATE_API_TOKEN;
  return Boolean(token && token !== 'coloque_sua_chave_aqui');
}

function cleanString(value, fallback = '') {
  return String(value || fallback).replace(/\s+/g, ' ').trim();
}

function cleanJson(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(value));
}

function splitModel(model) {
  const [owner, name] = String(model || '').split('/');
  if (!owner || !name) {
    throw Object.assign(new Error('Invalid Replicate model slug. Use owner/model-name.'), { statusCode: 500 });
  }
  return { owner, name };
}

function normalizeInput(modelKey, payload = {}) {
  const config = MODEL_CONFIG[modelKey];
  const prompt = cleanString(payload.prompt || payload.description, 'Create a professional POPIPLUG AI generation.');
  const base = {
    ...config.defaults,
    ...(payload.input || {}),
    prompt
  };

  if (payload.negativePrompt || payload.negative_prompt) {
    base.negative_prompt = cleanString(payload.negativePrompt || payload.negative_prompt);
  }

  if (payload.image || payload.imageUrl || payload.image_url) {
    base.image = payload.image || payload.imageUrl || payload.image_url;
  }

  if (payload.video || payload.videoUrl || payload.video_url) {
    base.video = payload.video || payload.videoUrl || payload.video_url;
  }

  if (payload.aspectRatio || payload.aspect_ratio) {
    base.aspect_ratio = payload.aspectRatio || payload.aspect_ratio;
  }

  if (payload.duration) {
    base.duration = Number(payload.duration);
  }

  if (payload.numOutputs || payload.num_outputs) {
    base.num_outputs = Number(payload.numOutputs || payload.num_outputs);
  }

  return base;
}

function normalizeReplicateError(body = {}, status = 500) {
  const rawMessage = String(body.detail || body.error || body.message || '').trim();
  const message = rawMessage || `Replicate request failed with status ${status}`;
  const lowerMessage = message.toLowerCase();

  if (
    status === 402 ||
    lowerMessage.includes('payment required') ||
    lowerMessage.includes('insufficient credit') ||
    lowerMessage.includes('insufficient balance') ||
    lowerMessage.includes('billing')
  ) {
    return Object.assign(new Error('Replicate sem creditos. Adicione creditos na conta Replicate e tente novamente.'), {
      statusCode: 402,
      code: 'replicate_insufficient_credits',
      providerMessage: message
    });
  }

  if (status === 401 || status === 403) {
    return Object.assign(new Error('Token da Replicate invalido ou sem permissao.'), {
      statusCode: 401,
      code: 'replicate_auth_failed',
      providerMessage: message
    });
  }

  if (status === 429) {
    return Object.assign(new Error('Limite da Replicate atingido. Tente novamente em alguns minutos.'), {
      statusCode: 429,
      code: 'replicate_rate_limited',
      providerMessage: message
    });
  }

  return Object.assign(new Error(message), {
    statusCode: status >= 500 ? 503 : 400,
    code: 'replicate_request_failed',
    providerMessage: message
  });
}

function extractOutputUrl(output) {
  if (!output) return null;

  if (typeof output === 'string') {
    return output;
  }

  if (Array.isArray(output)) {
    return output.find((item) => typeof item === 'string') || null;
  }

  if (typeof output === 'object') {
    return output.url || output.video || output.image || output.output || null;
  }

  return null;
}

function inferMimeType(url, modelKey) {
  const cleanUrl = String(url || '').split('?')[0].toLowerCase();

  if (cleanUrl.endsWith('.mp4') || modelKey === 'kling' || modelKey === 'wan') return 'video/mp4';
  if (cleanUrl.endsWith('.png')) return 'image/png';
  if (cleanUrl.endsWith('.jpg') || cleanUrl.endsWith('.jpeg')) return 'image/jpeg';
  if (cleanUrl.endsWith('.webp')) return 'image/webp';

  return modelKey === 'flux' ? 'image/webp' : 'application/octet-stream';
}

function outputExtension(mimeType) {
  if (mimeType === 'video/mp4') return 'mp4';
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/webp') return 'webp';
  return 'bin';
}

async function createAssetForPrediction({ prediction, providerPrediction, modelKey }) {
  const outputUrl = extractOutputUrl(providerPrediction.output);
  if (!outputUrl || prediction.assetId) return null;

  const mimeType = inferMimeType(outputUrl, modelKey);
  const extension = outputExtension(mimeType);

  const asset = await prisma.asset.create({
    data: {
      originalName: `${modelKey}-${providerPrediction.id}.${extension}`,
      fileName: `replicate-${providerPrediction.id}.${extension}`,
      mimeType,
      size: 0,
      url: outputUrl,
      kind: 'prediction',
      userId: prediction.userId || null
    }
  });

  await prisma.prediction.update({
    where: { id: prediction.id },
    data: { assetId: asset.id }
  });

  return asset;
}

async function syncPredictionRecord({ prediction, providerPrediction, modelKey }) {
  const status = providerPrediction.status || prediction.status;
  const output = cleanJson(providerPrediction.output);
  const error = providerPrediction.error ? String(providerPrediction.error) : null;

  const updatedPrediction = await prisma.prediction.update({
    where: { id: prediction.id },
    data: {
      status,
      output,
      error
    }
  });

  let job = null;
  let asset = null;

  if (prediction.jobId && status === 'succeeded') {
    job = await prisma.job.update({
      where: { id: prediction.jobId },
      data: {
        status: 'completed',
        progress: 100,
        output
      }
    });

    const creditCost = Number(job.input?.creditCost || 0);
    if (prediction.userId && creditCost > 0) {
      await confirmReservedCredits({
        userId: prediction.userId,
        amount: creditCost,
        tool: job.type,
        jobId: job.id,
        reason: 'render_completed_charged',
        metadata: { provider: 'replicate', predictionId: providerPrediction.id }
      }).catch(() => null);
    }
  }

  if (prediction.jobId && ['failed', 'canceled'].includes(status)) {
    job = await prisma.job.update({
      where: { id: prediction.jobId },
      data: {
        status: 'failed',
        error: error || `Replicate prediction ${status}`
      }
    });

    const creditCost = Number(job.input?.creditCost || 0);
    if (prediction.userId && creditCost > 0) {
      await refundReservedCredits({
        userId: prediction.userId,
        amount: creditCost,
        tool: job.type,
        jobId: job.id,
        reason: 'render_failed_refund',
        metadata: { provider: 'replicate', predictionId: providerPrediction.id, status }
      }).catch(() => null);
    }
  }

  if (status === 'succeeded') {
    asset = await createAssetForPrediction({
      prediction: updatedPrediction,
      providerPrediction,
      modelKey
    });
  }

  const finalPrediction = await prisma.prediction.findUnique({
    where: { id: prediction.id },
    include: { asset: true, job: true }
  });

  return {
    prediction: finalPrediction,
    providerPrediction,
    job: job || finalPrediction?.job || null,
    asset: asset || finalPrediction?.asset || null
  };
}

async function createPrediction(modelKey, payload = {}) {
  const config = MODEL_CONFIG[modelKey];
  if (!config) {
    throw Object.assign(new Error(`Unsupported Replicate model: ${modelKey}`), { statusCode: 400 });
  }

  if (!hasReplicateToken()) {
    throw Object.assign(new Error('REPLICATE_API_TOKEN is missing.'), { statusCode: 503 });
  }

  const { owner, name } = splitModel(config.model);
  const headers = {
    Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}`,
    'Content-Type': 'application/json'
  };

  if (payload.wait === true) {
    headers.Prefer = 'wait';
  }

  const input = normalizeInput(modelKey, payload);
  const response = await fetch(`${REPLICATE_API_URL}/models/${owner}/${name}/predictions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      input,
      webhook: payload.webhook || process.env.REPLICATE_WEBHOOK_URL || undefined,
      webhook_events_filter: payload.webhook ? ['completed'] : undefined
    })
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw normalizeReplicateError(body, response.status);
  }

  const prediction = await prisma.prediction.upsert({
    where: { predictionId: body.id },
    update: {
      status: body.status || 'starting',
      input: cleanJson(input),
      output: cleanJson(body.output),
      error: body.error ? String(body.error) : null
    },
    create: {
      provider: config.provider,
      predictionId: body.id,
      model: config.model,
      status: body.status || 'starting',
      input: cleanJson(input),
      output: cleanJson(body.output),
      error: body.error ? String(body.error) : null,
      userId: payload.userId || null,
      jobId: payload.jobId || null
    }
  });

  const synced = body.status === 'succeeded'
    ? await syncPredictionRecord({ prediction, providerPrediction: body, modelKey })
    : { prediction, providerPrediction: body, job: null, asset: null };

  return {
    provider: config.provider,
    label: config.label,
    model: config.model,
    prediction: synced.prediction,
    providerPrediction: body,
    job: synced.job,
    asset: synced.asset
  };
}

export async function getPredictionStatus(predictionId) {
  const existing = await prisma.prediction.findFirst({
    where: {
      OR: [
        { id: predictionId },
        { predictionId }
      ]
    }
  });

  if (!existing) {
    throw Object.assign(new Error('Prediction nao encontrada.'), {
      statusCode: 404,
      code: 'prediction_not_found'
    });
  }

  if (!hasReplicateToken()) {
    throw Object.assign(new Error('REPLICATE_API_TOKEN is missing.'), { statusCode: 503 });
  }

  const response = await fetch(`${REPLICATE_API_URL}/predictions/${existing.predictionId}`, {
    headers: {
      Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}`,
      'Content-Type': 'application/json'
    }
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw normalizeReplicateError(body, response.status);
  }

  const modelKey = Object.entries(MODEL_CONFIG).find(([, config]) => config.model === existing.model)?.[0] || 'flux';
  return syncPredictionRecord({
    prediction: existing,
    providerPrediction: body,
    modelKey
  });
}

export function checkReplicateConfig() {
  return hasReplicateToken() ? 'configured' : 'missing';
}

export function getReplicateModels() {
  return MODEL_CONFIG;
}

export async function runFluxSchnell(payload = {}) {
  return executeAiRouter('image', 'text-to-image', payload, { userId: payload.userId || null, source: 'legacy_replicate_flux', preferredProvider: 'replicate-flux', preferredModel: payload.model || 'flux' });
}

export async function runKling(payload = {}) {
  return executeAiRouter('video', payload.image ? 'image-to-video' : 'text-to-video', payload, { userId: payload.userId || null, source: 'legacy_replicate_kling', preferredProvider: 'replicate-kling', preferredModel: payload.model || 'kling' });
}

export async function runWanVideo(payload = {}) {
  return executeAiRouter('video', 'image-to-video', payload, { userId: payload.userId || null, source: 'legacy_replicate_wan', preferredProvider: 'replicate-wan', preferredModel: payload.model || 'wan' });
}

