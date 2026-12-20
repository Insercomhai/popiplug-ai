import { prisma } from '../db/prisma.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { normalizeWorkflowDefinition, safeJson } from './workflow-engine.service.js';
import { assertWorkflowAccess, upsertWorkflowPermission } from './workflow-permission.service.js';
import { getWorkflowTemplate } from './workflow-template.service.js';
import { applyWorkspaceMetadata, assertSameWorkspace, auditOrganizationAction, workspaceWhere } from './organization-enforcement.service.js';

const WORKFLOW_STATUSES = ['draft', 'active', 'archived'];
const WORKFLOW_VISIBILITIES = ['private', 'shared', 'public'];

function statusError(message, statusCode = 400, code = 'workflow_error') {
  return Object.assign(new Error(message), { statusCode, code });
}

export function slugifyWorkflowTitle(value = '') {
  const slug = String(value || 'workflow')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return slug || 'workflow';
}

function normalizeStatus(value = 'draft') {
  const status = String(value || 'draft').toLowerCase();
  if (!WORKFLOW_STATUSES.includes(status)) throw statusError('Invalid workflow status.', 400, 'invalid_workflow_status');
  return status;
}

function normalizeVisibility(value = 'private') {
  const visibility = String(value || 'private').toLowerCase();
  if (!WORKFLOW_VISIBILITIES.includes(visibility)) throw statusError('Invalid workflow visibility.', 400, 'invalid_workflow_visibility');
  return visibility;
}

async function uniqueSlug(ownerId, title, tx = prisma, existingId = null) {
  const base = slugifyWorkflowTitle(title);
  for (let index = 0; index < 50; index += 1) {
    const slug = index ? `${base}-${index + 1}` : base;
    const existing = await tx.workflow.findFirst({ where: { ownerId, slug, deletedAt: null } });
    if (!existing || existing.id === existingId) return slug;
  }
  return `${base}-${Date.now()}`;
}

function includeWorkflowDetails() {
  return {
    versions: { orderBy: { version: 'desc' }, take: 20 },
    nodes: { orderBy: { sortOrder: 'asc' } },
    edges: { orderBy: { sortOrder: 'asc' } },
    variables: { orderBy: { key: 'asc' } },
    permissions: { orderBy: { createdAt: 'desc' } },
    runs: { orderBy: { createdAt: 'desc' }, take: 20 },
    logs: { orderBy: { createdAt: 'desc' }, take: 50 }
  };
}

export function buildWorkflowSnapshot(workflow) {
  return {
    title: workflow.title,
    description: workflow.description || null,
    status: workflow.status,
    visibility: workflow.visibility,
    nodes: (workflow.nodes || []).map(({ nodeKey, type, label, config, position, sortOrder, disabled }) => ({ nodeKey, type, label, config, position, sortOrder, disabled })),
    edges: (workflow.edges || []).map(({ edgeKey, sourceNodeKey, targetNodeKey, sourceHandle, targetHandle, condition, sortOrder }) => ({ edgeKey, sourceNodeKey, targetNodeKey, sourceHandle, targetHandle, condition, sortOrder })),
    variables: (workflow.variables || []).map(({ key, label, type, defaultValue, required, secret, metadata }) => ({ key, label, type, defaultValue, required, secret, metadata }))
  };
}

async function writeWorkflowLog({ workflowId, actor = null, event, message, metadata = {}, level = 'info' }) {
  await prisma.workflowLog?.create({ data: { workflowId, level, event, message, metadata: safeJson({ ...metadata, actorId: actor?.id || null }, { maxBytes: 40000, maxDepth: 6 }) } }).catch(() => null);
  await prisma.systemLog?.create({ data: { level, source: 'workflow_studio', message: event, metadata: { workflowId, actorId: actor?.id || null } } }).catch(() => null);
  await trackAnalyticsEvent({ eventType: `system.${event}`, category: 'workflow', userId: actor?.id || null, metadata: { workflowId } }).catch(() => null);
}

async function replaceWorkflowGraph(tx, workflowId, definition) {
  await tx.workflowEdge.deleteMany({ where: { workflowId } });
  await tx.workflowNode.deleteMany({ where: { workflowId } });
  await tx.workflowVariable.deleteMany({ where: { workflowId } });
  if (definition.nodes.length) await tx.workflowNode.createMany({ data: definition.nodes.map((node) => ({ workflowId, ...node })) });
  if (definition.edges.length) await tx.workflowEdge.createMany({ data: definition.edges.map((edge) => ({ workflowId, ...edge })) });
  if (definition.variables.length) await tx.workflowVariable.createMany({ data: definition.variables.map((variable) => ({ workflowId, ...variable })) });
}

async function createVersion(tx, workflow, actor, notes = null) {
  const full = await tx.workflow.findUnique({ where: { id: workflow.id }, include: includeWorkflowDetails() });
  const latest = await tx.workflowVersion.findFirst({ where: { workflowId: workflow.id }, orderBy: { version: 'desc' } });
  const version = await tx.workflowVersion.create({
    data: {
      workflowId: workflow.id,
      version: Number(latest?.version || 0) + 1,
      title: full.title,
      description: full.description,
      status: full.status,
      snapshot: buildWorkflowSnapshot(full),
      notes,
      createdById: actor?.id || null
    }
  });
  await tx.workflow.update({ where: { id: workflow.id }, data: { currentVersionId: version.id } });
  return version;
}

