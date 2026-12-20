-- Mission 48: Enterprise Governance and Compliance Platform

CREATE TABLE IF NOT EXISTS "governance_policies" (
  "id" TEXT PRIMARY KEY, "organizationId" TEXT, "workspaceType" TEXT, "workspaceId" TEXT, "teamId" TEXT, "projectId" TEXT, "userId" TEXT, "name" TEXT NOT NULL, "description" TEXT, "targetType" TEXT NOT NULL DEFAULT 'organization', "category" TEXT NOT NULL DEFAULT 'general', "status" TEXT NOT NULL DEFAULT 'active', "severity" TEXT NOT NULL DEFAULT 'medium', "rules" JSONB, "metadata" JSONB, "createdById" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "deletedAt" TIMESTAMP(3)
);
CREATE INDEX IF NOT EXISTS "governance_policies_organizationId_status_idx" ON "governance_policies"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "governance_policies_targetType_workspaceId_idx" ON "governance_policies"("targetType", "workspaceId");
CREATE INDEX IF NOT EXISTS "governance_policies_category_status_idx" ON "governance_policies"("category", "status");

CREATE TABLE IF NOT EXISTS "governance_rules" ("id" TEXT PRIMARY KEY, "policyId" TEXT, "organizationId" TEXT, "key" TEXT NOT NULL, "operator" TEXT NOT NULL DEFAULT 'equals', "value" JSONB, "effect" TEXT NOT NULL DEFAULT 'deny', "status" TEXT NOT NULL DEFAULT 'active', "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "governance_rules_policyId_status_idx" ON "governance_rules"("policyId", "status");
CREATE INDEX IF NOT EXISTS "governance_rules_organizationId_key_idx" ON "governance_rules"("organizationId", "key");

CREATE TABLE IF NOT EXISTS "approval_requests" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "workspaceType" TEXT, "workspaceId" TEXT, "teamId" TEXT, "projectId" TEXT, "requesterId" TEXT, "resourceType" TEXT NOT NULL, "resourceId" TEXT, "action" TEXT NOT NULL, "title" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'pending', "strategy" TEXT NOT NULL DEFAULT 'sequential', "requiredCount" INTEGER NOT NULL DEFAULT 1, "currentStep" INTEGER NOT NULL DEFAULT 1, "expiresAt" TIMESTAMP(3), "decidedAt" TIMESTAMP(3), "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "approval_requests_organizationId_status_idx" ON "approval_requests"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "approval_requests_requesterId_createdAt_idx" ON "approval_requests"("requesterId", "createdAt");
CREATE INDEX IF NOT EXISTS "approval_requests_resourceType_resourceId_idx" ON "approval_requests"("resourceType", "resourceId");

CREATE TABLE IF NOT EXISTS "approval_steps" ("id" TEXT PRIMARY KEY, "approvalId" TEXT NOT NULL, "stepOrder" INTEGER NOT NULL DEFAULT 1, "mode" TEXT NOT NULL DEFAULT 'sequential', "approverUserId" TEXT, "approverRole" TEXT, "status" TEXT NOT NULL DEFAULT 'pending', "decidedById" TEXT, "decidedAt" TIMESTAMP(3), "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "approval_steps_approvalId_stepOrder_idx" ON "approval_steps"("approvalId", "stepOrder");
CREATE INDEX IF NOT EXISTS "approval_steps_approverUserId_status_idx" ON "approval_steps"("approverUserId", "status");

CREATE TABLE IF NOT EXISTS "approval_comments" ("id" TEXT PRIMARY KEY, "approvalId" TEXT NOT NULL, "userId" TEXT, "body" TEXT NOT NULL, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "approval_comments_approvalId_createdAt_idx" ON "approval_comments"("approvalId", "createdAt");

CREATE TABLE IF NOT EXISTS "organization_budgets" ("id" TEXT PRIMARY KEY, "organizationId" TEXT NOT NULL, "costCenterId" TEXT, "name" TEXT NOT NULL, "period" TEXT NOT NULL DEFAULT 'monthly', "amountCredits" INTEGER NOT NULL DEFAULT 0, "spentCredits" INTEGER NOT NULL DEFAULT 0, "alertThreshold" INTEGER NOT NULL DEFAULT 80, "status" TEXT NOT NULL DEFAULT 'active', "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "organization_budgets_organizationId_status_idx" ON "organization_budgets"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "organization_budgets_costCenterId_idx" ON "organization_budgets"("costCenterId");

CREATE TABLE IF NOT EXISTS "organization_wallets" ("id" TEXT PRIMARY KEY, "organizationId" TEXT NOT NULL UNIQUE, "balance" INTEGER NOT NULL DEFAULT 0, "reserved" INTEGER NOT NULL DEFAULT 0, "lifetimeEarned" INTEGER NOT NULL DEFAULT 0, "lifetimeSpent" INTEGER NOT NULL DEFAULT 0, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS "cost_centers" ("id" TEXT PRIMARY KEY, "organizationId" TEXT NOT NULL, "departmentId" TEXT, "name" TEXT NOT NULL, "code" TEXT NOT NULL, "ownerId" TEXT, "monthlyBudget" INTEGER NOT NULL DEFAULT 0, "status" TEXT NOT NULL DEFAULT 'active', "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "deletedAt" TIMESTAMP(3));
CREATE UNIQUE INDEX IF NOT EXISTS "cost_centers_organizationId_code_key" ON "cost_centers"("organizationId", "code");
CREATE INDEX IF NOT EXISTS "cost_centers_organizationId_status_idx" ON "cost_centers"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "billing_allocations" ("id" TEXT PRIMARY KEY, "organizationId" TEXT NOT NULL, "costCenterId" TEXT, "userId" TEXT, "projectId" TEXT, "category" TEXT NOT NULL, "credits" INTEGER NOT NULL DEFAULT 0, "amountCents" INTEGER NOT NULL DEFAULT 0, "provider" TEXT, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "billing_allocations_organizationId_createdAt_idx" ON "billing_allocations"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "billing_allocations_costCenterId_createdAt_idx" ON "billing_allocations"("costCenterId", "createdAt");

CREATE TABLE IF NOT EXISTS "audit_exports" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "userId" TEXT, "format" TEXT NOT NULL DEFAULT 'json', "status" TEXT NOT NULL DEFAULT 'pending', "filters" JSONB, "storageKey" TEXT, "expiresAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "completedAt" TIMESTAMP(3));
CREATE INDEX IF NOT EXISTS "audit_exports_organizationId_createdAt_idx" ON "audit_exports"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "audit_exports_userId_createdAt_idx" ON "audit_exports"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "audit_events" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "workspaceType" TEXT, "workspaceId" TEXT, "teamId" TEXT, "projectId" TEXT, "userId" TEXT, "action" TEXT NOT NULL, "resourceType" TEXT, "resourceId" TEXT, "severity" TEXT NOT NULL DEFAULT 'info', "ipAddress" TEXT, "userAgent" TEXT, "apiKeyId" TEXT, "provider" TEXT, "billingEvent" TEXT, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "audit_events_organizationId_createdAt_idx" ON "audit_events"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "audit_events_workspaceId_createdAt_idx" ON "audit_events"("workspaceId", "createdAt");
CREATE INDEX IF NOT EXISTS "audit_events_userId_createdAt_idx" ON "audit_events"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "audit_events_action_createdAt_idx" ON "audit_events"("action", "createdAt");
CREATE INDEX IF NOT EXISTS "audit_events_severity_createdAt_idx" ON "audit_events"("severity", "createdAt");

CREATE TABLE IF NOT EXISTS "compliance_requests" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "userId" TEXT, "type" TEXT NOT NULL, "framework" TEXT NOT NULL DEFAULT 'gdpr', "status" TEXT NOT NULL DEFAULT 'pending', "subjectUserId" TEXT, "request" JSONB, "result" JSONB, "dueAt" TIMESTAMP(3), "completedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "compliance_requests_organizationId_status_idx" ON "compliance_requests"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "compliance_requests_type_createdAt_idx" ON "compliance_requests"("type", "createdAt");

CREATE TABLE IF NOT EXISTS "compliance_events" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "requestId" TEXT, "framework" TEXT NOT NULL, "eventType" TEXT NOT NULL, "severity" TEXT NOT NULL DEFAULT 'info', "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "compliance_events_organizationId_createdAt_idx" ON "compliance_events"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "compliance_events_framework_eventType_idx" ON "compliance_events"("framework", "eventType");

CREATE TABLE IF NOT EXISTS "retention_policies" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "resourceType" TEXT NOT NULL, "retentionDays" INTEGER NOT NULL DEFAULT 365, "action" TEXT NOT NULL DEFAULT 'archive', "status" TEXT NOT NULL DEFAULT 'active', "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "retention_policies_organizationId_resourceType_idx" ON "retention_policies"("organizationId", "resourceType");

CREATE TABLE IF NOT EXISTS "security_policies" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "name" TEXT NOT NULL, "policyType" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'active', "rules" JSONB, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "security_policies_organizationId_policyType_idx" ON "security_policies"("organizationId", "policyType");

CREATE TABLE IF NOT EXISTS "trusted_devices" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "userId" TEXT NOT NULL, "fingerprint" TEXT NOT NULL, "label" TEXT, "ipAddress" TEXT, "userAgent" TEXT, "status" TEXT NOT NULL DEFAULT 'trusted', "expiresAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "lastSeenAt" TIMESTAMP(3));
CREATE UNIQUE INDEX IF NOT EXISTS "trusted_devices_userId_fingerprint_key" ON "trusted_devices"("userId", "fingerprint");
CREATE INDEX IF NOT EXISTS "trusted_devices_organizationId_status_idx" ON "trusted_devices"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "organization_sessions" ("id" TEXT PRIMARY KEY, "organizationId" TEXT NOT NULL, "userId" TEXT NOT NULL, "sessionId" TEXT, "ipAddress" TEXT, "userAgent" TEXT, "riskScore" INTEGER NOT NULL DEFAULT 0, "status" TEXT NOT NULL DEFAULT 'active', "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "endedAt" TIMESTAMP(3), "metadata" JSONB);
CREATE INDEX IF NOT EXISTS "organization_sessions_organizationId_startedAt_idx" ON "organization_sessions"("organizationId", "startedAt");
CREATE INDEX IF NOT EXISTS "organization_sessions_userId_status_idx" ON "organization_sessions"("userId", "status");

CREATE TABLE IF NOT EXISTS "quota_policies" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "workspaceType" TEXT, "workspaceId" TEXT, "teamId" TEXT, "projectId" TEXT, "userId" TEXT, "resource" TEXT NOT NULL, "period" TEXT NOT NULL DEFAULT 'day', "limit" INTEGER NOT NULL DEFAULT 0, "status" TEXT NOT NULL DEFAULT 'active', "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "quota_policies_organizationId_resource_idx" ON "quota_policies"("organizationId", "resource");
CREATE INDEX IF NOT EXISTS "quota_policies_workspaceId_resource_idx" ON "quota_policies"("workspaceId", "resource");

CREATE TABLE IF NOT EXISTS "quota_usage" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "workspaceId" TEXT, "teamId" TEXT, "projectId" TEXT, "userId" TEXT, "resource" TEXT NOT NULL, "periodStart" TIMESTAMP(3) NOT NULL, "used" INTEGER NOT NULL DEFAULT 0, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE UNIQUE INDEX IF NOT EXISTS "quota_usage_scope_resource_period_key" ON "quota_usage"("organizationId", "workspaceId", "teamId", "projectId", "userId", "resource", "periodStart");
CREATE INDEX IF NOT EXISTS "quota_usage_resource_periodStart_idx" ON "quota_usage"("resource", "periodStart");

CREATE TABLE IF NOT EXISTS "risk_events" ("id" TEXT PRIMARY KEY, "organizationId" TEXT, "userId" TEXT, "eventType" TEXT NOT NULL, "severity" TEXT NOT NULL DEFAULT 'medium', "riskScore" INTEGER NOT NULL DEFAULT 0, "status" TEXT NOT NULL DEFAULT 'open', "ipAddress" TEXT, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "resolvedAt" TIMESTAMP(3));
CREATE INDEX IF NOT EXISTS "risk_events_organizationId_severity_idx" ON "risk_events"("organizationId", "severity");
CREATE INDEX IF NOT EXISTS "risk_events_userId_createdAt_idx" ON "risk_events"("userId", "createdAt");
