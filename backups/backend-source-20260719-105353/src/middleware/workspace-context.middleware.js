import { resolveWorkspaceContext, assertWorkspacePermission } from '../services/organization-enforcement.service.js';

export function workspaceContext(options = {}) {
  const { required = null, optional = true } = options;
  return async (req, res, next) => {
    try {
      if (!req.user) {
        if (optional) return next();
        return res.status(401).json({ error: 'unauthorized', message: 'Login required.' });
      }
      const requested = req.body?.workspace || req.query?.workspaceType ? { type: req.body?.workspace?.type || req.query.workspaceType, id: req.body?.workspace?.id || req.query.workspaceId } : null;
      req.workspace = await resolveWorkspaceContext(req.user, requested);
      req.workspacePermissions = req.workspace?.permissions || [];
      if (required) assertWorkspacePermission(req.workspace, required);
      next();
    } catch (error) {
      res.status(error.statusCode || 403).json({ error: error.code || 'workspace_error', message: error.message });
    }
  };
}

export function requireWorkspacePermission(permission) {
  return workspaceContext({ required: permission, optional: false });
}