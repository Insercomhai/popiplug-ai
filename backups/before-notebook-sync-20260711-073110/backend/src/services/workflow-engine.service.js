import crypto from 'node:crypto';
import { setTimeout as delayMs } from 'node:timers/promises';
import { prisma } from '../db/prisma.js';
import { executeAiRouter } from './ai-router.service.js';
import { createJob, completeJob, failJob } from './job-engine.service.js';
import { createMediaFileRecord } from './storage.service.js';
import { createMediaTransform, generateThumbnails } from './media-processor.service.js';
import { getToolCreditCost } from './credits.service.js';
import { createNotification } from './notification.service.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { recordWorkspaceUsage } from './organization-usage.service.js';
import { enforceGovernance } from './governance-enforcer.service.js';

export const NODE_TYPE_REGISTRY = [
  { category: 'input', type: 'text_input', label: 'Text Input', description: 'Collects text values for downstream nodes.' },
  { category: 'input', type: 'image_upload', label: 'Image Upload', description: 'Accepts an image asset from storage.' },
  { category: 'input', type: 'video_upload', label: 'Video Upload', description: 'Accepts a video asset from storage.' },
  { category: 'input', type: 'audio_upload', label: 'Audio Upload', description: 'Accepts an audio asset from storage.' },
  { category: 'input', type: 'pdf_upload', label: 'PDF Upload', description: 'Accepts a PDF document from storage.' },
  { category: 'ai', type: 'image_generation', label: 'Image Generation', routerCategory: 'image', operation: 'text-to-image' },
  { category: 'ai', type: 'image_editing', label: 'Image Editing', routerCategory: 'image', operation: 'image-to-image' },
  { category: 'ai', type: 'video_generation', label: 'Video Generation', routerCategory: 'video', operation: 'text-to-video' },
  { category: 'ai', type: 'voice_generation', label: 'Voice Generation', routerCategory: 'voice', operation: 'text-to-speech' },
  { category: 'ai', type: 'music_generation', label: 'Music Generation', routerCategory: 'music', operation: 'music-generator' },
  { category: 'ai', type: 'avatar_generation', label: 'Avatar Generation', routerCategory: 'avatar', operation: 'avatar' },
  { category: 'ai', type: 'chat_completion', label: 'Chat Completion', routerCategory: 'chat', operation: 'chat_completion' },
  { category: 'ai', type: 'ocr', label: 'OCR', routerCategory: 'document', operation: 'ocr' },
  { category: 'ai', type: 'translation', label: 'Translation', routerCategory: 'chat', operation: 'translation' },
  { category: 'ai', type: 'prompt_enhancement', label: 'Prompt Enhancement', routerCategory: 'chat', operation: 'prompt_enhancement' },
  { category: 'media', type: 'thumbnail', label: 'Thumbnail' },
  { category: 'media', type: 'resize', label: 'Resize' },
  { category: 'media', type: 'crop', label: 'Crop' },
  { category: 'media', type: 'watermark', label: 'Watermark' },
  { category: 'media', type: 'compress', label: 'Compress' },
  { category: 'media', type: 'convert_format', label: 'Convert Format' },
  { category: 'logic', type: 'if_else', label: 'If / Else' },
  { category: 'logic', type: 'switch', label: 'Switch' },
  { category: 'logic', type: 'loop', label: 'Loop' },
  { category: 'logic', type: 'delay', label: 'Delay' },
  { category: 'logic', type: 'merge', label: 'Merge' },
  { category: 'logic', type: 'split', label: 'Split' },
  { category: 'output', type: 'save_to_media_library', label: 'Save to Media Library' },
  { category: 'output', type: 'publish_to_community', label: 'Publish to Community' },
  { category: 'output', type: 'publish_to_marketplace', label: 'Publish to Marketplace' },
  { category: 'output', type: 'download', label: 'Download' },
  { category: 'output', type: 'email', label: 'Email' },
  { category: 'output', type: 'webhook', label: 'Webhook' },
  { category: 'output', type: 'api_response', label: 'API Response' }
];

