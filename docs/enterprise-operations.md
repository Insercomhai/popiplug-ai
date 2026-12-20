# Enterprise Operations Center

Mission 50 adds the operational layer for enterprise governance. It turns policy, approval, quota, billing, audit, provider, worker and analytics signals into observable production controls.

## Operations Architecture

The Operations Center is built on top of the existing Governance, RBAC, Workspace Context, Billing, Analytics, AI Router, Job Engine, Notifications and Audit services. It does not replace those systems. The main aggregator is `operations.service.js`, which composes governance status, observability, alerts, simulations, approval automation, reports, quotas, billing and enterprise events.

Core APIs:

- `GET /api/operations`
- `GET /api/operations/dashboard`
- `GET /api/operations/events`
- `GET /api/operations/health`
- `GET /api/observability`
- `GET /api/alerts`
- `POST /api/alerts`
- `GET /api/reports`
- `POST /api/reports/generate`
- `GET /api/simulations`
- `POST /api/simulations`

All APIs require authentication, workspace context and governance permissions.

## Observability

`observability.service.js` aggregates provider health, worker health, queue data, AI success and failure rates, average generation time, average queue time, API latency and error heatmap data. It records snapshots in:

- `system_health`
- `provider_health_history`
- `worker_health_history`

## Alert Engine

`alert-engine.service.js` manages alert rules and alert events. Supported alert classes include provider offline, worker offline, quota exceeded, budget exceeded, policy violations, approval backlog, storage limits, billing failures, security events and high API latency.

Alert events publish enterprise events and use the existing notification service.

## Simulation Engine

`simulation.service.js` provides dry-run policy simulations for quota policies, billing policies, model restrictions, organization limits and approval flows. Simulations do not mutate production policies. Results include affected users, affected organizations, estimated costs, blocked actions and approval changes.

## Approval Automation

`approval-automation.service.js` supports automatic approvals, conditional approvals, rule-based approvals, reminders, escalation metadata, timeout handling, delegated approvers, vacation mode and bulk approval runs. It reuses the existing approval engine for final decisions.

## Executive Reports

`enterprise-report.service.js` generates daily, weekly, monthly, organization, workspace, provider, revenue, usage, compliance and security reports. Reports compose Analytics, Audit, Billing Governance, Compliance, Security Center and Observability data.

## Event Streaming

`event-stream.service.js` creates centralized enterprise events from Workflow, Creator, Marketplace, Community, Billing, Security, Compliance, Audit, AI Router, Workers, Providers, Notifications and Governance sources. Events are stored in `enterprise_events` and surfaced in the live timeline.

## API Reference

Operations:

- `GET /api/operations` returns the full operations overview.
- `GET /api/operations/dashboard` returns dashboard modules and live metrics.
- `GET /api/operations/events` returns enterprise events.
- `GET /api/operations/health` returns provider, worker and alert health.

Alerts:

- `GET /api/alerts` lists alert rules and alert events.
- `POST /api/alerts` creates an alert rule.

Reports:

- `GET /api/reports` lists generated reports.
- `POST /api/reports/generate` generates a report.

Simulations:

- `GET /api/simulations` lists simulations.
- `POST /api/simulations` runs a dry-run simulation.

## Operational Guarantees

- Workspace context is resolved before every operations API.
- RBAC is enforced using governance permissions.
- Audit events are generated for enterprise events and operational actions.
- Existing governance engines remain the source of truth.
- Personal workspaces remain backward compatible.

## Mission 51 Automation Layer

Mission 51 adds continuous operations workers, live SSE streams, scheduled alert evaluation, approval reminders and escalations, scheduled report generation, CSV/JSON exports and secure report delivery.

New APIs:

- `GET /api/operations/events/stream`
- `GET /api/operations/health/stream`
- `GET /api/alerts/stream`
- `GET /api/approvals/stream`
- `GET /api/reports/:id/stream`
- `POST /api/alerts/:id/acknowledge`
- `POST /api/alerts/:id/resolve`
- `POST /api/reports/:id/export`
- `GET /api/reports/:id/exports`
- `GET /api/reports/exports/:exportId/download`

See `docs/enterprise-operations-automation.md` for worker, scheduler, SSE, alert lifecycle, approval automation, report export, secure delivery and Docker deployment details.
