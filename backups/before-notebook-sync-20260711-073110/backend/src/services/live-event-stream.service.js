import { prisma } from '../db/prisma.js';
import { listEnterpriseEvents } from './event-stream.service.js';
import { listAlerts } from './alert-engine.service.js';
import { getOperationsHealth } from './operations.service.js';
import { listApprovals } from './approval.service.js';
import { listReportExports } from './report-export.service.js';

function sseWrite(res, { id = null, event = 'message', data = {} }) { if (id) res.write(`id: ${id}\n`); res.write(`event: ${event}\n`); res.write(`data: ${JSON.stringify(data)}\n\n`); }
async function saveOffset({ workspace, user, streamType, lastEventId }) { if (!lastEventId) return null; return prisma.eventStreamOffset?.upsert({ where: { organizationId_workspaceId_userId_streamType: { organizationId: workspace?.organizationId || null, workspaceId: workspace?.id || null, userId: user?.id || null, streamType } }, update: { lastEventId, lastSeenAt: new Date() }, create: { organizationId: workspace?.organizationId || null, workspaceId: workspace?.id || null, userId: user?.id || null, streamType, lastEventId } }).catch(() => null); }

export async function replayEvents({ streamType, workspace, lastEventId = null, reportId = null }) {
  if (streamType === 'enterprise_events') return (await listEnterpriseEvents({ workspace, query: { limit: 100 } })).events.filter((event) => !lastEventId || String(event.id) > String(lastEventId));
  if (streamType === 'alerts') return (await listAlerts({ workspace, query: { limit: 100 } })).events.filter((event) => !lastEventId || String(event.id) > String(lastEventId));
  if (streamType === 'approvals') return (await listApprovals({ workspace, query: { limit: 100 } })).approvals.filter((event) => !lastEventId || String(event.id) > String(lastEventId));
  if (streamType === 'reports') return (await listReportExports({ workspace, reportId, query: { limit: 100 } })).exports.filter((event) => !lastEventId || String(event.id) > String(lastEventId));
  return [];
}

export async function handleSseStream({ req, res, workspace, user, streamType, reportId = null, poller = null }) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  let closed = false;
  let lastId = req.headers['last-event-id'] || req.query.lastEventId || null;
  sseWrite(res, { event: 'connected', data: { streamType, reconnect: 5000, pollingFallback: true } });
  const replay = await replayEvents({ streamType, workspace, lastEventId: lastId, reportId });
  for (const item of replay) { lastId = item.id || lastId; sseWrite(res, { id: item.id || null, event: streamType, data: sanitizeEvent(item) }); }
  const intervalMs = Math.max(5000, Number(process.env.OPERATIONS_SSE_INTERVAL_MS || 10000));
  const heartbeatMs = Math.max(5000, Number(process.env.OPERATIONS_SSE_HEARTBEAT_MS || 15000));
  const heartbeat = setInterval(() => { if (!closed) sseWrite(res, { event: 'heartbeat', data: { ts: new Date().toISOString() } }); }, heartbeatMs);
  const interval = setInterval(async () => {
    if (closed) return;
    const items = poller ? await poller() : await replayEvents({ streamType, workspace, lastEventId: lastId, reportId });
    for (const item of items) { lastId = item.id || lastId; sseWrite(res, { id: item.id || null, event: streamType, data: sanitizeEvent(item) }); }
    await saveOffset({ workspace, user, streamType, lastEventId: lastId });
  }, intervalMs);
  req.on('close', () => { closed = true; clearInterval(interval); clearInterval(heartbeat); saveOffset({ workspace, user, streamType, lastEventId: lastId }).catch(() => null); });
}

export function sanitizeEvent(event = {}) { const { metadata, ...rest } = event; return { ...rest, metadata: metadata ? { keys: Object.keys(metadata).slice(0, 20) } : undefined }; }
export function streamHealthPoller({ workspace }) { return async () => [{ id: `health-${Date.now()}`, ...(await getOperationsHealth({ workspace })) }]; }