export const NODE_TYPES = new Set(NODE_TYPE_REGISTRY.map((item) => item.type));
export const SUPPORTED_EXECUTION_NODE_TYPES = new Set(['text_input', 'image_upload', 'image_generation', 'chat_completion', 'prompt_enhancement', 'thumbnail', 'resize', 'if_else', 'delay', 'save_to_media_library', 'publish_to_community', 'publish_to_marketplace', 'webhook', 'api_response']);
const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const TERMINAL_RUN_STATES = new Set(['completed', 'failed', 'cancelled']);

function statusError(message, statusCode = 400, code = 'workflow_validation_error') {
  return Object.assign(new Error(message), { statusCode, code });
}

export function getNodeRegistry() {
  return NODE_TYPE_REGISTRY;
}

export function safeJson(value, { maxBytes = 300000, maxDepth = 12 } = {}) {
  const seen = new WeakSet();
  function walk(input, depth) {
    if (depth > maxDepth) throw statusError('Workflow JSON is too deeply nested.', 400, 'workflow_json_too_deep');
    if (input === null || ['string', 'number', 'boolean'].includes(typeof input)) return input;
    if (Array.isArray(input)) return input.slice(0, 500).map((item) => walk(item, depth + 1));
    if (typeof input !== 'object') return null;
    if (seen.has(input)) throw statusError('Workflow JSON cannot contain circular references.', 400, 'workflow_json_circular');
    seen.add(input);
    const output = {};
    for (const [key, child] of Object.entries(input)) {
      if (DANGEROUS_KEYS.has(key)) throw statusError('Workflow JSON contains unsafe keys.', 400, 'workflow_json_unsafe_key');
      output[String(key).slice(0, 80)] = walk(child, depth + 1);
    }
    return output;
  }
  const clean = walk(value ?? {}, 0);
  if (JSON.stringify(clean).length > maxBytes) throw statusError('Workflow JSON is too large.', 413, 'workflow_json_too_large');
  return clean;
}

export function normalizeWorkflowDefinition(input = {}) {
  const raw = safeJson(input);
  const nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  const edges = Array.isArray(raw.edges) ? raw.edges : [];
  const variables = Array.isArray(raw.variables) ? raw.variables : [];
  const maxNodes = Number(process.env.WORKFLOW_MAX_NODES || 100);
  if (nodes.length > maxNodes) throw statusError(`Workflow supports up to ${maxNodes} nodes.`, 400, 'too_many_workflow_nodes');
  if (edges.length > 200) throw statusError('Workflow supports up to 200 edges.', 400, 'too_many_workflow_edges');
  if (variables.length > 50) throw statusError('Workflow supports up to 50 variables.', 400, 'too_many_workflow_variables');

  const nodeKeys = new Set();
  const normalizedNodes = nodes.map((node, index) => {
    const nodeKey = String(node.nodeKey || node.id || `node_${index + 1}`).trim().slice(0, 80);
    const type = String(node.type || '').trim();
    if (!nodeKey) throw statusError('Workflow node key is required.', 400, 'workflow_node_key_required');
    if (nodeKeys.has(nodeKey)) throw statusError(`Duplicate workflow node key: ${nodeKey}`, 400, 'duplicate_workflow_node_key');
    if (!NODE_TYPES.has(type)) throw statusError(`Unsupported workflow node type: ${type}`, 400, 'unsupported_workflow_node_type');
    nodeKeys.add(nodeKey);
    const registry = NODE_TYPE_REGISTRY.find((item) => item.type === type);
    return {
      nodeKey,
      type,
      label: String(node.label || registry?.label || type).trim().slice(0, 160),
      config: safeJson(node.config || {}, { maxBytes: 80000, maxDepth: 8 }),
      position: safeJson(node.position || { x: index * 220, y: 0 }, { maxBytes: 10000, maxDepth: 4 }),
      sortOrder: Number.isFinite(Number(node.sortOrder)) ? Number(node.sortOrder) : index,
      disabled: Boolean(node.disabled)
    };
  });

  const edgeKeys = new Set();
  const normalizedEdges = edges.map((edge, index) => {
    const edgeKey = String(edge.edgeKey || edge.id || `edge_${index + 1}`).trim().slice(0, 80);
    const sourceNodeKey = String(edge.sourceNodeKey || edge.source || '').trim().slice(0, 80);
    const targetNodeKey = String(edge.targetNodeKey || edge.target || '').trim().slice(0, 80);
    if (edgeKeys.has(edgeKey)) throw statusError(`Duplicate workflow edge key: ${edgeKey}`, 400, 'duplicate_workflow_edge_key');
    edgeKeys.add(edgeKey);
    if (!nodeKeys.has(sourceNodeKey) || !nodeKeys.has(targetNodeKey)) throw statusError('Workflow edge references an unknown node.', 400, 'workflow_edge_invalid_node');
    return {
      edgeKey,
      sourceNodeKey,
      targetNodeKey,
      sourceHandle: edge.sourceHandle ? String(edge.sourceHandle).slice(0, 80) : null,
      targetHandle: edge.targetHandle ? String(edge.targetHandle).slice(0, 80) : null,
      condition: safeJson(edge.condition || {}, { maxBytes: 20000, maxDepth: 6 }),
      sortOrder: Number.isFinite(Number(edge.sortOrder)) ? Number(edge.sortOrder) : index
    };
  });

  const variableKeys = new Set();
  const normalizedVariables = variables.map((variable) => {
    const key = String(variable.key || '').trim().slice(0, 80);
    if (!key) throw statusError('Workflow variable key is required.', 400, 'workflow_variable_key_required');
    if (variableKeys.has(key)) throw statusError(`Duplicate workflow variable key: ${key}`, 400, 'duplicate_workflow_variable_key');
    variableKeys.add(key);
    return { key, label: variable.label ? String(variable.label).slice(0, 160) : null, type: String(variable.type || 'string').slice(0, 40), defaultValue: safeJson(variable.defaultValue ?? null, { maxBytes: 20000, maxDepth: 5 }), required: Boolean(variable.required), secret: Boolean(variable.secret), metadata: safeJson(variable.metadata || {}, { maxBytes: 20000, maxDepth: 5 }) };
  });

  return { nodes: normalizedNodes, edges: normalizedEdges, variables: normalizedVariables };
}

