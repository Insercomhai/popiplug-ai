CREATE TABLE "ImageGenerationOutput" (
  "id" TEXT NOT NULL,
  "generationId" TEXT NOT NULL,
  "mediaFileId" TEXT NOT NULL,
  "sourceUrl" TEXT,
  "width" INTEGER,
  "height" INTEGER,
  "mimeType" TEXT,
  "sizeBytes" INTEGER NOT NULL DEFAULT 0,
  "checksum" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ImageGenerationOutput_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImageGenerationMetadata" (
  "id" TEXT NOT NULL,
  "generationId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ImageGenerationMetadata_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImageWorkerLog" (
  "id" TEXT NOT NULL,
  "generationId" TEXT,
  "jobId" TEXT,
  "level" TEXT NOT NULL DEFAULT 'info',
  "event" TEXT NOT NULL,
  "message" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ImageWorkerLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImageProcessingFailure" (
  "id" TEXT NOT NULL,
  "generationId" TEXT,
  "jobId" TEXT,
  "code" TEXT,
  "message" TEXT NOT NULL,
  "retryable" BOOLEAN NOT NULL DEFAULT true,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ImageProcessingFailure_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ImageGenerationOutput_generationId_mediaFileId_key" ON "ImageGenerationOutput"("generationId", "mediaFileId");
CREATE INDEX "ImageGenerationOutput_generationId_sortOrder_idx" ON "ImageGenerationOutput"("generationId", "sortOrder");
CREATE INDEX "ImageGenerationOutput_mediaFileId_idx" ON "ImageGenerationOutput"("mediaFileId");
CREATE UNIQUE INDEX "ImageGenerationMetadata_generationId_key_key" ON "ImageGenerationMetadata"("generationId", "key");
CREATE INDEX "ImageGenerationMetadata_key_idx" ON "ImageGenerationMetadata"("key");
CREATE INDEX "ImageWorkerLog_generationId_createdAt_idx" ON "ImageWorkerLog"("generationId", "createdAt");
CREATE INDEX "ImageWorkerLog_jobId_createdAt_idx" ON "ImageWorkerLog"("jobId", "createdAt");
CREATE INDEX "ImageWorkerLog_event_createdAt_idx" ON "ImageWorkerLog"("event", "createdAt");
CREATE INDEX "ImageWorkerLog_level_createdAt_idx" ON "ImageWorkerLog"("level", "createdAt");
CREATE INDEX "ImageProcessingFailure_generationId_createdAt_idx" ON "ImageProcessingFailure"("generationId", "createdAt");
CREATE INDEX "ImageProcessingFailure_jobId_createdAt_idx" ON "ImageProcessingFailure"("jobId", "createdAt");
CREATE INDEX "ImageProcessingFailure_code_createdAt_idx" ON "ImageProcessingFailure"("code", "createdAt");
CREATE INDEX "ImageProcessingFailure_resolvedAt_idx" ON "ImageProcessingFailure"("resolvedAt");

ALTER TABLE "ImageGenerationOutput" ADD CONSTRAINT "ImageGenerationOutput_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "ImageGeneration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ImageGenerationOutput" ADD CONSTRAINT "ImageGenerationOutput_mediaFileId_fkey" FOREIGN KEY ("mediaFileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ImageGenerationMetadata" ADD CONSTRAINT "ImageGenerationMetadata_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "ImageGeneration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ImageWorkerLog" ADD CONSTRAINT "ImageWorkerLog_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "ImageGeneration"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ImageWorkerLog" ADD CONSTRAINT "ImageWorkerLog_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ImageProcessingFailure" ADD CONSTRAINT "ImageProcessingFailure_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "ImageGeneration"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ImageProcessingFailure" ADD CONSTRAINT "ImageProcessingFailure_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;
