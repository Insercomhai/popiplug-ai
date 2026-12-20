import { recordAuditEvent } from './audit.service.js';
export async function writeAuditPipelineEvent({ workspace, user, req = null, action, targetType = null, targetId = null, provider = null, credits = 0, cost = 0, latencyMs = null, result = 'allowed', metadata = {} }) {
  return recordAuditEvent({ workspace, user, req, action, resourceType: targetType, resourceId: targetId, provider, severity: result === 'denied' || result === 'failed' ? 'medium' : 'info', billingEvent: credits || cost ? action : null, metadata: { ...metadata, credits, cost, latencyMs, result, teamId: workspace?.teamId || null, projectId: workspace?.projectId || null } });
}
export async function auditDeniedAction(args) { return writeAuditPipelineEvent({ ...args, result: 'denied' }); }
export async function auditAllowedAction(args) { return writeAuditPipelineEvent({ ...args, result: 'allowed' }); }