export function topologicalSort(definition) {
  const incoming = new Map(definition.nodes.map((node) => [node.nodeKey, 0]));
  const outgoing = new Map(definition.nodes.map((node) => [node.nodeKey, []]));
  for (const edge of definition.edges) {
    incoming.set(edge.targetNodeKey, (incoming.get(edge.targetNodeKey) || 0) + 1);
    outgoing.get(edge.sourceNodeKey)?.push(edge.targetNodeKey);
  }
  const queue = [...definition.nodes].filter((node) => incoming.get(node.nodeKey) === 0).sort((a, b) => a.sortOrder - b.sortOrder).map((node) => node.nodeKey);
  const order = [];
  while (queue.length) {
    const current = queue.shift();
    order.push(current);
    for (const target of outgoing.get(current) || []) {
      incoming.set(target, incoming.get(target) - 1);
      if (incoming.get(target) === 0) queue.push(target);
    }
  }
  if (order.length !== definition.nodes.length) throw statusError('Workflow graph contains a cycle.', 400, 'workflow_cycle_detected');
  return order;
}

export function validateExecutableGraph(input = {}) {
  const definition = normalizeWorkflowDefinition(input);
  const order = topologicalSort(definition);
  const unsupported = definition.nodes.filter((node) => !node.disabled && !SUPPORTED_EXECUTION_NODE_TYPES.has(node.type));
  if (unsupported.length) throw statusError(`Unsupported executable node type: ${unsupported[0].type}`, 400, 'workflow_node_not_executable');
  return { definition, order, supported: true };
}

function sourceEdges(definition, nodeKey) {
  return definition.edges.filter((edge) => edge.targetNodeKey === nodeKey).sort((a, b) => a.sortOrder - b.sortOrder);
}

function firstInput(context, nodeKey) {
  const edges = sourceEdges(context.definition, nodeKey);
  if (!edges.length) return context.input;
  return context.outputs[edges[0].sourceNodeKey] || {};
}

function template(value = '', context, node) {
  return String(value || '').replace(/{{\s*([a-zA-Z0-9_.-]+)\s*}}/g, (_, key) => {
    if (key.startsWith('input.')) return String(context.input[key.slice(6)] ?? '');
    if (key.startsWith('node.')) {
      const [, nodeKey, ...rest] = key.split('.');
      let current = context.outputs[nodeKey];
      for (const part of rest) current = current?.[part];
      return current === undefined || current === null ? '' : String(current);
    }
    return String(context.variables[key] ?? context.input[key] ?? '');
  });
}

