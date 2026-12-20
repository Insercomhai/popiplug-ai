CREATE TABLE IF NOT EXISTS "operations_worker_runs" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workerType" TEXT NOT NULL,
  "jobType" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'running',
  "attempt" INTEGER NOT NULL DEFAULT 1,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "durationMs" INTEGER,
  "error" TEXT,
  "metadata" JSONB
);
CREATE UNIQUE INDEX IF NOT EXISTS "operations_worker_runs_workerType_idempotencyKey_key" ON "operations_worker_runs"("workerType", "idempotencyKey");
CREATE INDEX IF NOT EXISTS "operations_worker_runs_organizationId_startedAt_idx" ON "operations_worker_runs"("organizationId", "startedAt");
CREATE INDEX IF NOT EXISTS "operations_worker_runs_workerType_status_idx" ON "operations_worker_runs"("workerType", "status");

CREATE TABLE IF NOT EXISTS "operations_worker_locks" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "lockKey" TEXT NOT NULL UNIQUE,
  "ownerId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "operations_worker_locks_organizationId_expiresAt_idx" ON "operations_worker_locks"("organizationId", "expiresAt");

CREATE TABLE IF NOT EXISTS "scheduled_reports" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "teamId" TEXT,
  "projectId" TEXT,
  "createdById" TEXT,
  "name" TEXT NOT NULL,
  "reportType" TEXT NOT NULL,
  "interval" TEXT NOT NULL DEFAULT 'daily',
  "format" TEXT NOT NULL DEFAULT 'json',
  "status" TEXT NOT NULL DEFAULT 'active',
  "recipients" JSONB,
  "nextRunAt" TIMESTAMP(3),
  "lastRunAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "scheduled_reports_organizationId_status_idx" ON "scheduled_reports"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "scheduled_reports_nextRunAt_status_idx" ON "scheduled_reports"("nextRunAt", "status");

CREATE TABLE IF NOT EXISTS "report_exports" (
  "id" TEXT PRIMARY KEY,
  "reportId" TEXT NOT NULL,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "userId" TEXT,
  "format" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "storageKey" TEXT,
  "sizeBytes" INTEGER NOT NULL DEFAULT 0,
  "checksum" TEXT,
  "error" TEXT,
  "attempt" INTEGER NOT NULL DEFAULT 1,
  "expiresAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3)
);
CREATE INDEX IF NOT EXISTS "report_exports_reportId_createdAt_idx" ON "report_exports"("reportId", "createdAt");
CREATE INDEX IF NOT EXISTS "report_exports_organizationId_createdAt_idx" ON "report_exports"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "report_exports_status_createdAt_idx" ON "report_exports"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "report_deliveries" (
  "id" TEXT PRIMARY KEY,
  "exportId" TEXT NOT NULL,
  "organizationId" TEXT,
  "userId" TEXT,
  "channel" TEXT NOT NULL DEFAULT 'in_app',
  "status" TEXT NOT NULL DEFAULT 'pending',
  "destination" TEXT,
  "deliveredAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "report_deliveries_exportId_createdAt_idx" ON "report_deliveries"("exportId", "createdAt");
CREATE INDEX IF NOT EXISTS "report_deliveries_organizationId_status_idx" ON "report_deliveries"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "report_download_tokens" (
  "id" TEXT PRIMARY KEY,
  "exportId" TEXT NOT NULL,
  "organizationId" TEXT,
  "userId" TEXT,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "report_download_tokens_exportId_createdAt_idx" ON "report_download_tokens"("exportId", "createdAt");
CREATE INDEX IF NOT EXISTS "report_download_tokens_organizationId_expiresAt_idx" ON "report_download_tokens"("organizationId", "expiresAt");

CREATE TABLE IF NOT EXISTS "event_stream_offsets" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceId" TEXT,
  "userId" TEXT,
  "streamType" TEXT NOT NULL,
  "lastEventId" TEXT,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "metadata" JSONB
);
CREATE UNIQUE INDEX IF NOT EXISTS "event_stream_offsets_organizationId_workspaceId_userId_streamType_key" ON "event_stream_offsets"("organizationId", "workspaceId", "userId", "streamType");
CREATE INDEX IF NOT EXISTS "event_stream_offsets_lastSeenAt_idx" ON "event_stream_offsets"("lastSeenAt");

CREATE TABLE IF NOT EXISTS "alert_acknowledgements" (
  "id" TEXT PRIMARY KEY,
  "alertId" TEXT NOT NULL,
  "organizationId" TEXT,
  "userId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'acknowledged',
  "comment" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "alert_acknowledgements_alertId_createdAt_idx" ON "alert_acknowledgements"("alertId", "createdAt");
CREATE INDEX IF NOT EXISTS "alert_acknowledgements_organizationId_createdAt_idx" ON "alert_acknowledgements"("organizationId", "createdAt");

CREATE TABLE IF NOT EXISTS "alert_escalations" (
  "id" TEXT PRIMARY KEY,
  "alertId" TEXT NOT NULL,
  "organizationId" TEXT,
  "level" INTEGER NOT NULL DEFAULT 1,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "escalatedToId" TEXT,
  "escalatedAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "alert_escalations_alertId_level_idx" ON "alert_escalations"("alertId", "level");
CREATE INDEX IF NOT EXISTS "alert_escalations_organizationId_status_idx" ON "alert_escalations"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "approval_reminder_jobs" (
  "id" TEXT PRIMARY KEY,
  "approvalId" TEXT NOT NULL,
  "organizationId" TEXT,
  "userId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'scheduled',
  "scheduledAt" TIMESTAMP(3) NOT NULL,
  "sentAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "approval_reminder_jobs_approvalId_scheduledAt_idx" ON "approval_reminder_jobs"("approvalId", "scheduledAt");
CREATE INDEX IF NOT EXISTS "approval_reminder_jobs_organizationId_status_idx" ON "approval_reminder_jobs"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "approval_escalation_jobs" (
  "id" TEXT PRIMARY KEY,
  "approvalId" TEXT NOT NULL,
  "organizationId" TEXT,
  "escalatedToId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'scheduled',
  "scheduledAt" TIMESTAMP(3) NOT NULL,
  "escalatedAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "approval_escalation_jobs_approvalId_scheduledAt_idx" ON "approval_escalation_jobs"("approvalId", "scheduledAt");
CREATE INDEX IF NOT EXISTS "approval_escalation_jobs_organizationId_status_idx" ON "approval_escalation_jobs"("organizationId", "status");
