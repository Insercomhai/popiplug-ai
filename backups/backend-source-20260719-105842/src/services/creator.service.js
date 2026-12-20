import { prisma } from '../db/prisma.js';
import { getMediaUsage } from './storage.service.js';
import { getJobMetrics, listJobs } from './job-engine.service.js';
import { trackAnalyticsEvent } from './analytics.service.js';
import { workspaceWhere } from './organization-enforcement.service.js';

export async function getCreatorProfile(user) {
  return prisma.creatorProfile.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id, displayName: user.name || user.email || 'Creator', preferences: { defaultWorkspace: 'creator' }, stats: {} } });
}

async function countSafe(delegate, args) { return delegate?.count(args).catch(() => 0) || 0; }
async function findSafe(delegate, args) { return delegate?.findMany(args).catch(() => []) || []; }

export async function getCreatorDashboard({ user, workspace = null }) {
  const profile = await getCreatorProfile(user);
  const active = workspace || { type: 'personal', userId: user.id, id: user.id };
  const scoped = workspaceWhere(active);
  const [credits, usage, jobs, jobMetrics, workflowRuns, recentAssets, notifications, analytics, prompts, styles, assets, folders] = await Promise.all([
    prisma.userCredits?.findUnique({ where: { userId: user.id } }).catch(() => null),
    getMediaUsage(user.id).catch(() => ({ files: 0, bytes: 0, quotaBytes: 0 })),
    listJobs({ user, query: { limit: 10 } }).catch(() => []),
    getJobMetrics().catch(() => ({})),
    findSafe(prisma.workflowRun, { where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
    findSafe(prisma.creatorAsset, { where: { ...scoped, deletedAt: null }, orderBy: { updatedAt: 'desc' }, take: 12 }),
    findSafe(prisma.notification, { where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 8 }),
    findSafe(prisma.analyticsEvent, { where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
    countSafe(prisma.promptTemplate, { where: { ...scoped, deletedAt: null } }),
    countSafe(prisma.stylePreset, { where: { ...scoped, deletedAt: null } }),
    countSafe(prisma.creatorAsset, { where: { ...scoped, deletedAt: null } }),
    countSafe(prisma.creatorFolder, { where: { ...scoped, deletedAt: null } })
  ]);
  const marketplaceSales = await countSafe(prisma.marketplacePurchase, { where: { item: { creatorId: user.id } } }).catch(() => 0);
  const communityActivity = await countSafe(prisma.communityPost, { where: { ownerId: user.id } }).catch(() => 0);
  await trackAnalyticsEvent({ eventType: 'system.creator.dashboard.viewed', category: 'creator', userId: user.id }).catch(() => null);
  return { profile, workspace: active, widgets: { credits: credits || { balance: 0, reserved: 0 }, usage, storage: usage, activeJobs: jobs.filter((job) => ['queued', 'waiting', 'scheduled', 'running'].includes(job.status)), jobMetrics, workflowRuns, recentAssets, notifications, marketplaceSales, communityActivity, aiUsageAnalytics: analytics, counts: { prompts, styles, assets, folders } } };
}