export function isSafeWebhookUrl(rawUrl) {
  try {
    const url = new URL(String(rawUrl || ''));
    if (!['https:', 'http:'].includes(url.protocol)) return false;
    const host = url.hostname.toLowerCase();
    if (['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(host)) return false;
    if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.lan')) return false;
    if (/^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) || /^169\.254\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

async function logRun({ runId, workflowId, nodeKey = null, level = 'info', event, message = null, metadata = {} }) {
  return prisma.workflowLog?.create({ data: { runId, workflowId, level, event, message, metadata: safeJson({ nodeKey, ...metadata }, { maxBytes: 80000, maxDepth: 8 }) } }).catch(() => null);
}

async function executeAiNode(node, context, operation, routerCategory) {
  const input = firstInput(context, node.nodeKey);
  const prompt = template(node.config.prompt || input.prompt || input.text || context.input.prompt || '', context, node);
  const payload = { ...input, ...node.config, prompt };
  const cost = Math.max(1, Number(node.config.cost || getToolCreditCost(operation, payload)));
  const jobResult = await createJob({ user: context.user, body: { type: operation, input: payload, prompt, cost, workflowRunId: context.run.id, workflowNodeKey: node.nodeKey }, source: 'workflow_engine' });
  try {
    const result = await executeAiRouter(routerCategory, operation, payload, { userId: context.user?.id, jobId: jobResult.job.id, traceId: context.traceId, source: 'workflow_engine', workspace: context.workflow?.metadata?.workspace || null, preferredProvider: node.config.provider, preferredModel: node.config.model });
    await completeJob(jobResult.job, result, { provider: result.provider, durationMs: 0 }).catch(() => null);
    return { jobId: jobResult.job.id, ...result };
  } catch (error) {
    await failJob(jobResult.job, error, { provider: node.config.provider || null, worker: 'workflow_engine' }).catch(() => null);
    throw error;
  }
}

async function executeNode(node, context) {
  const input = firstInput(context, node.nodeKey);
  if (node.disabled) return { skipped: true };
  switch (node.type) {
    case 'text_input':
      return { text: template(node.config.value || context.input[node.nodeKey] || context.input.text || context.input.prompt || '', context, node) };
    case 'image_upload': {
      const mediaFileId = node.config.mediaFileId || context.input[node.nodeKey] || context.input.mediaFileId;
      if (!mediaFileId) throw statusError('Image Upload node requires mediaFileId.', 400, 'workflow_image_media_required');
      const file = await prisma.mediaFile.findFirst({ where: { id: mediaFileId, ownerId: context.user.id, deletedAt: null } });
      if (!file) throw statusError('Image media file not found.', 404, 'workflow_image_media_not_found');
      return { mediaFileId: file.id, url: file.url, storageKey: file.storageKey, mimeType: file.mimeType };
    }
    case 'prompt_enhancement':
      return executeAiNode({ ...node, config: { ...node.config, prompt: node.config.prompt || `Improve this prompt: ${input.text || input.prompt || context.input.prompt || ''}` } }, context, 'prompt_enhancement', 'chat');
    case 'chat_completion':
      return executeAiNode(node, context, 'chat_completion', 'chat');
    case 'image_generation':
      return executeAiNode(node, context, 'text-to-image', 'image');
    case 'thumbnail': {
      const fileId = node.config.mediaFileId || input.mediaFileId;
      if (!fileId) return { skipped: true, reason: 'no_media_file' };
      const file = await prisma.mediaFile.findFirst({ where: { id: fileId, ownerId: context.user.id, deletedAt: null } });
      if (!file) throw statusError('Thumbnail media file not found.', 404, 'workflow_media_not_found');
      return { thumbnails: await generateThumbnails(file, { force: Boolean(node.config.force) }) };
    }
    case 'resize': {
      const fileId = node.config.mediaFileId || input.mediaFileId;
      if (!fileId) return { skipped: true, reason: 'no_media_file' };
      const file = await prisma.mediaFile.findFirst({ where: { id: fileId, ownerId: context.user.id, deletedAt: null } });
      if (!file) throw statusError('Resize media file not found.', 404, 'workflow_media_not_found');
      return { transform: await createMediaTransform(file, { type: 'resize', width: node.config.width || 512, height: node.config.height || null, format: node.config.format || null, force: Boolean(node.config.force) }) };
    }
    case 'if_else': {
      const left = template(node.config.left ?? input.value ?? input.text ?? '', context, node);
      const right = template(node.config.right ?? 'true', context, node);
      const op = node.config.operator || 'equals';
      const passed = op === 'contains' ? left.includes(right) : op === 'not_equals' ? left !== right : left === right;
      return { passed, branch: passed ? 'true' : 'false', input };
    }
    case 'delay': {
      const ms = Math.min(Number(node.config.ms || node.config.delayMs || 1000), Number(process.env.WORKFLOW_MAX_DELAY_MS || 5000));
      await delayMs(ms);
      return { delayedMs: ms, input };
    }
    case 'save_to_media_library': {
      const url = node.config.url || input.url || input.result?.url || input.result?.outputUrl || null;
      const storageKey = node.config.storageKey || input.storageKey || `workflow-runs/${context.run.id}/${node.nodeKey}.json`;
      const file = await createMediaFileRecord({ userId: context.user.id, originalName: node.config.fileName || `${node.nodeKey}.json`, storageKey, url, mimeType: node.config.mimeType || input.mimeType || 'application/json', sizeBytes: Number(node.config.sizeBytes || 0), kind: 'workflow_output', visibility: node.config.visibility || 'private', metadata: { workflowId: context.workflow.id, runId: context.run.id, nodeKey: node.nodeKey, input } });
      return { mediaFileId: file?.id || null, url: file?.url || url, storageKey };
    }
    case 'publish_to_marketplace': {
      const title = node.config.title || context.workflow.title;
      const slug = String((context.workflow.slug || context.workflow.id) + '-' + context.run.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 90);
      const item = await prisma.marketplaceItem?.create({ data: { ownerId: context.user.id, slug, title, summary: node.config.summary || 'Workflow-generated marketplace draft.', description: node.config.description || null, type: 'workflow_output', status: 'draft', priceCredits: Number(node.config.priceCredits || 0), metadata: { workflowId: context.workflow.id, runId: context.run.id, input } } }).catch(() => null);
      return { marketplaceItemId: item?.id || null, status: item ? 'draft_created' : 'marketplace_unavailable' };
    }
    case 'publish_to_community': {
      const post = await prisma.communityPost?.create?.({ data: { userId: context.user.id, title: node.config.title || context.workflow.title, body: node.config.body || JSON.stringify(input).slice(0, 2000), status: 'draft', metadata: { workflowId: context.workflow.id, runId: context.run.id } } }).catch(() => null);
      return { communityPostId: post?.id || null, status: post ? 'draft_created' : 'community_unavailable' };
    }
    case 'webhook': {
      const url = template(node.config.url || '', context, node);
      if (!isSafeWebhookUrl(url)) throw statusError('Webhook URL is not allowed.', 400, 'workflow_webhook_url_blocked');
      const payload = safeJson({ workflowId: context.workflow.id, runId: context.run.id, nodeKey: node.nodeKey, input });
      const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(Number(process.env.WORKFLOW_WEBHOOK_TIMEOUT_MS || 10000)) });
      return { status: response.status, ok: response.ok };
    }
    case 'api_response':
      return { response: node.config.body ? safeJson(node.config.body) : input };
    default:
      throw statusError(`Node type is not executable: ${node.type}`, 400, 'workflow_node_not_executable');
  }
}


function buildOutputPreview(output = {}) {
  if (!output || typeof output !== 'object') return { type: 'value', value: output };
  if (output.mediaFileId || output.url) return { type: 'media', mediaFileId: output.mediaFileId || null, url: output.url || null, mimeType: output.mimeType || null };
  if (output.response) return { type: 'response', value: output.response };
  if (output.result?.url) return { type: 'media', url: output.result.url };
  return { type: 'json', keys: Object.keys(output).slice(0, 12), sample: JSON.stringify(output).slice(0, 500) };
}

async function persistRunOutputs({ workflowId, runId, outputs = {} }) {
  for (const [key, value] of Object.entries(outputs)) {
    await prisma.workflowRunOutput?.create({ data: { workflowId, runId, key, type: value?.mediaFileId || value?.url ? 'media' : 'json', value: safeJson(value, { maxBytes: 100000, maxDepth: 8 }), mediaFileId: value?.mediaFileId || null, preview: buildOutputPreview(value) } }).catch(() => null);
  }
}
function resolveVariables(definition, input = {}) {
  const variables = {};
  for (const item of definition.variables) {
    const value = input[item.key] ?? item.defaultValue;
    if (item.required && (value === undefined || value === null || value === '')) throw statusError(`Workflow variable required: ${item.key}`, 400, 'workflow_variable_required');
    variables[item.key] = item.secret ? '[secret]' : value;
  }
  return variables;
}

export async function executeWorkflowRun({ workflow, version = null, user, input = {}, retryOfRunId = null, startNodeKey = null, triggerType = 'manual' }) {
  const snapshot = version?.snapshot || { nodes: workflow.nodes || [], edges: workflow.edges || [], variables: workflow.variables || [] };
  const { definition, order } = validateExecutableGraph(snapshot);
  const maxExecutionMs = Number(process.env.WORKFLOW_MAX_EXECUTION_MS || 120000);
  const startedAt = Date.now();
  const traceId = `workflow_${crypto.randomBytes(10).toString('hex')}`;
  const cost = Math.max(0, definition.nodes.filter((node) => NODE_TYPE_REGISTRY.find((item) => item.type === node.type)?.category === 'ai').reduce((sum, node) => sum + Number(node.config.cost || getToolCreditCost(node.type, node.config || {})), 0));
  const startIndex = startNodeKey ? order.indexOf(startNodeKey) : 0;
  if (startNodeKey && startIndex < 0) throw statusError('Start node not found.', 404, 'workflow_start_node_not_found');
  const executionOrder = order.slice(Math.max(0, startIndex));

  await enforceGovernance({ user, workspace: workflow.metadata?.workspace || null, action: 'workflow.execute', permission: 'workflows.read', targetType: 'workflow', targetId: workflow.id, payload: { workflowId: workflow.id, nodeCount: definition.nodes.length, approvalId: input?.approvalId || null }, quotaAmount: 1, credits: cost });

  const run = await prisma.workflowRun.create({ data: { workflowId: workflow.id, versionId: version?.id || null, userId: user.id, status: 'running', triggerType: retryOfRunId ? 'retry' : triggerType, input: safeJson(input, { maxBytes: 100000, maxDepth: 8 }), startedAt: new Date() } });
  const context = { workflow, version, run, user, input: run.input || {}, variables: resolveVariables(definition, run.input || {}), definition, outputs: {}, traceId };
  await logRun({ workflowId: workflow.id, runId: run.id, event: 'workflow.run.started', message: 'Workflow run started.', metadata: { traceId, order: executionOrder, fullOrder: order, cost, retryOfRunId, startNodeKey } });
  await trackAnalyticsEvent({ eventType: 'system.workflow.run.started', category: 'workflow', userId: user.id, metadata: { workflowId: workflow.id, runId: run.id } }).catch(() => null);

  try {
    for (const nodeKey of executionOrder) {
      if (Date.now() - startedAt > maxExecutionMs) throw Object.assign(new Error('Workflow execution timed out.'), { code: 'workflow_execution_timeout', statusCode: 408 });
      const latest = await prisma.workflowRun.findUnique({ where: { id: run.id }, select: { status: true } });
      if (latest?.status === 'cancelled') throw Object.assign(new Error('Workflow run cancelled.'), { code: 'workflow_run_cancelled', statusCode: 409 });
      const node = definition.nodes.find((item) => item.nodeKey === nodeKey);
      const nodeStartedAt = Date.now();
      await logRun({ workflowId: workflow.id, runId: run.id, nodeKey, event: 'workflow.node.started', message: `${node.label} started.`, metadata: { type: node.type } });
      try {
        const output = await executeNode(node, context);
        context.outputs[nodeKey] = safeJson(output, { maxBytes: 100000, maxDepth: 8 });
        await logRun({ workflowId: workflow.id, runId: run.id, nodeKey, event: 'workflow.node.completed', message: `${node.label} completed.`, metadata: { type: node.type, durationMs: Date.now() - nodeStartedAt, output: context.outputs[nodeKey] } });
      } catch (error) {
        const durationMs = Date.now() - nodeStartedAt;
        await prisma.workflowNodeOutput?.create({ data: { workflowId: workflow.id, runId: run.id, nodeKey, nodeType: node.type, status: 'failed', durationMs, error: String(error.message || error).slice(0, 1000), output: { code: error.code || null } } }).catch(() => null);
        await logRun({ workflowId: workflow.id, runId: run.id, nodeKey, level: 'error', event: 'workflow.node.failed', message: error.message, metadata: { type: node.type, code: error.code || null, durationMs, retryable: true } });
        throw error;
      }
    }
    const output = { traceId, outputs: context.outputs, durationMs: Date.now() - startedAt };
    await persistRunOutputs({ workflowId: workflow.id, runId: run.id, outputs: context.outputs }).catch(() => null);
    const completed = await prisma.workflowRun.update({ where: { id: run.id }, data: { status: 'completed', output, completedAt: new Date() } });
    await logRun({ workflowId: workflow.id, runId: run.id, event: 'workflow.run.completed', message: 'Workflow run completed.', metadata: output });
    await recordWorkspaceUsage({ workspace: workflow.metadata?.workspace || null, user, category: 'workflow_run', quantity: 1, credits: cost, projectId: workflow.metadata?.workspace?.projectId || null, metadata: { workflowId: workflow.id, runId: run.id } }).catch(() => null);
    await createNotification({ userId: user.id, type: 'job_completed', title: 'Workflow completed', body: `${workflow.title} completed.`, data: { workflowId: workflow.id, runId: run.id }, channels: ['in_app'] }).catch(() => null);
    await trackAnalyticsEvent({ eventType: 'system.workflow.run.completed', category: 'workflow', userId: user.id, metadata: { workflowId: workflow.id, runId: run.id } }).catch(() => null);
    return completed;
  } catch (error) {
    const failed = await prisma.workflowRun.update({ where: { id: run.id }, data: { status: error.code === 'workflow_run_cancelled' ? 'cancelled' : 'failed', error: String(error.message || error).slice(0, 1000), output: { traceId, outputs: context.outputs }, completedAt: new Date() } });
    await logRun({ workflowId: workflow.id, runId: run.id, level: 'error', event: 'workflow.run.failed', message: error.message, metadata: { traceId, code: error.code || null } });
    await createNotification({ userId: user.id, type: 'job_failed', title: 'Workflow failed', body: `${workflow.title} failed.`, data: { workflowId: workflow.id, runId: run.id, error: error.code || error.message }, channels: ['in_app'] }).catch(() => null);
    await trackAnalyticsEvent({ eventType: 'system.workflow.run.failed', category: 'workflow', userId: user.id, metadata: { workflowId: workflow.id, runId: run.id, code: error.code || null } }).catch(() => null);
    return failed;
  }
}

export async function planWorkflowRun({ workflow, version = null, user = null, input = {} }) {
  const snapshot = version?.snapshot || { nodes: workflow.nodes || [], edges: workflow.edges || [], variables: workflow.variables || [] };
  const { definition, order } = validateExecutableGraph(snapshot);
  const aiNodes = definition.nodes.filter((node) => NODE_TYPE_REGISTRY.find((item) => item.type === node.type)?.category === 'ai');
  return { executable: true, mission: '44B', status: 'validated', workflowId: workflow.id, versionId: version?.id || null, requestedBy: user?.id || null, input: safeJson(input, { maxBytes: 100000, maxDepth: 8 }), nodeCount: definition.nodes.length, edgeCount: definition.edges.length, variableCount: definition.variables.length, order, routePlan: aiNodes.map((node) => ({ nodeKey: node.nodeKey, type: node.type, routerCategory: NODE_TYPE_REGISTRY.find((item) => item.type === node.type)?.routerCategory || 'general', jobEngine: 'enabled' })) };
}

export async function createPlannedWorkflowRun({ workflow, version = null, user = null, input = {} }) {
  const plan = await planWorkflowRun({ workflow, version, user, input });
  const run = await prisma.workflowRun.create({ data: { workflowId: workflow.id, versionId: version?.id || null, userId: user?.id || null, status: 'planned', triggerType: 'manual', input: plan.input, output: plan } });
  await logRun({ workflowId: workflow.id, runId: run.id, event: 'workflow.run.planned', message: 'Workflow run planned and validated.', metadata: plan });
  return { run, plan };
}

export async function getWorkflowRun(runId, { user = null, admin = false } = {}) {
  const run = await prisma.workflowRun.findUnique({ where: { id: runId }, include: { workflow: true, version: true, logs: { orderBy: { createdAt: 'asc' } } } });
  if (!run) throw statusError('Workflow run not found.', 404, 'workflow_run_not_found');
  if (!admin && run.workflow.ownerId !== user?.id) throw statusError('Workflow run not found.', 404, 'workflow_run_not_found');
  return run;
}

export async function listWorkflowRuns({ workflow, user = null, admin = false, query = {} }) {
  if (!admin && workflow.ownerId !== user?.id) throw statusError('Workflow access denied.', 403, 'workflow_forbidden');
  return prisma.workflowRun.findMany({ where: { workflowId: workflow.id, ...(query.status ? { status: String(query.status) } : {}) }, include: { logs: { orderBy: { createdAt: 'asc' }, take: 200 } }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.limit || 50), 200) });
}

