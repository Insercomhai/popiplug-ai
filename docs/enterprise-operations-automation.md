# Enterprise Operations Automation

Mission 51 turns the Enterprise Operations Center into a continuously running production operations layer.

## Worker Architecture

Operations automation runs through `operations-worker.service.js` and `operations-scheduler.service.js`. Workers use Redis queue primitives, retry scheduling, backoff, dead-letter handling, idempotency keys and distributed locks. Worker runs are tracked in `operations_worker_runs`; locks are tracked in `operations_worker_locks`.

Worker services:

- `operations-worker`
- `alert-worker`
- `approval-automation-worker`
- `report-worker`

Docker Compose runs these services on the internal network without public ports.

## Scheduler Architecture

The scheduler coordinates alert evaluation, approval reminders, approval escalation, approval expiration, automatic approval rules, scheduled reports, operations health snapshots, provider health history, worker health history, policy simulation cleanup and event retention cleanup.

## SSE Architecture

Live streams use Server-Sent Events with cookie-backed authentication, workspace context, organization isolation, heartbeat events, reconnect support, Last-Event-ID replay, event replay and connection cleanup.

Endpoints:

- `GET /api/operations/events/stream`
- `GET /api/operations/health/stream`
- `GET /api/alerts/stream`
- `GET /api/approvals/stream`
- `GET /api/reports/:id/stream`

Clients can fall back to polling the existing list endpoints.

## Alert Lifecycle

Alerts support evaluation, cooldown, deduplication, severity, notification routing, acknowledgement, resolution and escalation records.

Alert lifecycle APIs:

- `POST /api/alerts/:id/acknowledge`
- `POST /api/alerts/:id/resolve`

## Approval Automation

Approval automation supports reminder scheduling, escalation scheduling, expiration handling, automatic approvals, automatic rejections, delegated approver metadata, vacation mode metadata and immutable event/audit history.

## Report Scheduling

Scheduled reports support daily, weekly, monthly and custom interval schedules. Supported report types include organization usage, workspace usage, team usage, project usage, billing, provider performance, worker performance, security, compliance, governance, approval activity and audit activity.

## Report Exports

Reports export asynchronously to secure storage as CSV or JSON. PDF and XLSX are represented as extensible renderer contracts for future renderers.

Export APIs:

- `POST /api/reports/:id/export`
- `GET /api/reports/:id/exports`
- `GET /api/reports/exports/:exportId/download`

Downloads require short-lived signed tokens stored in `report_download_tokens`. Report delivery records are stored in `report_deliveries`.

## Secure Delivery

Report exports are organization scoped, audited and delivered through notifications. Download tokens expire quickly and are single-use.

## Docker Deployment

Mission 51 adds internal-only Compose services for operations, alert, approval automation and report workers. Each service depends on Redis and PostgreSQL, has restart policy and health checks, and emits structured JSON logs.

## Troubleshooting

- Check `operations_worker_runs` for failed worker executions.
- Check `operations_worker_locks` for stale locks.
- Check `alert_events` and `alert_acknowledgements` for alert lifecycle state.
- Check `report_exports`, `report_deliveries` and `report_download_tokens` for report export delivery.
- Use SSE polling fallback endpoints when browser EventSource is blocked by a proxy.
