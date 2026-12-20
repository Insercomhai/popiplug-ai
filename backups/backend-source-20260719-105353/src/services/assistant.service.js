import { prisma } from '../db/prisma.js';
import { createJob } from './job-engine.service.js';
import { getToolCreditCost } from './credits.service.js';
import { executeAiRouter } from './ai-router.service.js';
import { createWorkflow } from './workflow.service.js';
import { createPrompt, optimizePrompt, validatePromptText } from './prompt.service.js';
import { createNotification } from './notification.service.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { safeJson } from './workflow-engine.service.js';
import { workspaceMetadata, auditOrganizationAction } from './organization-enforcement.service.js';
import { recordWorkspaceUsage } from './organization-usage.service.js';

function statusError(message, statusCode = 400, code = 'assistant_error') { return Object.assign(new Error(message), { statusCode, code }); }
function clean(value = '', max = 8000) { return String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max); }

export function inferCreatorIntent(message = '') {
  const text = clean(message).toLowerCase();
  const modality = text.includes('video') ? 'video' : text.includes('music') || text.includes('song') ? 'music' : text.includes('voice') || text.includes('narration') ? 'voice' : text.includes('avatar') ? 'avatar' : text.includes('chat') ? 'chat' : 'image';
  const style = text.includes('pixar') ? 'pixar' : text.includes('anime') ? 'anime' : text.includes('cinematic') ? 'cinematic' : text.includes('realistic') ? 'realistic' : text.includes('cartoon') ? 'cartoon' : 'creator';
  const operation = modality === 'image' ? 'text-to-image' : modality === 'video' ? 'text-to-video' : modality === 'music' ? 'text-to-music' : modality === 'voice' ? 'text-to-speech' : modality === 'avatar' ? 'avatar-generation' : 'chat-completion';
  return { modality, style, operation, prompt: clean(message, 4000) };
}

export async function getOrCreateAssistantSession({ user, sessionId = null, title = 'Creator Copilot', workspace = null }) {
  if (sessionId) {
    const existing = await prisma.assistantSession.findFirst({ where: { id: sessionId, ownerId: user.id } });
    if (existing) return existing;
  }
  return prisma.assistantSession.create({ data: { ownerId: user.id, title, context: { studio: 'creator', ...(workspace ? workspaceMetadata(workspace) : {}) } } });
}

async function writeMessage({ user, sessionId, role, content, intent = null, actions = {}, metadata = {} }) {
  return prisma.assistantMessage.create({ data: { ownerId: user.id, sessionId, role, content: clean(content, 12000), intent, actions: safeJson(actions), metadata: safeJson(metadata) } });
}

export async function chatWithAssistant({ user, body = {}, workspace = null }) {
  const content = validatePromptText(body.message || body.prompt || '');
  const session = await getOrCreateAssistantSession({ user, sessionId: body.sessionId, workspace });
  const intent = inferCreatorIntent(content);
  const optimized = optimizePrompt({ content, modality: intent.modality, style: intent.style });
  const credits = getToolCreditCost(intent.operation, { prompt: optimized.prompt, quality: body.quality || 'standard', batchSize: body.batchSize || 1 });
  const plan = { intent, prompt: optimized.prompt, negativePrompt: optimized.negativePrompt, modelCategory: intent.modality, operation: intent.operation, parameters: { quality: body.quality || 'standard', seed: body.seed || null, batchSize: Number(body.batchSize || 1) }, estimatedCredits: credits, integrations: ['ai-router', 'job-engine', 'workflow-studio', 'model-hub', 'billing', 'notifications', 'analytics'] };
  await writeMessage({ user, sessionId: session.id, role: 'user', content, intent: intent.operation });
  const assistantText = `Prepared a ${intent.modality} generation plan using ${intent.operation}. Estimated credits: ${credits}.`;
  const reply = await writeMessage({ user, sessionId: session.id, role: 'assistant', content: assistantText, intent: intent.operation, actions: plan });
  await trackAnalyticsEvent({ eventType: 'system.creator.assistant.chat', category: 'creator', userId: user.id, metadata: { sessionId: session.id, operation: intent.operation, workspace: workspace?.type || 'personal' } }).catch(() => null);
  return { session, message: reply, plan };
}

