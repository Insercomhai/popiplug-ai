CREATE TABLE IF NOT EXISTS "enterprise_events" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "teamId" TEXT,
  "projectId" TEXT,
  "userId" TEXT,
  "source" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "severity" TEXT NOT NULL DEFAULT 'info',
  "resourceType" TEXT,
  "resourceId" TEXT,
  "provider" TEXT,
  "workerId" TEXT,
  "traceId" TEXT,
  "latencyMs" INTEGER,
  "credits" INTEGER NOT NULL DEFAULT 0,
  "costCents" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "enterprise_events_organizationId_createdAt_idx" ON "enterprise_events"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "enterprise_events_workspaceId_createdAt_idx" ON "enterprise_events"("workspaceId", "createdAt");
CREATE INDEX IF NOT EXISTS "enterprise_events_source_type_idx" ON "enterprise_events"("source", "type");
CREATE INDEX IF NOT EXISTS "enterprise_events_severity_createdAt_idx" ON "enterprise_events"("severity", "createdAt");

CREATE TABLE IF NOT EXISTS "policy_simulations" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "teamId" TEXT,
  "projectId" TEXT,
  "createdById" TEXT,
  "name" TEXT NOT NULL,
  "scenarioType" TEXT NOT NULL DEFAULT 'policy',
  "status" TEXT NOT NULL DEFAULT 'completed',
  "input" JSONB,
  "result" JSONB,
  "affectedUsers" INTEGER NOT NULL DEFAULT 0,
  "affectedOrgs" INTEGER NOT NULL DEFAULT 0,
  "estimatedCost" INTEGER NOT NULL DEFAULT 0,
  "blockedActions" INTEGER NOT NULL DEFAULT 0,
  "approvalChanges" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3)
);
CREATE INDEX IF NOT EXISTS "policy_simulations_organizationId_createdAt_idx" ON "policy_simulations"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "policy_simulations_scenarioType_status_idx" ON "policy_simulations"("scenarioType", "status");

CREATE TABLE IF NOT EXISTS "approval_automation_rules" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "teamId" TEXT,
  "projectId" TEXT,
  "name" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "strategy" TEXT NOT NULL DEFAULT 'conditional',
  "status" TEXT NOT NULL DEFAULT 'active',
  "conditions" JSONB,
  "approvers" JSONB,
  "escalation" JSONB,
  "reminder" JSONB,
  "timeoutMinutes" INTEGER NOT NULL DEFAULT 1440,
  "delegatedToId" TEXT,
  "vacationMode" BOOLEAN NOT NULL DEFAULT false,
  "metadata" JSONB,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "approval_automation_rules_organizationId_status_idx" ON "approval_automation_rules"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "approval_automation_rules_action_status_idx" ON "approval_automation_rules"("action", "status");

CREATE TABLE IF NOT EXISTS "approval_notifications" (
  "id" TEXT PRIMARY KEY,
  "approvalId" TEXT,
  "organizationId" TEXT,
  "userId" TEXT,
  "type" TEXT NOT NULL,
  "channel" TEXT NOT NULL DEFAULT 'in_app',
  "status" TEXT NOT NULL DEFAULT 'pending',
  "scheduledAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "approval_notifications_approvalId_createdAt_idx" ON "approval_notifications"("approvalId", "createdAt");
CREATE INDEX IF NOT EXISTS "approval_notifications_organizationId_status_idx" ON "approval_notifications"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "alert_rules" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "teamId" TEXT,
  "projectId" TEXT,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "severity" TEXT NOT NULL DEFAULT 'warning',
  "threshold" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'active',
  "channels" JSONB,
  "conditions" JSONB,
  "metadata" JSONB,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "alert_rules_organizationId_status_idx" ON "alert_rules"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "alert_rules_type_status_idx" ON "alert_rules"("type", "status");

CREATE TABLE IF NOT EXISTS "alert_events" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "teamId" TEXT,
  "projectId" TEXT,
  "ruleId" TEXT,
  "type" TEXT NOT NULL,
  "severity" TEXT NOT NULL DEFAULT 'warning',
  "status" TEXT NOT NULL DEFAULT 'open',
  "title" TEXT NOT NULL,
  "message" TEXT,
  "source" TEXT,
  "resourceType" TEXT,
  "resourceId" TEXT,
  "metadata" JSONB,
  "triggeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3)
);
CREATE INDEX IF NOT EXISTS "alert_events_organizationId_triggeredAt_idx" ON "alert_events"("organizationId", "triggeredAt");
CREATE INDEX IF NOT EXISTS "alert_events_type_status_idx" ON "alert_events"("type", "status");
CREATE INDEX IF NOT EXISTS "alert_events_severity_triggeredAt_idx" ON "alert_events"("severity", "triggeredAt");

CREATE TABLE IF NOT EXISTS "system_health" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "source" TEXT NOT NULL,
  "component" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ok',
  "latencyMs" INTEGER,
  "errorRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "system_health_organizationId_checkedAt_idx" ON "system_health"("organizationId", "checkedAt");
CREATE INDEX IF NOT EXISTS "system_health_source_component_idx" ON "system_health"("source", "component");

CREATE TABLE IF NOT EXISTS "provider_health_history" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "providerId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'unknown',
  "successRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "failureRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "averageLatency" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "provider_health_history_providerId_checkedAt_idx" ON "provider_health_history"("providerId", "checkedAt");
CREATE INDEX IF NOT EXISTS "provider_health_history_organizationId_checkedAt_idx" ON "provider_health_history"("organizationId", "checkedAt");

CREATE TABLE IF NOT EXISTS "worker_health_history" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workerId" TEXT,
  "workerType" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'unknown',
  "queueDepth" INTEGER NOT NULL DEFAULT 0,
  "activeJobs" INTEGER NOT NULL DEFAULT 0,
  "averageQueueMs" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "worker_health_history_workerType_checkedAt_idx" ON "worker_health_history"("workerType", "checkedAt");
CREATE INDEX IF NOT EXISTS "worker_health_history_organizationId_checkedAt_idx" ON "worker_health_history"("organizationId", "checkedAt");

CREATE TABLE IF NOT EXISTS "enterprise_reports" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT,
  "workspaceType" TEXT,
  "workspaceId" TEXT,
  "teamId" TEXT,
  "projectId" TEXT,
  "createdById" TEXT,
  "type" TEXT NOT NULL,
  "period" TEXT NOT NULL DEFAULT 'daily',
  "title" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'completed',
  "metrics" JSONB,
  "storageKey" TEXT,
  "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "enterprise_reports_organizationId_generatedAt_idx" ON "enterprise_reports"("organizationId", "generatedAt");
CREATE INDEX IF NOT EXISTS "enterprise_reports_type_period_idx" ON "enterprise_reports"("type", "period");
