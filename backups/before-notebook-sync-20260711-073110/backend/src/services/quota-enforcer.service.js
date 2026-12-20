import { checkQuota, consumeQuota } from './quota.service.js';
function statusError(message, statusCode = 400, code = 'quota_enforcer_error', details = {}) { return Object.assign(new Error(message), { statusCode, code, details }); }
export function quotaResourceForAction(action = '', payload = {}) {
  if (payload.quotaResource) return payload.quotaResource;
  if (/video/i.test(action)) return 'videos';
  if (/audio|voice|music/i.test(action)) return 'audio';
  if (/workflow.*run|workflow\.execute/i.test(action)) return 'workflow_runs';
  if (/api|webhook/i.test(action)) return 'api_requests';
  if (/marketplace.*upload|marketplace.*publish/i.test(action)) return 'marketplace_uploads';
  if (/community/i.test(action)) return 'community_posts';
  if (/image|avatar/i.test(action)) return 'images';
  return 'tokens';
}
export async function enforceQuota({ user, workspace, action, amount = 1, payload = {}, req = null }) {
  if (!workspace || workspace.type === 'personal') return { enforced: false, remaining: null };
  const resource = quotaResourceForAction(action, payload);
  const check = await checkQuota({ workspace, resource, amount });
  if (!check.allowed) throw statusError('Quota exceeded for this workspace.', 429, 'quota_exceeded', { resource, remaining: check.remaining, policyId: check.policy?.id || null });
  const result = await consumeQuota({ user, workspace, resource, amount, req, metadata: { action, target: payload.target || null } });
  return { enforced: true, resource, remaining: check.remaining, usage: result.usage };
}
