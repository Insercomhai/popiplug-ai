import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';
import { executeWorkflowRun } from './workflow-engine.service.js';
import { safeJson } from './workflow-engine.service.js';

const TRIGGER_TYPES = new Set(['manual', 'schedule', 'webhook']);

function statusError(message, statusCode = 400, code = 'workflow_trigger_error') {
  return Object.assign(new Error(message), { statusCode, code });
}

function nextRunAt(input = {}) {
  if (input.nextRunAt) return new Date(input.nextRunAt);
  const seconds = Number(input.intervalSeconds || input.config?.intervalSeconds || 0);
  return seconds > 0 ? new Date(Date.now() + seconds * 1000) : null;
}

export async function createWorkflowTrigger({ workflow, user, body = {} }) {
  const type = String(body.type || 'manual').toLowerCase();
  if (!TRIGGER_TYPES.has(type)) throw statusError('Invalid workflow trigger type.', 400, 'invalid_workflow_trigger_type');
  const config = safeJson(body.config || {}, { maxBytes: 100000, maxDepth: 8 });
  const trigger = await prisma.workflowTrigger.create({ data: { workflowId: workflow.id, type, status: body.status || 'active', name: body.name || `${type} trigger`, config, createdById: user?.id || null, nextRunAt: type === 'schedule' ? nextRunAt({ ...body, config }) : null } });
  if (type === 'schedule') {
    await prisma.workflowSchedule.create({ data: { workflowId: workflow.id, triggerId: trigger.id, cron: config.cron || body.cron || null, intervalSeconds: Number(config.intervalSeconds || body.intervalSeconds || 0) || null, timezone: config.timezone || body.timezone || 'UTC', status: trigger.status, nextRunAt: trigger.nextRunAt } }).catch(() => null);
  }
  if (type === 'webhook') {
    await prisma.workflowWebhookTrigger.create({ data: { workflowId: workflow.id, triggerId: trigger.id, secretHash: body.secret ? crypto.createHash('sha256').update(String(body.secret)).digest('hex') : null, metadata: { name: trigger.name } } }).catch(() => null);
  }
  await prisma.workflowLog?.create({ data: { workflowId: workflow.id, level: 'info', event: 'workflow.trigger.created', message: `${type} trigger created.`, metadata: { triggerId: trigger.id, actorId: user?.id || null } } }).catch(() => null);
  return trigger;
}

export async function listWorkflowTriggers(workflow) {
  return prisma.workflowTrigger.findMany({ where: { workflowId: workflow.id }, orderBy: { createdAt: 'desc' } });
}

export async function deleteWorkflowTrigger({ workflow, triggerId }) {
  await prisma.workflowSchedule.deleteMany({ where: { workflowId: workflow.id, triggerId } }).catch(() => null);
  await prisma.workflowWebhookTrigger.deleteMany({ where: { workflowId: workflow.id, triggerId } }).catch(() => null);
  return prisma.workflowTrigger.deleteMany({ where: { workflowId: workflow.id, id: triggerId } });
}

export async function fireWebhookTrigger({ triggerId, body = {}, headers = {} }) {
  const webhook = await prisma.workflowWebhookTrigger.findUnique({ where: { triggerId }, include: { workflow: { include: { versions: { orderBy: { version: 'desc' }, take: 1 }, nodes: true, edges: true, variables: true, owner: true } } } });
  if (!webhook || webhook.status !== 'active') throw statusError('Webhook trigger not found.', 404, 'workflow_webhook_trigger_not_found');
  if (webhook.secretHash) {
    const provided = String(headers['x-workflow-secret'] || headers['x-popiplug-workflow-secret'] || '');
    const hash = crypto.createHash('sha256').update(provided).digest('hex');
    if (hash !== webhook.secretHash) throw statusError('Invalid webhook trigger secret.', 403, 'workflow_webhook_secret_invalid');
  }
  await prisma.workflowWebhookTrigger.update({ where: { triggerId }, data: { lastInvokedAt: new Date() } }).catch(() => null);
  await prisma.workflowTrigger.update({ where: { id: triggerId }, data: { lastRunAt: new Date() } }).catch(() => null);
  return executeWorkflowRun({ workflow: webhook.workflow, version: webhook.workflow.versions?.[0] || null, user: webhook.workflow.owner, input: safeJson(body || {}), triggerType: 'webhook' });
}

export async function runDueWorkflowSchedules({ limit = 25 } = {}) {
  const due = await prisma.workflowTrigger.findMany({ where: { type: 'schedule', status: 'active', nextRunAt: { lte: new Date() } }, include: { workflow: { include: { versions: { orderBy: { version: 'desc' }, take: 1 }, nodes: true, edges: true, variables: true, owner: true } } }, orderBy: { nextRunAt: 'asc' }, take: Math.min(Number(limit), 100) });
  const runs = [];
  for (const trigger of due) {
    const run = await executeWorkflowRun({ workflow: trigger.workflow, version: trigger.workflow.versions?.[0] || null, user: trigger.workflow.owner, input: trigger.config || {}, triggerType: 'schedule' }).catch((error) => ({ error: error.code || 'workflow_schedule_failed', message: error.message }));
    runs.push({ triggerId: trigger.id, run });
    const next = nextRunAt(trigger.config || {});
    await prisma.workflowTrigger.update({ where: { id: trigger.id }, data: { lastRunAt: new Date(), nextRunAt: next } }).catch(() => null);
    await prisma.workflowSchedule.updateMany({ where: { triggerId: trigger.id }, data: { lastRunAt: new Date(), nextRunAt: next } }).catch(() => null);
  }
  return { count: runs.length, runs };
}
