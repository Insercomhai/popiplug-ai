CREATE TABLE "ImageGeneration" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "jobId" TEXT,
  "mediaFileId" TEXT,
  "operation" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'queued',
  "prompt" TEXT NOT NULL,
  "negativePrompt" TEXT,
  "model" TEXT,
  "provider" TEXT,
  "seed" TEXT,
  "width" INTEGER,
  "height" INTEGER,
  "aspectRatio" TEXT,
  "style" TEXT,
  "batchSize" INTEGER NOT NULL DEFAULT 1,
  "executionTimeMs" INTEGER,
  "creditsUsed" INTEGER NOT NULL DEFAULT 0,
  "generatedImages" JSONB,
  "metadata" JSONB,
  "publishedCommunityAt" TIMESTAMP(3),
  "publishedMarketplaceAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ImageGeneration_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ImageGeneration_jobId_key" ON "ImageGeneration"("jobId");
CREATE INDEX "ImageGeneration_userId_createdAt_idx" ON "ImageGeneration"("userId", "createdAt");
CREATE INDEX "ImageGeneration_status_createdAt_idx" ON "ImageGeneration"("status", "createdAt");
CREATE INDEX "ImageGeneration_operation_createdAt_idx" ON "ImageGeneration"("operation", "createdAt");
CREATE INDEX "ImageGeneration_model_createdAt_idx" ON "ImageGeneration"("model", "createdAt");
CREATE INDEX "ImageGeneration_style_createdAt_idx" ON "ImageGeneration"("style", "createdAt");

ALTER TABLE "ImageGeneration" ADD CONSTRAINT "ImageGeneration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ImageGeneration" ADD CONSTRAINT "ImageGeneration_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ImageGeneration" ADD CONSTRAINT "ImageGeneration_mediaFileId_fkey" FOREIGN KEY ("mediaFileId") REFERENCES "MediaFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
