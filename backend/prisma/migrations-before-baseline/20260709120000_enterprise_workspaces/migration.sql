ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "organizationId" TEXT;
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "teamId" TEXT;
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "visibility" TEXT NOT NULL DEFAULT 'private';
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "metadata" JSONB;
CREATE INDEX IF NOT EXISTS "Project_userId_updatedAt_idx" ON "Project"("userId", "updatedAt");
CREATE INDEX IF NOT EXISTS "Project_organizationId_updatedAt_idx" ON "Project"("organizationId", "updatedAt");
CREATE INDEX IF NOT EXISTS "Project_teamId_updatedAt_idx" ON "Project"("teamId", "updatedAt");
CREATE INDEX IF NOT EXISTS "Project_visibility_status_idx" ON "Project"("visibility", "status");

CREATE TABLE IF NOT EXISTS "organizations" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"name" TEXT NOT NULL,"slug" TEXT NOT NULL,"description" TEXT,"logoUrl" TEXT,"website" TEXT,"status" TEXT NOT NULL DEFAULT 'active',"settings" JSONB,"branding" JSONB,"storage" JSONB,"credits" INTEGER NOT NULL DEFAULT 0,"billing" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,"deletedAt" TIMESTAMP(3),CONSTRAINT "organizations_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "organizations_slug_key" ON "organizations"("slug");
CREATE INDEX IF NOT EXISTS "organizations_ownerId_status_idx" ON "organizations"("ownerId", "status");
CREATE INDEX IF NOT EXISTS "organizations_deletedAt_idx" ON "organizations"("deletedAt");

CREATE TABLE IF NOT EXISTS "organization_members" ("id" TEXT NOT NULL,"organizationId" TEXT NOT NULL,"userId" TEXT NOT NULL,"role" TEXT NOT NULL DEFAULT 'viewer',"permissions" JSONB,"status" TEXT NOT NULL DEFAULT 'active',"joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "organization_members_organizationId_userId_key" ON "organization_members"("organizationId", "userId");
CREATE INDEX IF NOT EXISTS "organization_members_userId_status_idx" ON "organization_members"("userId", "status");
CREATE INDEX IF NOT EXISTS "organization_members_organizationId_role_idx" ON "organization_members"("organizationId", "role");

CREATE TABLE IF NOT EXISTS "organization_invitations" ("id" TEXT NOT NULL,"organizationId" TEXT NOT NULL,"teamId" TEXT,"email" TEXT NOT NULL,"role" TEXT NOT NULL DEFAULT 'viewer',"tokenHash" TEXT NOT NULL,"status" TEXT NOT NULL DEFAULT 'pending',"invitedById" TEXT,"expiresAt" TIMESTAMP(3) NOT NULL,"acceptedAt" TIMESTAMP(3),"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "organization_invitations_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "organization_invitations_tokenHash_key" ON "organization_invitations"("tokenHash");
CREATE INDEX IF NOT EXISTS "organization_invitations_organizationId_status_idx" ON "organization_invitations"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "organization_invitations_email_status_idx" ON "organization_invitations"("email", "status");
CREATE INDEX IF NOT EXISTS "organization_invitations_expiresAt_idx" ON "organization_invitations"("expiresAt");

CREATE TABLE IF NOT EXISTS "organization_api_keys" ("id" TEXT NOT NULL,"organizationId" TEXT NOT NULL,"createdById" TEXT NOT NULL,"name" TEXT NOT NULL,"keyHash" TEXT NOT NULL,"prefix" TEXT NOT NULL,"maskedKey" TEXT NOT NULL,"permissions" JSONB NOT NULL,"status" TEXT NOT NULL DEFAULT 'active',"expiresAt" TIMESTAMP(3),"lastUsedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "organization_api_keys_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "organization_api_keys_keyHash_key" ON "organization_api_keys"("keyHash");
CREATE INDEX IF NOT EXISTS "organization_api_keys_organizationId_status_idx" ON "organization_api_keys"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "organization_api_keys_createdById_idx" ON "organization_api_keys"("createdById");

CREATE TABLE IF NOT EXISTS "teams" ("id" TEXT NOT NULL,"organizationId" TEXT NOT NULL,"parentId" TEXT,"name" TEXT NOT NULL,"slug" TEXT NOT NULL,"type" TEXT NOT NULL DEFAULT 'team',"description" TEXT,"settings" JSONB,"metadata" JSONB,"createdById" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,"deletedAt" TIMESTAMP(3),CONSTRAINT "teams_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "teams_organizationId_slug_key" ON "teams"("organizationId", "slug");
CREATE INDEX IF NOT EXISTS "teams_organizationId_type_idx" ON "teams"("organizationId", "type");
CREATE INDEX IF NOT EXISTS "teams_deletedAt_idx" ON "teams"("deletedAt");

CREATE TABLE IF NOT EXISTS "team_members" ("id" TEXT NOT NULL,"teamId" TEXT NOT NULL,"userId" TEXT NOT NULL,"role" TEXT NOT NULL DEFAULT 'viewer',"status" TEXT NOT NULL DEFAULT 'active',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "team_members_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "team_members_teamId_userId_key" ON "team_members"("teamId", "userId");
CREATE INDEX IF NOT EXISTS "team_members_userId_status_idx" ON "team_members"("userId", "status");
CREATE INDEX IF NOT EXISTS "team_members_teamId_role_idx" ON "team_members"("teamId", "role");

CREATE TABLE IF NOT EXISTS "project_members" ("id" TEXT NOT NULL,"projectId" TEXT NOT NULL,"userId" TEXT NOT NULL,"role" TEXT NOT NULL DEFAULT 'viewer',"status" TEXT NOT NULL DEFAULT 'active',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "project_members_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "project_members_projectId_userId_key" ON "project_members"("projectId", "userId");
CREATE INDEX IF NOT EXISTS "project_members_userId_status_idx" ON "project_members"("userId", "status");
CREATE INDEX IF NOT EXISTS "project_members_projectId_role_idx" ON "project_members"("projectId", "role");

CREATE TABLE IF NOT EXISTS "project_permissions" ("id" TEXT NOT NULL,"projectId" TEXT NOT NULL,"targetType" TEXT NOT NULL,"targetId" TEXT,"permissions" JSONB NOT NULL,"createdById" TEXT,"expiresAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "project_permissions_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "project_permissions_projectId_targetType_idx" ON "project_permissions"("projectId", "targetType");
CREATE INDEX IF NOT EXISTS "project_permissions_targetId_idx" ON "project_permissions"("targetId");

CREATE TABLE IF NOT EXISTS "workspace_activity" ("id" TEXT NOT NULL,"organizationId" TEXT,"teamId" TEXT,"projectId" TEXT,"userId" TEXT,"action" TEXT NOT NULL,"targetType" TEXT,"targetId" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "workspace_activity_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "workspace_activity_organizationId_createdAt_idx" ON "workspace_activity"("organizationId", "createdAt");
CREATE INDEX IF NOT EXISTS "workspace_activity_teamId_createdAt_idx" ON "workspace_activity"("teamId", "createdAt");
CREATE INDEX IF NOT EXISTS "workspace_activity_projectId_createdAt_idx" ON "workspace_activity"("projectId", "createdAt");
CREATE INDEX IF NOT EXISTS "workspace_activity_userId_createdAt_idx" ON "workspace_activity"("userId", "createdAt");