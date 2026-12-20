CREATE TABLE IF NOT EXISTS "workflows" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "visibility" TEXT NOT NULL DEFAULT 'private',
  "category" TEXT,
  "tags" JSONB,
  "metadata" JSONB,
  "currentVersionId" TEXT,
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflows_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflows_ownerId_slug_key" ON "workflows"("ownerId", "slug");
CREATE INDEX IF NOT EXISTS "workflows_ownerId_status_updatedAt_idx" ON "workflows"("ownerId", "status", "updatedAt");
CREATE INDEX IF NOT EXISTS "workflows_visibility_status_idx" ON "workflows"("visibility", "status");
CREATE INDEX IF NOT EXISTS "workflows_deletedAt_idx" ON "workflows"("deletedAt");
DO $$ BEGIN ALTER TABLE "workflows" ADD CONSTRAINT "workflows_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_versions" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "snapshot" JSONB NOT NULL,
  "notes" TEXT,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_versions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflow_versions_workflowId_version_key" ON "workflow_versions"("workflowId", "version");
CREATE INDEX IF NOT EXISTS "workflow_versions_workflowId_createdAt_idx" ON "workflow_versions"("workflowId", "createdAt");
DO $$ BEGIN ALTER TABLE "workflow_versions" ADD CONSTRAINT "workflow_versions_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_nodes" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "nodeKey" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "config" JSONB,
  "position" JSONB,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "disabled" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_nodes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflow_nodes_workflowId_nodeKey_key" ON "workflow_nodes"("workflowId", "nodeKey");
CREATE INDEX IF NOT EXISTS "workflow_nodes_workflowId_type_idx" ON "workflow_nodes"("workflowId", "type");
DO $$ BEGIN ALTER TABLE "workflow_nodes" ADD CONSTRAINT "workflow_nodes_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_edges" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "edgeKey" TEXT NOT NULL,
  "sourceNodeKey" TEXT NOT NULL,
  "targetNodeKey" TEXT NOT NULL,
  "sourceHandle" TEXT,
  "targetHandle" TEXT,
  "condition" JSONB,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_edges_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflow_edges_workflowId_edgeKey_key" ON "workflow_edges"("workflowId", "edgeKey");
CREATE INDEX IF NOT EXISTS "workflow_edges_workflowId_sourceNodeKey_idx" ON "workflow_edges"("workflowId", "sourceNodeKey");
CREATE INDEX IF NOT EXISTS "workflow_edges_workflowId_targetNodeKey_idx" ON "workflow_edges"("workflowId", "targetNodeKey");
DO $$ BEGIN ALTER TABLE "workflow_edges" ADD CONSTRAINT "workflow_edges_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_variables" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "label" TEXT,
  "type" TEXT NOT NULL DEFAULT 'string',
  "defaultValue" JSONB,
  "required" BOOLEAN NOT NULL DEFAULT false,
  "secret" BOOLEAN NOT NULL DEFAULT false,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_variables_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflow_variables_workflowId_key_key" ON "workflow_variables"("workflowId", "key");
CREATE INDEX IF NOT EXISTS "workflow_variables_workflowId_secret_idx" ON "workflow_variables"("workflowId", "secret");
DO $$ BEGIN ALTER TABLE "workflow_variables" ADD CONSTRAINT "workflow_variables_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_templates" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "category" TEXT,
  "tags" JSONB,
  "definition" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'published',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_templates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflow_templates_slug_key" ON "workflow_templates"("slug");
CREATE INDEX IF NOT EXISTS "workflow_templates_status_sortOrder_idx" ON "workflow_templates"("status", "sortOrder");
CREATE INDEX IF NOT EXISTS "workflow_templates_category_status_idx" ON "workflow_templates"("category", "status");

CREATE TABLE IF NOT EXISTS "workflow_runs" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "versionId" TEXT,
  "userId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'planned',
  "triggerType" TEXT NOT NULL DEFAULT 'manual',
  "input" JSONB,
  "output" JSONB,
  "error" TEXT,
  "jobId" TEXT,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_runs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "workflow_runs_workflowId_createdAt_idx" ON "workflow_runs"("workflowId", "createdAt");
CREATE INDEX IF NOT EXISTS "workflow_runs_userId_createdAt_idx" ON "workflow_runs"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "workflow_runs_status_createdAt_idx" ON "workflow_runs"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "workflow_runs_jobId_idx" ON "workflow_runs"("jobId");
DO $$ BEGIN ALTER TABLE "workflow_runs" ADD CONSTRAINT "workflow_runs_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "workflow_runs" ADD CONSTRAINT "workflow_runs_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "workflow_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "workflow_runs" ADD CONSTRAINT "workflow_runs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_logs" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT,
  "runId" TEXT,
  "level" TEXT NOT NULL DEFAULT 'info',
  "event" TEXT NOT NULL,
  "message" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "workflow_logs_workflowId_createdAt_idx" ON "workflow_logs"("workflowId", "createdAt");
CREATE INDEX IF NOT EXISTS "workflow_logs_runId_createdAt_idx" ON "workflow_logs"("runId", "createdAt");
CREATE INDEX IF NOT EXISTS "workflow_logs_event_createdAt_idx" ON "workflow_logs"("event", "createdAt");
CREATE INDEX IF NOT EXISTS "workflow_logs_level_createdAt_idx" ON "workflow_logs"("level", "createdAt");
DO $$ BEGIN ALTER TABLE "workflow_logs" ADD CONSTRAINT "workflow_logs_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "workflow_logs" ADD CONSTRAINT "workflow_logs_runId_fkey" FOREIGN KEY ("runId") REFERENCES "workflow_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_permissions" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "userId" TEXT,
  "email" TEXT,
  "role" TEXT NOT NULL DEFAULT 'viewer',
  "accessLevel" TEXT NOT NULL DEFAULT 'read',
  "createdById" TEXT,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflow_permissions_workflowId_userId_key" ON "workflow_permissions"("workflowId", "userId");
CREATE INDEX IF NOT EXISTS "workflow_permissions_workflowId_role_idx" ON "workflow_permissions"("workflowId", "role");
CREATE INDEX IF NOT EXISTS "workflow_permissions_userId_accessLevel_idx" ON "workflow_permissions"("userId", "accessLevel");
CREATE INDEX IF NOT EXISTS "workflow_permissions_email_idx" ON "workflow_permissions"("email");
DO $$ BEGIN ALTER TABLE "workflow_permissions" ADD CONSTRAINT "workflow_permissions_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "workflow_permissions" ADD CONSTRAINT "workflow_permissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
