CREATE TABLE "AiProvider" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "homepageUrl" TEXT,
  "documentationUrl" TEXT,
  "logoUrl" TEXT,
  "authType" TEXT,
  "config" JSONB,
  "supportedCategories" JSONB,
  "tags" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiProvider_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModelCategory" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "icon" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModelCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AiModel" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "providerId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "creditsCost" INTEGER NOT NULL DEFAULT 0,
  "tags" JSONB,
  "languages" JSONB,
  "maxResolution" TEXT,
  "maxDuration" INTEGER,
  "contextWindow" INTEGER,
  "documentationUrl" TEXT,
  "homepageUrl" TEXT,
  "thumbnailUrl" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiModel_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModelVersion" (
  "id" TEXT NOT NULL,
  "modelId" TEXT NOT NULL,
  "version" TEXT NOT NULL,
  "providerVersion" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "releaseNotes" TEXT,
  "changelogUrl" TEXT,
  "metadata" JSONB,
  "releasedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModelVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModelParameter" (
  "id" TEXT NOT NULL,
  "modelId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "label" TEXT,
  "type" TEXT NOT NULL,
  "required" BOOLEAN NOT NULL DEFAULT false,
  "defaultValue" JSONB,
  "minValue" DOUBLE PRECISION,
  "maxValue" DOUBLE PRECISION,
  "options" JSONB,
  "description" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModelParameter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModelPricing" (
  "id" TEXT NOT NULL,
  "modelId" TEXT NOT NULL,
  "unit" TEXT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "amountCents" INTEGER NOT NULL DEFAULT 0,
  "creditsCost" INTEGER NOT NULL DEFAULT 0,
  "billingMode" TEXT NOT NULL DEFAULT 'per_request',
  "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "effectiveTo" TIMESTAMP(3),
  "active" BOOLEAN NOT NULL DEFAULT true,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModelPricing_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModelCapability" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModelCapability_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModelCapabilityMap" (
  "id" TEXT NOT NULL,
  "modelId" TEXT NOT NULL,
  "capabilityId" TEXT NOT NULL,
  "config" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModelCapabilityMap_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModelStatus" (
  "id" TEXT NOT NULL,
  "modelId" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "reason" TEXT,
  "changedBy" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModelStatus_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProviderHealth" (
  "id" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'unknown',
  "latencyMs" INTEGER,
  "uptimePct" DOUBLE PRECISION,
  "errorRate" DOUBLE PRECISION,
  "message" TEXT,
  "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProviderHealth_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AiProvider_code_key" ON "AiProvider"("code");
CREATE INDEX "AiProvider_status_idx" ON "AiProvider"("status");
CREATE UNIQUE INDEX "ModelCategory_slug_key" ON "ModelCategory"("slug");
CREATE INDEX "ModelCategory_active_sortOrder_idx" ON "ModelCategory"("active", "sortOrder");
CREATE UNIQUE INDEX "AiModel_slug_key" ON "AiModel"("slug");
CREATE INDEX "AiModel_providerId_status_idx" ON "AiModel"("providerId", "status");
CREATE INDEX "AiModel_categoryId_status_idx" ON "AiModel"("categoryId", "status");
CREATE INDEX "AiModel_status_createdAt_idx" ON "AiModel"("status", "createdAt");
CREATE UNIQUE INDEX "ModelVersion_modelId_version_key" ON "ModelVersion"("modelId", "version");
CREATE INDEX "ModelVersion_status_idx" ON "ModelVersion"("status");
CREATE UNIQUE INDEX "ModelParameter_modelId_name_key" ON "ModelParameter"("modelId", "name");
CREATE INDEX "ModelParameter_modelId_sortOrder_idx" ON "ModelParameter"("modelId", "sortOrder");
CREATE INDEX "ModelPricing_modelId_active_idx" ON "ModelPricing"("modelId", "active");
CREATE INDEX "ModelPricing_unit_active_idx" ON "ModelPricing"("unit", "active");
CREATE UNIQUE INDEX "ModelCapability_slug_key" ON "ModelCapability"("slug");
CREATE UNIQUE INDEX "ModelCapabilityMap_modelId_capabilityId_key" ON "ModelCapabilityMap"("modelId", "capabilityId");
CREATE INDEX "ModelCapabilityMap_capabilityId_idx" ON "ModelCapabilityMap"("capabilityId");
CREATE INDEX "ModelStatus_modelId_createdAt_idx" ON "ModelStatus"("modelId", "createdAt");
CREATE INDEX "ModelStatus_status_createdAt_idx" ON "ModelStatus"("status", "createdAt");
CREATE INDEX "ProviderHealth_providerId_checkedAt_idx" ON "ProviderHealth"("providerId", "checkedAt");
CREATE INDEX "ProviderHealth_status_checkedAt_idx" ON "ProviderHealth"("status", "checkedAt");

ALTER TABLE "AiModel" ADD CONSTRAINT "AiModel_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "AiProvider"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AiModel" ADD CONSTRAINT "AiModel_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ModelCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ModelVersion" ADD CONSTRAINT "ModelVersion_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "AiModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ModelParameter" ADD CONSTRAINT "ModelParameter_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "AiModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ModelPricing" ADD CONSTRAINT "ModelPricing_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "AiModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ModelCapabilityMap" ADD CONSTRAINT "ModelCapabilityMap_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "AiModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ModelCapabilityMap" ADD CONSTRAINT "ModelCapabilityMap_capabilityId_fkey" FOREIGN KEY ("capabilityId") REFERENCES "ModelCapability"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ModelStatus" ADD CONSTRAINT "ModelStatus_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "AiModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProviderHealth" ADD CONSTRAINT "ProviderHealth_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "AiProvider"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "AiProvider" ("id", "code", "name", "status", "supportedCategories", "tags") VALUES
('provider_openai', 'openai', 'OpenAI', 'active', '["text","image","audio","agent"]', '["api","hosted"]'),
('provider_google_ai', 'google-ai', 'Google AI', 'active', '["text","image","video"]', '["api","hosted"]'),
('provider_anthropic', 'anthropic', 'Anthropic', 'active', '["text","agent"]', '["api","hosted"]'),
('provider_stability_ai', 'stability-ai', 'Stability AI', 'active', '["image","video"]', '["api","hosted"]'),
('provider_flux', 'flux', 'FLUX', 'active', '["image"]', '["image","hosted"]'),
('provider_runway', 'runway', 'Runway', 'active', '["video","image"]', '["video","hosted"]'),
('provider_kling', 'kling', 'Kling', 'active', '["video"]', '["video","hosted"]'),
('provider_veo', 'veo', 'Veo', 'active', '["video"]', '["video","hosted"]'),
('provider_pixverse', 'pixverse', 'PixVerse', 'active', '["video"]', '["video","hosted"]'),
('provider_pika', 'pika', 'Pika', 'active', '["video"]', '["video","hosted"]'),
('provider_luma', 'luma', 'Luma', 'active', '["video","image"]', '["video","hosted"]'),
('provider_replicate', 'replicate', 'Replicate', 'active', '["text","image","video","audio"]', '["aggregator","hosted"]'),
('provider_together_ai', 'together-ai', 'Together AI', 'active', '["text","image"]', '["api","hosted"]'),
('provider_fireworks_ai', 'fireworks-ai', 'Fireworks AI', 'active', '["text","image"]', '["api","hosted"]'),
('provider_deepinfra', 'deepinfra', 'DeepInfra', 'active', '["text","image"]', '["api","hosted"]'),
('provider_fal_ai', 'fal-ai', 'Fal AI', 'active', '["image","video","audio"]', '["api","hosted"]'),
('provider_comfyui', 'comfyui', 'ComfyUI', 'active', '["image","video"]', '["self-hosted","workflow"]'),
('provider_automatic1111', 'automatic1111', 'Automatic1111', 'active', '["image"]', '["self-hosted","stable-diffusion"]'),
('provider_local_gpu', 'local-gpu', 'Local GPU', 'active', '["text","image","video","audio"]', '["self-hosted","gpu"]');

INSERT INTO "ModelCategory" ("id", "slug", "name", "description", "sortOrder") VALUES
('category_text', 'text', 'Text', 'Language, chat, completion and reasoning models.', 10),
('category_image', 'image', 'Image', 'Text-to-image, image editing, inpainting and upscaling models.', 20),
('category_video', 'video', 'Video', 'Text-to-video, image-to-video, video editing and extension models.', 30),
('category_audio', 'audio', 'Audio', 'Speech, voice, sound effect and music generation models.', 40),
('category_avatar', 'avatar', 'Avatar', 'Talking avatar, digital human and lip-sync models.', 50),
('category_agent', 'agent', 'Agent', 'Tool-using, automation and workflow models.', 60),
('category_local', 'local', 'Local GPU', 'Self-hosted GPU, ComfyUI and Automatic1111 runtimes.', 70);

INSERT INTO "ModelCapability" ("id", "slug", "name", "description") VALUES
('cap_text_generation', 'text-generation', 'Text generation', 'Generate or transform text.'),
('cap_reasoning', 'reasoning', 'Reasoning', 'Complex reasoning and planning.'),
('cap_tool_use', 'tool-use', 'Tool use', 'Call tools or structured functions.'),
('cap_text_to_image', 'text-to-image', 'Text to image', 'Generate images from text prompts.'),
('cap_image_to_image', 'image-to-image', 'Image to image', 'Edit or transform source images.'),
('cap_upscale', 'upscale', 'Upscale', 'Increase image or video resolution.'),
('cap_text_to_video', 'text-to-video', 'Text to video', 'Generate video from text prompts.'),
('cap_image_to_video', 'image-to-video', 'Image to video', 'Animate source images into video.'),
('cap_video_extend', 'video-extend', 'Video extend', 'Extend existing videos.'),
('cap_speech', 'speech', 'Speech', 'Speech synthesis or speech understanding.'),
('cap_music', 'music', 'Music', 'Music and sound generation.'),
('cap_avatar', 'talking-avatar', 'Talking avatar', 'Avatar and lip-sync generation.');
