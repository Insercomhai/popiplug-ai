# Enterprise Workspaces and Organizations

Mission 46 adds the collaboration layer for PopiPlug AI. Enterprise Workspace does not replace Creator Studio, Workflow Studio, Marketplace, Community, Billing or Analytics. It adds organization, team, project, role and permission context that those systems can reuse.

## Architecture

Backend services:

- `organization.service.js`: organization profiles, branding/settings/storage/billing metadata, members, invitations, organization API keys and audit activity.
- `workspace.service.js`: personal, organization, team and shared workspace listing/switching.
- `team.service.js`: teams, departments and team members.
- `project.service.js`: personal and organization projects, project members and project isolation.
- `permission.service.js`: enterprise RBAC roles and granular permission checks.

Frontend pages:

- `/workspace`
- `/organizations`
- `/teams`
- `/projects`
- `/settings/organization`

## Organizations

Organizations are stored in `organizations` and include profile, branding, settings, storage, credits and billing metadata. Members are stored in `organization_members`. Invitations are stored in `organization_invitations` with token hashes, status and expiration.

Organization API keys are stored in `organization_api_keys` with hashed tokens and granular permission scopes.

## Workspaces

Supported workspace types:

- Personal workspace: the user's existing personal context.
- Organization workspace: an organization member context.
- Team workspace: a team member context.
- Shared workspace: a project member context.

Workspace switching validates membership and stores the active workspace in user metadata. Every switch writes `workspace_activity`.

## Teams

Teams and departments are stored in `teams`; memberships are stored in `team_members`. Team creation requires organization permissions and writes workspace activity. Teams can own or scope assets, workflows, models and prompts through project/workspace metadata and later direct object references.

## Projects

The existing `Project` model is extended with nullable `organizationId`, `teamId`, `visibility`, `description` and `metadata` fields. Existing personal projects remain valid. Project sharing is implemented through `project_members` and `project_permissions`.

## RBAC

Roles:

- Owner
- Admin
- Manager
- Creator
- Editor
- Reviewer
- Viewer

Permission areas:

- Assets
- Models
- Workflows
- Prompts
- Billing
- Marketplace
- Community
- API Keys
- Analytics
- Members
- Projects
- Teams

Wildcard permissions such as `assets.*` and global `*` are supported.

## API Reference

- `GET /api/organizations`
- `POST /api/organizations`
- `PUT /api/organizations/:id`
- `DELETE /api/organizations/:id`
- `POST /api/organizations/:id/api-keys`
- `POST /api/organizations/:id/invitations`
- `GET /api/workspaces`
- `POST /api/workspaces/switch`
- `GET /api/projects`
- `POST /api/projects`
- `PUT /api/projects/:id`
- `PATCH /api/projects/:id`
- `DELETE /api/projects/:id`
- `POST /api/projects/:id/members`
- `GET /api/teams`
- `POST /api/teams`
- `POST /api/teams/members`
- `POST /api/invitations`

## Security

- Every enterprise endpoint uses existing authentication.
- Organization, team and project access is isolated by membership.
- RBAC checks guard organization edits, teams, projects, invites and API keys.
- Invitations expire and store only token hashes.
- Organization API keys store only hashes and masked prefixes.
- Audit events are written to `workspace_activity`.
- Analytics and notifications reuse existing services.

## Integrations

Creator Studio, Workflow Studio, Marketplace, Community, Billing, AI Router and Job Engine remain the source systems. Enterprise Workspace provides the organization/team/project context used to scope sharing, billing, analytics and asset visibility.

## Known Limitations

- Deep object-level enforcement for every existing asset/workflow/model route should be expanded incrementally in follow-up missions.
- Invitation acceptance flow is not exposed yet; creation, expiration and audit records are implemented.
- Organization billing stores metadata and credit fields; full consolidated invoicing remains delegated to the existing Billing system.

## Next Recommended Mission

Mission 47 should add organization-aware enforcement across Creator assets, Workflow Studio, Model Hub, Marketplace publishing, Billing invoices and Analytics dashboards, plus invitation acceptance and team-scoped E2E tests.