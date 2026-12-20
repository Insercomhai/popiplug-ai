# Enterprise Governance and Compliance Platform

Mission 48 adds a centralized governance layer on top of Missions 44-47. It does not replace Workspace, RBAC, Billing, Creator Studio, Workflow Studio, Marketplace, Analytics, Notifications, Job Engine or AI Router. It adds policy, approval, audit, compliance, security, billing governance and quota modules that reuse active workspace context.

## Governance Architecture

Governance APIs use the Mission 47 `workspaceContext` middleware. The active workspace supplies organization, team, project and permission context. Services write `audit_events` and, when organization-scoped, also mirror sensitive actions into `organization_audit_logs`.

Core modules:

- Governance Dashboard
- Policy Engine
- Approval Center
- Organization Billing Center
- Cost Center Management
- Enterprise Audit Explorer
- Compliance Center
- Security Center
- Quota Manager
- Risk Dashboard
- Organization Health Dashboard

## Policy Engine

Policies are stored in `governance_policies` and `governance_rules`. Policies may target platform, organization, workspace, team, project or user scope. Supported rules include allowed models/providers, prompt length, media limits, file types, storage, workflow nodes, marketplace/community publishing, API access, webhook access, billing limits and team/project restrictions.

AI Router calls with workspace context evaluate policies before execution. Policy violations return `policy_violation`.

## Approval Engine

Approvals use:

- `approval_requests`
- `approval_steps`
- `approval_comments`

Approval states are draft, pending, approved, rejected, cancelled and expired. The engine supports sequential and parallel metadata, required approvers, automatic expiration checks, comments and decision history. Approval decisions notify the requester and audit the action.

## Billing Governance

Organization billing governance uses:

- `organization_wallets`
- `organization_budgets`
- `cost_centers`
- `billing_allocations`

The billing center exposes shared credits, department budgets, cost centers, budget alerts, spending limits, invoice-style allocation records and AI/storage/provider/department breakdown hooks.

## Security Center

Security center surfaces MFA enforcement policy records, password policy records, organization sessions, trusted devices, API key audit visibility, secret rotation controls, IP allow/deny list policy records and risk event feeds.

Security data uses:

- `security_policies`
- `trusted_devices`
- `organization_sessions`
- `risk_events`

## Compliance Center

Compliance preparation covers GDPR, LGPD, SOC2 and ISO27001. It supports data export/deletion request tracking, privacy requests, consent/compliance events, retention policies and audit reports.

Compliance data uses:

- `compliance_requests`
- `compliance_events`
- `retention_policies`

## Audit Explorer

Audit explorer reads `audit_events` with filters for organization, workspace, team, project, user, resource, action, date, severity, IP address, API key, provider and billing event. Exports are tracked in `audit_exports` and support JSON/CSV metadata.

## Resource Governance

Quota policies and usage are stored in `quota_policies` and `quota_usage`. Supported resources include images/day, videos/day, audio/day, tokens/day, workflow runs, concurrent jobs, storage, API requests, marketplace uploads and community posts.

AI Router consumes image/video/audio/token quotas when workspace context exists.

## API Reference

- `GET /api/governance`
- `GET /api/governance/dashboard`
- `GET /api/policies`
- `POST /api/policies`
- `PUT /api/policies/:id`
- `DELETE /api/policies/:id`
- `GET /api/approvals`
- `POST /api/approvals`
- `POST /api/approvals/:id/approve`
- `POST /api/approvals/:id/reject`
- `GET /api/enterprise/billing`
- `POST /api/enterprise/billing/cost-centers`
- `POST /api/enterprise/billing/budgets`
- `GET /api/audit`
- `POST /api/audit/exports`
- `GET /api/security`
- `POST /api/security/policies`
- `POST /api/security/trusted-devices`
- `GET /api/security/risk`
- `POST /api/security/risk`
- `GET /api/compliance`
- `POST /api/compliance/requests`
- `POST /api/compliance/retention-policies`
- `GET /api/quotas`
- `POST /api/quotas`

## Permission Matrix

- `governance.read`: view governance dashboard, policies, approvals and quotas.
- `governance.write`: create/update policies, approvals and quotas.
- `governance.approve`: approve or reject approval requests.
- `audit.read`: view audit explorer.
- `audit.export`: create audit exports.
- `security.read`: view security center and risk dashboard.
- `security.write`: create security policies, trusted devices and risk events.
- `compliance.read`: view compliance center.
- `compliance.write`: create compliance requests and retention policies.
- `billing.read`: view enterprise billing center.
- `billing.write`: create budgets and cost centers.

Owner keeps wildcard access. Admin receives governance, audit, security and compliance wildcard access. Manager and reviewer receive read/review oriented permissions.

## Limitations

Mission 48 provides the production-ready foundation and API surface for enterprise governance. Some enforcement points are integrated directly through AI Router and workspace-scoped APIs; deeper per-action approval gates across every product workflow can be expanded with product-specific approval adapters in the next mission.

## Enforcement Pipeline

Mission 49 wires product actions through `governance-enforcer.service.js`. Protected actions execute the same ordered pipeline:

1. Authentication through existing auth middleware or API key authentication.
2. Workspace context through Mission 47 `workspaceContext`.
3. RBAC through existing workspace permissions.
4. Policy evaluation through `policy.service.js`.
5. Quota checks through `quota-enforcer.service.js` and `quota_usage`.
6. Approval checks through `approval-adapter.service.js` and `approval_requests`.
7. Budget checks through `billing-validator.service.js` and billing governance tables.
8. Execution through existing AI Router, Job Engine, Storage, product services and route handlers.
9. Notifications and Analytics through existing services.
10. Audit logging through `audit-pipeline.service.js` and `audit_events`.

The enforcer is backward compatible with personal workspaces. Personal workspace actions are audited but organization-only policy, approval, quota and budget controls are skipped unless workspace metadata is present.

## Approval Lifecycle

Approval enforcement supports automatic pass-through, manual approval, conditional approval through policy rules, expiration and approval decisions. Policies can define `approvalRequiredActions`, and callers can provide an approved `approvalId` to continue a previously blocked action. Without an approved request, the adapter creates an approval request and returns `approval_required` with the approval id.

## Policy Flow

The policy engine validates allowed models, allowed providers, prompt size, workflow nodes, marketplace publishing, community publishing, billing limits and credit usage. A violation blocks execution with `policy_violation` before AI Router, Workflow Engine, Marketplace, Billing or Developer actions run.

## Quota Flow

`quota-enforcer.service.js` maps actions to governed resources such as images, videos, audio, tokens, workflow runs, API requests, marketplace uploads and community posts. It checks `quota_policies`, writes `quota_usage`, and blocks with `quota_exceeded` when a limit would be crossed.

## Audit Flow

`audit-pipeline.service.js` records allowed and denied actions with organization, workspace, team, project, user, action, target, provider, credits, cost, latency and result metadata. Organization actions are also mirrored through existing organization audit logging.

## Product Enforcement Adapters

Mission 49 currently wires enforcement into:

- Creator and generation flows through AI Router and prompt optimization/translation routes.
- Workflow execution and workflow AI nodes through Workflow Engine and AI Router.
- Marketplace publishing, updates, purchases, reviews and reports.
- Billing checkout, subscription changes, subscription cancellation and credit top-ups.
- Developer API key creation, webhook registration and SDK playground access.
- Enterprise team creation, project creation, invitations, member changes and workspace switching.

Further product-specific adapters can extend the same enforcer without duplicating governance logic.
