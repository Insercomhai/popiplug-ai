# Organization-Aware Enforcement

Mission 47 turns the Mission 46 organization, team and project models into platform-wide access control. Personal workspaces remain isolated from organization, team and project workspaces, and product services resolve an active workspace before sensitive actions.

## Architecture

Requests use `workspace-context.middleware.js` to resolve the active workspace from the request body, query string or the user's saved workspace metadata. The middleware attaches `req.workspace` and `req.workspacePermissions`, then enforces any route-level permission such as `analytics.read`, `marketplace.write`, `billing.write` or `models.write`.

`organization-enforcement.service.js` centralizes reusable enforcement helpers:

- `resolveWorkspaceContext` validates personal, organization, team and project membership.
- `workspaceWhere` builds Prisma filters for active workspace isolation.
- `applyWorkspaceMetadata` stamps records with workspace metadata.
- `assertSameWorkspace` blocks cross-workspace record access.
- `auditOrganizationAction` writes organization audit logs and workspace activity records.

## Database

Mission 47 adds enforcement and observability tables:

- `workspace_sessions`
- `invitation_acceptance_logs`
- `organization_usage`
- `team_usage`
- `project_usage`
- `organization_audit_logs`

These complement the existing Mission 46 tables and do not duplicate organizations, members, teams, projects or permissions.

## Invitation Flow

`POST /api/invitations/accept` accepts a raw invite token. The service hashes the token, validates status and expiration, rejects duplicate acceptance, checks the invite email against the authenticated user and then upserts the organization member and optional team member. It records every outcome in `invitation_acceptance_logs` and notifies both inviter and invitee where possible.

Failure states include `not_found`, `expired`, `duplicate`, `invalid` and `email_mismatch`.

## Permission Matrix

Mission 47 reuses the Mission 46 RBAC permission service. Common enforcement points are:

- Creator assets, folders, prompts, styles and assistant sessions: active workspace isolation plus audit logs.
- Workflow Studio workflows, runs, triggers and outputs: active workspace isolation plus workflow permissions.
- Model Hub writes: `models.write`.
- Marketplace publishing and drafts: `marketplace.write`.
- Billing top-ups and organization billing context: `billing.write`.
- Analytics and usage endpoints: `analytics.read`.

Owner/admin roles keep their RBAC overrides through existing `permissionsForRole` and `hasPermission` behavior.

## Product Enforcement

Creator Studio routes now resolve workspace context and pass it into the prompt, style, asset, dashboard and assistant services. Records created in an organization, team or project workspace are stamped in metadata and listed through workspace-aware filters.

Workflow Studio routes resolve workspace context for list, create, import, duplicate, update, run, trigger, run history, timeline and output APIs. The execution engine records organization/team/project usage for workflow runs.

Model Hub AI Router invocations carry `workspace` metadata into router calls. Model registry writes require workspace permissions and are audited.

Marketplace publishing stores workspace metadata, validates updates against the active workspace and scopes `my-items` to the current workspace. Public browsing remains public.

Billing account and credits endpoints return personal credits plus active organization credit context when present. Manual credit top-up requires `billing.write` and is audited.

Analytics APIs require `analytics.read` in the active workspace. Event ingestion attaches workspace metadata when an authenticated workspace exists.

## API Reference

- `POST /api/invitations/accept`
- `GET /api/workspaces/current`
- `POST /api/workspaces/current`
- `GET /api/organizations/:id/usage`
- `GET /api/teams/:id/usage`
- `GET /api/projects/:id/usage`

Existing Creator Studio, Workflow Studio, Model Hub, Marketplace, Billing and Analytics APIs continue to be used; Mission 47 adds workspace context rather than replacing them.

## Troubleshooting

- `workspace_forbidden`: the user is not an active member of the requested organization, team or project.
- `workspace_permission_denied`: the active role does not include the required permission.
- `workspace_scope_mismatch`: the requested organization, team or project usage does not match the active workspace.
- `invitation_expired`: the invite token exists but has passed `expiresAt`.
- `invitation_email_mismatch`: the authenticated user's email does not match the invitation email.

## Limitations

Mission 47 enforces workspace context at service and route boundaries. Some historical personal records may not have workspace metadata; helpers treat missing workspace metadata as personal-scope records for backward compatibility. Full consolidated organization invoicing and approval workflow queues remain delegated to later missions.
