import { prisma } from '../db/prisma.js';
import { auditOrganizationAction, assertWorkspacePermission } from './organization-enforcement.service.js';

function statusError(message, statusCode = 400, code = 'organization_usage_error') { return Object.assign(new Error(message), { statusCode, code }); }

async function sumUsage(delegate, where = {}) {
  const result = await delegate?.aggregate({ where, _sum: { quantity: true, credits: true, storageBytes: true } }).catch(() => null);
  return { quantity: Number(result?._sum?.quantity || 0), credits: Number(result?._sum?.credits || 0), storageBytes: Number(result?._sum?.storageBytes || 0) };
}

export async function recordWorkspaceUsage({ workspace = null, user = null, category = 'general', quantity = 1, credits = 0, storageBytes = 0, jobId = null, projectId = null, metadata = {} }) {
  if (!workspace || workspace.type === 'personal') return null;
  const base = { userId: user?.id || null, category, quantity: Number(quantity || 1), credits: Number(credits || 0), storageBytes: BigInt(storageBytes || 0), jobId, projectId: projectId || workspace.projectId || null, metadata };
  const writes = [];
  if (workspace.organizationId) writes.push(prisma.organizationUsage?.create({ data: { ...base, organizationId: workspace.organizationId } }).catch(() => null));
  if (workspace.teamId) writes.push(prisma.teamUsage?.create({ data: { ...base, teamId: workspace.teamId } }).catch(() => null));
  if (workspace.projectId) writes.push(prisma.projectUsage?.create({ data: { userId: base.userId, category, quantity: base.quantity, credits: base.credits, storageBytes: base.storageBytes, jobId, projectId: workspace.projectId, metadata } }).catch(() => null));
  await Promise.all(writes);
  await auditOrganizationAction({ workspace, user, action: 'workspace.usage.recorded', targetType: 'usage', metadata: { category, quantity, credits, storageBytes: Number(storageBytes || 0) } });
  return { recorded: true };
}

export async function getOrganizationUsage({ organizationId, user, workspace }) {
  if (!workspace || workspace.organizationId !== organizationId) throw statusError('Organization usage is outside the active workspace.', 403, 'workspace_scope_mismatch');
  assertWorkspacePermission(workspace, 'analytics.read');
  const [usage, jobs, assets, workflows, prompts] = await Promise.all([
    sumUsage(prisma.organizationUsage, { organizationId }),
    prisma.job.count({ where: { input: { path: ['workspace', 'organizationId'], equals: organizationId } } }).catch(() => 0),
    prisma.creatorAsset.count({ where: { metadata: { path: ['workspace', 'organizationId'], equals: organizationId }, deletedAt: null } }).catch(() => 0),
    prisma.workflow.count({ where: { metadata: { path: ['workspace', 'organizationId'], equals: organizationId }, deletedAt: null } }).catch(() => 0),
    prisma.promptTemplate.count({ where: { metadata: { path: ['workspace', 'organizationId'], equals: organizationId }, deletedAt: null } }).catch(() => 0)
  ]);
  return { scope: 'organization', organizationId, usage, jobs, assets, workflows, prompts };
}

export async function getTeamUsage({ teamId, workspace }) {
  if (!workspace || workspace.teamId !== teamId) throw statusError('Team usage is outside the active workspace.', 403, 'workspace_scope_mismatch');
  assertWorkspacePermission(workspace, 'analytics.read');
  const [usage, projects, assets] = await Promise.all([
    sumUsage(prisma.teamUsage, { teamId }),
    prisma.project.count({ where: { teamId } }).catch(() => 0),
    prisma.creatorAsset.count({ where: { metadata: { path: ['workspace', 'teamId'], equals: teamId }, deletedAt: null } }).catch(() => 0)
  ]);
  return { scope: 'team', teamId, usage, projects, assets };
}

export async function getProjectUsage({ projectId, workspace }) {
  if (!workspace || workspace.projectId !== projectId) throw statusError('Project usage is outside the active workspace.', 403, 'workspace_scope_mismatch');
  assertWorkspacePermission(workspace, 'analytics.read');
  const [usage, assets, workflows] = await Promise.all([
    sumUsage(prisma.projectUsage, { projectId }),
    prisma.creatorAsset.count({ where: { metadata: { path: ['workspace', 'projectId'], equals: projectId }, deletedAt: null } }).catch(() => 0),
    prisma.workflow.count({ where: { metadata: { path: ['workspace', 'projectId'], equals: projectId }, deletedAt: null } }).catch(() => 0)
  ]);
  return { scope: 'project', projectId, usage, assets, workflows };
}


