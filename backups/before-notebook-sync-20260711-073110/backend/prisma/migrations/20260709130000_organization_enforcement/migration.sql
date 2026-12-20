CREATE TABLE IF NOT EXISTS "workspace_sessions" ("id" TEXT NOT NULL,"userId" TEXT NOT NULL,"workspaceType" TEXT NOT NULL,"workspaceId" TEXT NOT NULL,"organizationId" TEXT,"teamId" TEXT,"projectId" TEXT,"permissions" JSONB,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"expiresAt" TIMESTAMP(3),CONSTRAINT "workspace_sessions_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "workspace_sessions_userId_createdAt_idx" ON "workspace_sessions"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "workspace_sessions_workspaceType_workspaceId_idx" ON "workspace_sessions"("workspaceType", "workspaceId");
CREATE INDEX IF NOT EXISTS "workspace_sessions_organizationId_createdAt_idx" ON "workspace_sessions"("organizationId", "createdAt");

CREATE TABLE IF NOT EXISTS "invitation_acceptance_logs" ("id" TEXT NOT NULL,"invitationId" TEXT,"organizationId" TEXT,"teamId" TEXT,"userId" TEXT,"email" TEXT NOT NULL,"status" TEXT NOT NULL,"reason" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "invitation_acceptance_logs_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "invitation_acceptance_logs_invitationId_createdAt_idx" ON "invitation_acceptance_logs"("invitationId", "createdAt");
CREATE INDEX IF NOT EXISTS "invitation_acceptance_logs_organizationId_createdAt_idx" ON "invitation_acceptance_logs"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "invitation_acceptance_logs_email_createdAt_idx" ON "invitation_acceptance_logs"("email", "createdAt");

CREATE TABLE IF NOT EXISTS "organization_usage" ("id" TEXT NOT NULL,"organizationId" TEXT NOT NULL,"userId" TEXT,"category" TEXT NOT NULL,"quantity" INTEGER NOT NULL DEFAULT 1,"credits" INTEGER NOT NULL DEFAULT 0,"storageBytes" BIGINT NOT NULL DEFAULT 0,"jobId" TEXT,"projectId" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "organization_usage_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "organization_usage_organizationId_createdAt_idx" ON "organization_usage"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "organization_usage_category_createdAt_idx" ON "organization_usage"("category", "createdAt");

CREATE TABLE IF NOT EXISTS "team_usage" ("id" TEXT NOT NULL,"teamId" TEXT NOT NULL,"userId" TEXT,"category" TEXT NOT NULL,"quantity" INTEGER NOT NULL DEFAULT 1,"credits" INTEGER NOT NULL DEFAULT 0,"storageBytes" BIGINT NOT NULL DEFAULT 0,"jobId" TEXT,"projectId" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "team_usage_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "team_usage_teamId_createdAt_idx" ON "team_usage"("teamId", "createdAt");
CREATE INDEX IF NOT EXISTS "team_usage_category_createdAt_idx" ON "team_usage"("category", "createdAt");

CREATE TABLE IF NOT EXISTS "project_usage" ("id" TEXT NOT NULL,"projectId" TEXT NOT NULL,"userId" TEXT,"category" TEXT NOT NULL,"quantity" INTEGER NOT NULL DEFAULT 1,"credits" INTEGER NOT NULL DEFAULT 0,"storageBytes" BIGINT NOT NULL DEFAULT 0,"jobId" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "project_usage_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "project_usage_projectId_createdAt_idx" ON "project_usage"("projectId", "createdAt");
CREATE INDEX IF NOT EXISTS "project_usage_category_createdAt_idx" ON "project_usage"("category", "createdAt");

CREATE TABLE IF NOT EXISTS "organization_audit_logs" ("id" TEXT NOT NULL,"organizationId" TEXT NOT NULL,"userId" TEXT,"action" TEXT NOT NULL,"targetType" TEXT,"targetId" TEXT,"beforeValue" JSONB,"afterValue" JSONB,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "organization_audit_logs_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "organization_audit_logs_organizationId_createdAt_idx" ON "organization_audit_logs"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "organization_audit_logs_userId_createdAt_idx" ON "organization_audit_logs"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "organization_audit_logs_action_createdAt_idx" ON "organization_audit_logs"("action", "createdAt");