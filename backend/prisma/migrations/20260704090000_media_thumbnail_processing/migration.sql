CREATE TABLE "MediaTransform" (
  "id" TEXT NOT NULL,
  "fileId" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'completed',
  "sourceKey" TEXT,
  "storageKey" TEXT,
  "url" TEXT,
  "mimeType" TEXT,
  "width" INTEGER,
  "height" INTEGER,
  "sizeBytes" INTEGER NOT NULL DEFAULT 0,
  "parameters" JSONB,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "MediaTransform_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MediaProcessingJob" (
  "id" TEXT NOT NULL,
  "fileId" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'full',
  "status" TEXT NOT NULL DEFAULT 'queued',
  "priority" TEXT NOT NULL DEFAULT 'normal',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxRetries" INTEGER NOT NULL DEFAULT 3,
  "error" TEXT,
  "input" JSONB,
  "result" JSONB,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaProcessingJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MediaProcessingLog" (
  "id" TEXT NOT NULL,
  "fileId" TEXT,
  "jobId" TEXT,
  "level" TEXT NOT NULL DEFAULT 'info',
  "event" TEXT NOT NULL,
  "message" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MediaProcessingLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MediaMetadata" (
  "id" TEXT NOT NULL,
  "fileId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaMetadata_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MediaProcessingFailure" (
  "id" TEXT NOT NULL,
  "fileId" TEXT,
  "jobId" TEXT,
  "code" TEXT,
  "message" TEXT NOT NULL,
  "retryable" BOOLEAN NOT NULL DEFAULT true,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MediaProcessingFailure_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MediaTransform_fileId_type_idx" ON "MediaTransform"("fileId", "type");
CREATE INDEX "MediaTransform_ownerId_createdAt_idx" ON "MediaTransform"("ownerId", "createdAt");
CREATE INDEX "MediaTransform_status_createdAt_idx" ON "MediaTransform"("status", "createdAt");
CREATE INDEX "MediaProcessingJob_fileId_status_idx" ON "MediaProcessingJob"("fileId", "status");
CREATE INDEX "MediaProcessingJob_ownerId_createdAt_idx" ON "MediaProcessingJob"("ownerId", "createdAt");
CREATE INDEX "MediaProcessingJob_status_priority_createdAt_idx" ON "MediaProcessingJob"("status", "priority", "createdAt");
CREATE INDEX "MediaProcessingLog_fileId_createdAt_idx" ON "MediaProcessingLog"("fileId", "createdAt");
CREATE INDEX "MediaProcessingLog_jobId_createdAt_idx" ON "MediaProcessingLog"("jobId", "createdAt");
CREATE INDEX "MediaProcessingLog_event_createdAt_idx" ON "MediaProcessingLog"("event", "createdAt");
CREATE INDEX "MediaProcessingLog_level_createdAt_idx" ON "MediaProcessingLog"("level", "createdAt");
CREATE UNIQUE INDEX "MediaMetadata_fileId_key_key" ON "MediaMetadata"("fileId", "key");
CREATE INDEX "MediaMetadata_key_idx" ON "MediaMetadata"("key");
CREATE INDEX "MediaProcessingFailure_fileId_createdAt_idx" ON "MediaProcessingFailure"("fileId", "createdAt");
CREATE INDEX "MediaProcessingFailure_jobId_createdAt_idx" ON "MediaProcessingFailure"("jobId", "createdAt");
CREATE INDEX "MediaProcessingFailure_resolvedAt_createdAt_idx" ON "MediaProcessingFailure"("resolvedAt", "createdAt");

ALTER TABLE "MediaTransform" ADD CONSTRAINT "MediaTransform_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MediaProcessingJob" ADD CONSTRAINT "MediaProcessingJob_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MediaProcessingLog" ADD CONSTRAINT "MediaProcessingLog_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MediaMetadata" ADD CONSTRAINT "MediaMetadata_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MediaProcessingFailure" ADD CONSTRAINT "MediaProcessingFailure_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;