function workflowDefinitionForPlan(plan) {
  return { nodes: [
    { nodeKey: 'input_1', type: 'text_input', label: 'Creator Request', position: { x: 60, y: 80 }, config: { value: plan.prompt } },
    { nodeKey: 'gen_1', type: plan.intent.modality === 'image' ? 'image_generation' : plan.intent.modality === 'chat' ? 'chat_completion' : 'prompt_enhancement', label: `${plan.intent.modality} generation`, position: { x: 340, y: 80 }, config: { prompt: '{{node.input_1.text}}', operation: plan.operation } },
    { nodeKey: 'out_1', type: 'save_to_media_library', label: 'Save Asset', position: { x: 650, y: 80 }, config: { title: 'Creator output' } }
  ], edges: [
    { edgeKey: 'input_gen', sourceNodeKey: 'input_1', targetNodeKey: 'gen_1' },
    { edgeKey: 'gen_out', sourceNodeKey: 'gen_1', targetNodeKey: 'out_1' }
  ], variables: [] };
}

export async function generateWithAssistant({ user, body = {}, workspace = null }) {
  const chat = body.plan ? { plan: body.plan, session: await getOrCreateAssistantSession({ user, sessionId: body.sessionId, workspace }) } : await chatWithAssistant({ user, body, workspace });
  const plan = chat.plan;
  const prompt = await createPrompt({ user, body: { title: body.title || `${plan.intent.modality} prompt`, content: plan.prompt, negativePrompt: plan.negativePrompt, modality: plan.intent.modality, category: plan.intent.style, tags: ['assistant', plan.intent.modality], metadata: { assistantSessionId: chat.session.id } }, workspace }).catch(() => null);
  const workflow = body.createWorkflow === false ? null : await createWorkflow({ user, body: { title: body.workflowTitle || `${plan.intent.modality} creator workflow`, description: 'Generated by PopiPlug Copilot.', category: 'creator', tags: ['assistant', plan.intent.modality], metadata: { assistantSessionId: chat.session.id }, definition: workflowDefinitionForPlan(plan), workspace } }).catch(() => null);
  const jobBody = { type: plan.operation, prompt: plan.prompt, input: { prompt: plan.prompt, negativePrompt: plan.negativePrompt, parameters: plan.parameters, workflowId: workflow?.id || null, promptId: prompt?.id || null, ...(workspace ? workspaceMetadata(workspace) : {}) }, model: body.model || null, provider: body.provider || null, seed: body.seed || plan.parameters.seed, cost: plan.estimatedCredits, workflowId: workflow?.id || null, promptId: prompt?.id || null };
  const job = await createJob({ user, body: jobBody, source: 'creator_assistant' });
  await writeMessage({ user, sessionId: chat.session.id, role: 'assistant', content: `Generation launched as job ${job.job.id}.`, intent: plan.operation, actions: { jobId: job.job.id, workflowId: workflow?.id || null, promptId: prompt?.id || null } });
  await recordWorkspaceUsage({ workspace, user, category: plan.operation, quantity: 1, credits: plan.estimatedCredits, jobId: job.job.id, projectId: workspace?.projectId || null, metadata: { source: 'creator_assistant' } }).catch(() => null);
  await auditOrganizationAction({ workspace, user, action: 'assistant.generate', targetType: 'job', targetId: job.job.id, metadata: { operation: plan.operation, credits: plan.estimatedCredits } });
  await createNotification({ userId: user.id, type: 'job_created', title: 'Creator generation launched', body: `${plan.intent.modality} job queued.`, data: { jobId: job.job.id, workflowId: workflow?.id || null }, channels: ['in_app'] }).catch(() => null);
  await trackAnalyticsEvent({ eventType: 'system.creator.assistant.generate', category: 'creator', userId: user.id, metadata: { jobId: job.job.id, workflowId: workflow?.id || null, promptId: prompt?.id || null } }).catch(() => null);
  return { session: chat.session, plan, prompt, workflow, job, router: executeAiRouter ? 'ai-router_via_job_engine' : 'ai-router_unavailable' };
}