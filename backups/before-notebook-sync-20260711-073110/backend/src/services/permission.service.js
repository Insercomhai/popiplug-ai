export const ENTERPRISE_ROLES = ['owner', 'admin', 'manager', 'creator', 'editor', 'reviewer', 'viewer'];
export const ROLE_PERMISSIONS = {
  owner: ['*'],
  admin: ['assets.*', 'models.*', 'workflows.*', 'prompts.*', 'billing.*', 'marketplace.*', 'community.*', 'api_keys.*', 'analytics.*', 'members.*', 'projects.*', 'teams.*', 'governance.*', 'audit.*', 'security.*', 'compliance.*'],
  manager: ['assets.*', 'models.read', 'workflows.*', 'prompts.*', 'marketplace.publish', 'community.publish', 'analytics.read', 'members.invite', 'projects.*', 'teams.read', 'governance.read', 'governance.approve', 'audit.read', 'security.read', 'compliance.read', 'billing.read'],
  creator: ['assets.*', 'models.read', 'workflows.create', 'workflows.read', 'prompts.*', 'marketplace.publish', 'community.publish', 'projects.read'],
  editor: ['assets.write', 'assets.read', 'workflows.write', 'workflows.read', 'prompts.write', 'prompts.read', 'projects.read'],
  reviewer: ['assets.read', 'workflows.read', 'prompts.read', 'marketplace.review', 'community.review', 'projects.read', 'governance.read', 'governance.approve', 'audit.read'],
  viewer: ['assets.read', 'models.read', 'workflows.read', 'prompts.read', 'projects.read']
};

export function normalizeRole(role = 'viewer') {
  const value = String(role || 'viewer').toLowerCase();
  if (!ENTERPRISE_ROLES.includes(value)) throw Object.assign(new Error('Invalid enterprise role.'), { statusCode: 400, code: 'invalid_enterprise_role' });
  return value;
}

export function hasPermission(permissions = [], permission = '') {
  if (!permission) return false;
  const list = Array.isArray(permissions) ? permissions : [];
  return list.includes('*') || list.includes(permission) || list.some((item) => item.endsWith('.*') && permission.startsWith(item.slice(0, -1)));
}

export function permissionsForRole(role, extra = []) {
  return [...new Set([...(ROLE_PERMISSIONS[normalizeRole(role)] || []), ...(Array.isArray(extra) ? extra : [])])];
}

export function canRole(role, permission, extra = []) {
  return hasPermission(permissionsForRole(role, extra), permission);
}

export function requirePermission(member, permission) {
  if (!member || member.status !== 'active') throw Object.assign(new Error('Workspace membership required.'), { statusCode: 403, code: 'workspace_member_required' });
  const allowed = canRole(member.role, permission, member.permissions || []);
  if (!allowed) throw Object.assign(new Error('Insufficient workspace permission.'), { statusCode: 403, code: 'workspace_permission_denied' });
  return true;
}
