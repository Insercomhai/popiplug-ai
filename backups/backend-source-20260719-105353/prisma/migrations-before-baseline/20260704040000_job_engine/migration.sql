ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "priority" TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMP(3);
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "startedAt" TIMESTAMP(3);
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "attempts" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "maxRetries" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "queueName" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "provider" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "model" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "seed" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "resolution" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "aspectRatio" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "cost" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "creditsConsumed" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "idempotencyKey" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "traceId" TEXT;
ALTER TABLE "Job" ADD COLUMN IF NOT EXISTS "lockedBy" TEXT;
CREATE INDEX IF NOT EXISTS "Job_status_priority_createdAt_idx" ON "Job"("status", "priority", "createdAt");
CREATE INDEX IF NOT EXISTS "Job_userId_status_createdAt_idx" ON "Job"("userId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "Job_idempotencyKey_idx" ON "Job"("idempotencyKey");

CREATE TABLE IF NOT EXISTS "JobEvent" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "payload" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "JobEvent_jobId_createdAt_idx" ON "JobEvent"("jobId", "createdAt");
CREATE INDEX IF NOT EXISTS "JobEvent_type_createdAt_idx" ON "JobEvent"("type", "createdAt");
DO $$ BEGIN ALTER TABLE "JobEvent" ADD CONSTRAINT "JobEvent_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "JobLog" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "level" TEXT NOT NULL DEFAULT 'info',
  "message" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "JobLog_jobId_createdAt_idx" ON "JobLog"("jobId", "createdAt");
CREATE INDEX IF NOT EXISTS "JobLog_level_createdAt_idx" ON "JobLog"("level", "createdAt");
DO $$ BEGIN ALTER TABLE "JobLog" ADD CONSTRAINT "JobLog_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "JobInput" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'json',
  "data" JSONB,
  "fileUrl" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobInput_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "JobInput_jobId_createdAt_idx" ON "JobInput"("jobId", "createdAt");
DO $$ BEGIN ALTER TABLE "JobInput" ADD CONSTRAINT "JobInput_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "JobOutput" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'json',
  "data" JSONB,
  "fileUrl" TEXT,
  "mimeType" TEXT,
  "sizeBytes" INTEGER,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobOutput_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "JobOutput_jobId_createdAt_idx" ON "JobOutput"("jobId", "createdAt");
DO $$ BEGIN ALTER TABLE "JobOutput" ADD CONSTRAINT "JobOutput_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "JobFailure" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "code" TEXT,
  "message" TEXT NOT NULL,
  "stack" TEXT,
  "provider" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobFailure_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "JobFailure_jobId_createdAt_idx" ON "JobFailure"("jobId", "createdAt");
CREATE INDEX IF NOT EXISTS "JobFailure_provider_createdAt_idx" ON "JobFailure"("provider", "createdAt");
DO $$ BEGIN ALTER TABLE "JobFailure" ADD CONSTRAINT "JobFailure_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "JobRetry" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "attempt" INTEGER NOT NULL,
  "reason" TEXT,
  "scheduledAt" TIMESTAMP(3) NOT NULL,
  "startedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobRetry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "JobRetry_jobId_createdAt_idx" ON "JobRetry"("jobId", "createdAt");
CREATE INDEX IF NOT EXISTS "JobRetry_scheduledAt_idx" ON "JobRetry"("scheduledAt");
DO $$ BEGIN ALTER TABLE "JobRetry" ADD CONSTRAINT "JobRetry_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "WorkerNode" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'online',
  "concurrency" INTEGER NOT NULL DEFAULT 1,
  "activeJobs" INTEGER NOT NULL DEFAULT 0,
  "cpuUsage" INTEGER NOT NULL DEFAULT 0,
  "memoryUsage" INTEGER NOT NULL DEFAULT 0,
  "gpuUsage" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "heartbeatAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkerNode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WorkerNode_name_key" ON "WorkerNode"("name");
CREATE INDEX IF NOT EXISTS "WorkerNode_kind_status_idx" ON "WorkerNode"("kind", "status");
CREATE INDEX IF NOT EXISTS "WorkerNode_heartbeatAt_idx" ON "WorkerNode"("heartbeatAt");

CREATE TABLE IF NOT EXISTS "QueueMetric" (
  "id" TEXT NOT NULL,
  "queueName" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ok',
  "length" INTEGER NOT NULL DEFAULT 0,
  "delayed" INTEGER NOT NULL DEFAULT 0,
  "deadLetter" INTEGER NOT NULL DEFAULT 0,
  "active" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QueueMetric_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "QueueMetric_queueName_createdAt_idx" ON "QueueMetric"("queueName", "createdAt");

CREATE TABLE IF NOT EXISTS "ProviderMetric" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "category" TEXT,
  "status" TEXT NOT NULL DEFAULT 'ok',
  "latencyMs" INTEGER NOT NULL DEFAULT 0,
  "successes" INTEGER NOT NULL DEFAULT 0,
  "failures" INTEGER NOT NULL DEFAULT 0,
  "circuitOpen" BOOLEAN NOT NULL DEFAULT false,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProviderMetric_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ProviderMetric_provider_createdAt_idx" ON "ProviderMetric"("provider", "createdAt");
CREATE INDEX IF NOT EXISTS "ProviderMetric_category_createdAt_idx" ON "ProviderMetric"("category", "createdAt");