export async function cancelWorkflowRun(runId, { user = null, admin = false } = {}) {
  const run = await getWorkflowRun(runId, { user, admin });
  if (TERMINAL_RUN_STATES.has(run.status)) return run;
  const updated = await prisma.workflowRun.update({ where: { id: run.id }, data: { status: 'cancelled', completedAt: new Date(), error: 'cancelled' } });
  await logRun({ workflowId: run.workflowId, runId: run.id, level: 'warn', event: 'workflow.run.cancelled', message: 'Workflow run cancelled.', metadata: { actorId: user?.id || null, admin } });
  return updated;
}

export async function retryWorkflowRun(runId, { user = null, admin = false } = {}) {
  const run = await getWorkflowRun(runId, { user, admin });
  if (!['failed', 'cancelled'].includes(run.status)) throw statusError('Only failed or cancelled workflow runs can be retried.', 400, 'workflow_run_not_retryable');
  const runUser = user?.id === run.userId ? user : await prisma.user.findUnique({ where: { id: run.userId } });
  return executeWorkflowRun({ workflow: run.workflow, version: run.version, user: runUser, input: run.input || {}, retryOfRunId: run.id });
}



export async function runWorkflowFromNode({ workflow, version = null, user, nodeKey, input = {} }) {
  return executeWorkflowRun({ workflow, version, user, input, startNodeKey: nodeKey, triggerType: 'manual_from_node' });
}