export async function listWorkflows({ user, query = {}, admin = false, workspace = null } = {}) {
  const where = { deletedAt: null };
  if (!admin) {
    if (!user?.id) throw statusError('Login necessario.', 401, 'unauthorized');
    where.OR = [
      workspace ? workspaceWhere(workspace) : { ownerId: user.id },
      { permissions: { some: { AND: [{ OR: [{ userId: user.id }, { email: String(user.email || '').toLowerCase() }] }, { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] }] } } },
      { visibility: 'public' }
    ];
  }
  if (query.status) where.status = String(query.status);
  if (query.q) where.title = { contains: String(query.q), mode: 'insensitive' };
  return prisma.workflow.findMany({ where, include: { nodes: true, edges: true, variables: true, versions: { orderBy: { version: 'desc' }, take: 1 }, owner: { select: { id: true, email: true, name: true } } }, orderBy: { updatedAt: 'desc' }, take: Math.min(Number(query.limit || 100), 200) });
}

export async function getWorkflow({ id, user, admin = false, required = 'read', workspace = null }) {
  const workflow = await prisma.workflow.findFirst({ where: { id, deletedAt: null }, include: includeWorkflowDetails() });
  if (!workflow) throw statusError('Workflow not found.', 404, 'workflow_not_found');
  if (!admin) {
    if (workspace && !assertSameWorkspace(workflow, workspace)) throw statusError('Workflow not found.', 404, 'workflow_not_found');
    if (!workspace || workspace.type === 'personal') await assertWorkflowAccess(workflow, user, required);
  }
  return workflow;
}

export async function createWorkflow({ user, body = {}, workspace = null }) {
  if (!user?.id) throw statusError('Login necessario.', 401, 'unauthorized');
  const title = String(body.title || '').trim().slice(0, 160);
  if (!title) throw statusError('Workflow title is required.', 400, 'workflow_title_required');
  const definition = normalizeWorkflowDefinition(body.definition || body);
  const created = await prisma.$transaction(async (tx) => {
    const workflow = await tx.workflow.create({ data: { ownerId: user.id, title, slug: await uniqueSlug(user.id, title, tx), description: body.description ? String(body.description).slice(0, 2000) : null, status: normalizeStatus(body.status), visibility: normalizeVisibility(body.visibility), category: body.category ? String(body.category).slice(0, 80) : null, tags: safeJson(body.tags || []), metadata: applyWorkspaceMetadata({ metadata: safeJson(body.metadata || {}) }, workspace || body.workspace || { type: 'personal', userId: user.id, id: user.id }).metadata } });
    await replaceWorkflowGraph(tx, workflow.id, definition);
    const version = await createVersion(tx, workflow, user, 'Initial workflow version');
    return tx.workflow.findUnique({ where: { id: workflow.id }, include: includeWorkflowDetails() }).then((item) => ({ workflow: item, version }));
  });
  await writeWorkflowLog({ workflowId: created.workflow.id, actor: user, event: 'workflow.created', message: 'Workflow created.', metadata: { versionId: created.version.id } });
  await auditOrganizationAction({ workspace: workspace || body.workspace, user, action: 'workflow.created', targetType: 'workflow', targetId: created.workflow.id });
  return created.workflow;
}

export async function updateWorkflow({ id, user, body = {}, workspace = null }) {
  const existing = await getWorkflow({ id, user, required: 'write', workspace });
  const definition = body.nodes || body.edges || body.variables || body.definition ? normalizeWorkflowDefinition(body.definition || { nodes: body.nodes || existing.nodes, edges: body.edges || existing.edges, variables: body.variables || existing.variables }) : null;
  const updated = await prisma.$transaction(async (tx) => {
    const data = {};
    if (body.title !== undefined) {
      data.title = String(body.title).trim().slice(0, 160);
      if (!data.title) throw statusError('Workflow title is required.', 400, 'workflow_title_required');
      data.slug = await uniqueSlug(existing.ownerId, data.title, tx, existing.id);
    }
    if (body.description !== undefined) data.description = body.description ? String(body.description).slice(0, 2000) : null;
    if (body.status !== undefined) data.status = normalizeStatus(body.status);
    if (body.visibility !== undefined) data.visibility = normalizeVisibility(body.visibility);
    if (body.category !== undefined) data.category = body.category ? String(body.category).slice(0, 80) : null;
    if (body.tags !== undefined) data.tags = safeJson(body.tags || []);
    if (body.metadata !== undefined) data.metadata = safeJson(body.metadata || {});
    const workflow = await tx.workflow.update({ where: { id: existing.id }, data });
    if (definition) await replaceWorkflowGraph(tx, workflow.id, definition);
    const version = await createVersion(tx, workflow, user, body.versionNotes || 'Workflow updated');
    return tx.workflow.findUnique({ where: { id: workflow.id }, include: includeWorkflowDetails() }).then((item) => ({ workflow: item, version }));
  });
  await writeWorkflowLog({ workflowId: updated.workflow.id, actor: user, event: 'workflow.updated', message: 'Workflow updated.', metadata: { versionId: updated.version.id } });
  await auditOrganizationAction({ workspace, user, action: 'workflow.updated', targetType: 'workflow', targetId: updated.workflow.id });
  return updated.workflow;
}

