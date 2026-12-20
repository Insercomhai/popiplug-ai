CREATE TABLE IF NOT EXISTS "workflow_triggers" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active',
  "name" TEXT,
  "config" JSONB,
  "createdById" TEXT,
  "lastRunAt" TIMESTAMP(3),
  "nextRunAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_triggers_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "workflow_triggers_workflowId_type_status_idx" ON "workflow_triggers"("workflowId", "type", "status");
CREATE INDEX IF NOT EXISTS "workflow_triggers_status_nextRunAt_idx" ON "workflow_triggers"("status", "nextRunAt");
DO $$ BEGIN ALTER TABLE "workflow_triggers" ADD CONSTRAINT "workflow_triggers_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_run_outputs" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "runId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'json',
  "value" JSONB,
  "mediaFileId" TEXT,
  "preview" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_run_outputs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "workflow_run_outputs_workflowId_createdAt_idx" ON "workflow_run_outputs"("workflowId", "createdAt");
CREATE INDEX IF NOT EXISTS "workflow_run_outputs_runId_key_idx" ON "workflow_run_outputs"("runId", "key");
CREATE INDEX IF NOT EXISTS "workflow_run_outputs_mediaFileId_idx" ON "workflow_run_outputs"("mediaFileId");
DO $$ BEGIN ALTER TABLE "workflow_run_outputs" ADD CONSTRAINT "workflow_run_outputs_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "workflow_run_outputs" ADD CONSTRAINT "workflow_run_outputs_runId_fkey" FOREIGN KEY ("runId") REFERENCES "workflow_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_node_outputs" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "runId" TEXT NOT NULL,
  "nodeKey" TEXT NOT NULL,
  "nodeType" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'completed',
  "durationMs" INTEGER NOT NULL DEFAULT 0,
  "output" JSONB,
  "preview" JSONB,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_node_outputs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "workflow_node_outputs_workflowId_nodeKey_idx" ON "workflow_node_outputs"("workflowId", "nodeKey");
CREATE INDEX IF NOT EXISTS "workflow_node_outputs_runId_nodeKey_idx" ON "workflow_node_outputs"("runId", "nodeKey");
CREATE INDEX IF NOT EXISTS "workflow_node_outputs_status_createdAt_idx" ON "workflow_node_outputs"("status", "createdAt");
DO $$ BEGIN ALTER TABLE "workflow_node_outputs" ADD CONSTRAINT "workflow_node_outputs_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "workflow_node_outputs" ADD CONSTRAINT "workflow_node_outputs_runId_fkey" FOREIGN KEY ("runId") REFERENCES "workflow_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_schedules" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "triggerId" TEXT,
  "cron" TEXT,
  "intervalSeconds" INTEGER,
  "timezone" TEXT NOT NULL DEFAULT 'UTC',
  "status" TEXT NOT NULL DEFAULT 'active',
  "nextRunAt" TIMESTAMP(3),
  "lastRunAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_schedules_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "workflow_schedules_workflowId_status_idx" ON "workflow_schedules"("workflowId", "status");
CREATE INDEX IF NOT EXISTS "workflow_schedules_status_nextRunAt_idx" ON "workflow_schedules"("status", "nextRunAt");
DO $$ BEGIN ALTER TABLE "workflow_schedules" ADD CONSTRAINT "workflow_schedules_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "workflow_webhook_triggers" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "triggerId" TEXT NOT NULL,
  "secretHash" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "lastInvokedAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workflow_webhook_triggers_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workflow_webhook_triggers_triggerId_key" ON "workflow_webhook_triggers"("triggerId");
CREATE INDEX IF NOT EXISTS "workflow_webhook_triggers_workflowId_status_idx" ON "workflow_webhook_triggers"("workflowId", "status");
CREATE INDEX IF NOT EXISTS "workflow_webhook_triggers_status_createdAt_idx" ON "workflow_webhook_triggers"("status", "createdAt");
DO $$ BEGIN ALTER TABLE "workflow_webhook_triggers" ADD CONSTRAINT "workflow_webhook_triggers_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