export async function retryWorkflowRunFromNode(runId, nodeKey, { user = null, admin = false } = {}) {
  const run = await getWorkflowRun(runId, { user, admin });
  const runUser = user?.id === run.userId ? user : await prisma.user.findUnique({ where: { id: run.userId } });
  return executeWorkflowRun({ workflow: run.workflow, version: run.version, user: runUser, input: run.input || {}, retryOfRunId: run.id, startNodeKey: nodeKey, triggerType: 'retry_node' });
}

export async function getWorkflowRunTimeline(runId, { user = null, admin = false } = {}) {
  const run = await getWorkflowRun(runId, { user, admin });
  const outputs = await prisma.workflowNodeOutput?.findMany({ where: { runId }, orderBy: { createdAt: 'asc' } }).catch(() => []) || [];
  return { run, timeline: (run.logs || []).map((log) => ({ id: log.id, event: log.event, level: log.level, nodeKey: log.metadata?.nodeKey || null, message: log.message, at: log.createdAt, durationMs: log.metadata?.durationMs || null })), nodeOutputs: outputs };
}

export async function getWorkflowRunOutputs(runId, { user = null, admin = false } = {}) {
  await getWorkflowRun(runId, { user, admin });
  const [runOutputs, nodeOutputs] = await Promise.all([
    prisma.workflowRunOutput?.findMany({ where: { runId }, orderBy: { createdAt: 'asc' } }).catch(() => []) || [],
    prisma.workflowNodeOutput?.findMany({ where: { runId }, orderBy: { createdAt: 'asc' } }).catch(() => []) || []
  ]);
  return { runOutputs, nodeOutputs };
}