export async function deleteWorkflow({ id, user, workspace = null }) {
  const workflow = await getWorkflow({ id, user, required: 'owner', workspace });
  const deleted = await prisma.workflow.update({ where: { id: workflow.id }, data: { deletedAt: new Date(), status: 'archived' } });
  await writeWorkflowLog({ workflowId: deleted.id, actor: user, event: 'workflow.deleted', message: 'Workflow archived by owner.' });
  await auditOrganizationAction({ workspace, user, action: 'workflow.deleted', targetType: 'workflow', targetId: deleted.id });
  return deleted;
}

export async function duplicateWorkflow({ id, user, workspace = null }) {
  const source = await getWorkflow({ id, user, required: 'read', workspace });
  const body = { ...buildWorkflowSnapshot(source), title: `${source.title} Copy`, status: 'draft', visibility: 'private', category: source.category, tags: source.tags || [], metadata: { duplicatedFrom: source.id } };
  const workflow = await createWorkflow({ user, body: { ...body, definition: body }, workspace });
  await writeWorkflowLog({ workflowId: workflow.id, actor: user, event: 'workflow.duplicated', message: 'Workflow duplicated.', metadata: { sourceWorkflowId: source.id } });
  return workflow;
}

export async function importWorkflow({ user, body = {}, workspace = null }) {
  if (!user?.id) throw statusError('Login necessario.', 401, 'unauthorized');
  const payload = safeJson(body.workflow || body, { maxBytes: 500000, maxDepth: 14 });
  if (payload.format && payload.format !== 'popiplug.workflow.v1') throw statusError('Unsupported workflow import format.', 400, 'workflow_import_format_unsupported');
  const definition = payload.definition || payload;
  const workflow = await createWorkflow({ user, workspace, body: { title: payload.title || body.title || 'Imported workflow', description: payload.description || null, status: 'draft', visibility: 'private', category: payload.category || 'imported', tags: payload.tags || ['imported'], metadata: { importedAt: new Date().toISOString(), sourceFormat: payload.format || 'legacy' }, definition } });
  await writeWorkflowLog({ workflowId: workflow.id, actor: user, event: 'workflow.imported', message: 'Workflow imported from JSON.' });
  return workflow;
}

export async function createWorkflowFromTemplate({ user, templateSlug, workspace = null }) {
  const template = await getWorkflowTemplate(templateSlug);
  if (!template) throw statusError('Workflow template not found.', 404, 'workflow_template_not_found');
  return createWorkflow({ user, workspace, body: { title: template.title, description: template.description, category: template.category, tags: template.tags || [], metadata: { templateSlug }, definition: template.definition } });
}

export async function updateWorkflowPermission({ workflowId, user, body }) {
  const workflow = await getWorkflow({ id: workflowId, user, required: 'owner' });
  const permission = await upsertWorkflowPermission({ workflow, actor: user, ...body });
  await writeWorkflowLog({ workflowId: workflow.id, actor: user, event: 'workflow.permission.updated', message: 'Workflow permission updated.', metadata: { permissionId: permission.id, accessLevel: permission.accessLevel } });
  return permission;
}

export async function adminListWorkflows({ query = {} } = {}) {
  const workflows = await listWorkflows({ query, admin: true });
  const recentRuns = await prisma.workflowRun.findMany({ include: { workflow: { include: { owner: { select: { id: true, email: true, name: true } } } }, logs: { orderBy: { createdAt: 'asc' }, take: 200 } }, orderBy: { createdAt: 'desc' }, take: Math.min(Number(query.runLimit || 100), 200) }).catch(() => []);
  const [total, active, shared, runs, failedRuns, nodeFailures] = await Promise.all([
    prisma.workflow.count({ where: { deletedAt: null } }).catch(() => 0),
    prisma.workflow.count({ where: { deletedAt: null, status: 'active' } }).catch(() => 0),
    prisma.workflow.count({ where: { deletedAt: null, visibility: { in: ['shared', 'public'] } } }).catch(() => 0),
    prisma.workflowRun.count().catch(() => 0),
    prisma.workflowRun.count({ where: { status: 'failed' } }).catch(() => 0),
    prisma.workflowLog.count({ where: { event: 'workflow.node.failed' } }).catch(() => 0)
  ]);
  const runSummaries = recentRuns.map((run) => ({
    ...run,
    durationMs: run.completedAt && run.startedAt ? new Date(run.completedAt).getTime() - new Date(run.startedAt).getTime() : null,
    nodeFailures: (run.logs || []).filter((log) => log.event === 'workflow.node.failed')
  }));
  return { workflows, runs: runSummaries, metrics: { total, active, shared, runs, failedRuns, nodeFailures } };
}




