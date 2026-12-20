CREATE TABLE IF NOT EXISTS "creator_profiles" ("id" TEXT NOT NULL,"userId" TEXT NOT NULL,"displayName" TEXT NOT NULL DEFAULT 'Creator',"bio" TEXT,"avatarUrl" TEXT,"website" TEXT,"status" TEXT NOT NULL DEFAULT 'active',"preferences" JSONB,"stats" JSONB,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "creator_profiles_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "creator_profiles_userId_key" ON "creator_profiles"("userId");
CREATE INDEX IF NOT EXISTS "creator_profiles_createdAt_idx" ON "creator_profiles"("createdAt");
DO $$ BEGIN ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "prompt_templates" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"collectionId" TEXT,"title" TEXT NOT NULL,"content" TEXT NOT NULL,"negativePrompt" TEXT,"category" TEXT NOT NULL DEFAULT 'general',"modality" TEXT NOT NULL DEFAULT 'image',"variables" JSONB,"tags" JSONB,"status" TEXT NOT NULL DEFAULT 'draft',"visibility" TEXT NOT NULL DEFAULT 'private',"favorite" BOOLEAN NOT NULL DEFAULT false,"version" INTEGER NOT NULL DEFAULT 1,"parentId" TEXT,"metadata" JSONB,"deletedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "prompt_templates_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "prompt_templates_ownerId_updatedAt_idx" ON "prompt_templates"("ownerId", "updatedAt");
CREATE INDEX IF NOT EXISTS "prompt_templates_ownerId_category_idx" ON "prompt_templates"("ownerId", "category");
CREATE INDEX IF NOT EXISTS "prompt_templates_ownerId_modality_idx" ON "prompt_templates"("ownerId", "modality");
CREATE INDEX IF NOT EXISTS "prompt_templates_visibility_status_idx" ON "prompt_templates"("visibility", "status");

CREATE TABLE IF NOT EXISTS "prompt_collections" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"title" TEXT NOT NULL,"description" TEXT,"visibility" TEXT NOT NULL DEFAULT 'private',"tags" JSONB,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "prompt_collections_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "prompt_collections_ownerId_updatedAt_idx" ON "prompt_collections"("ownerId", "updatedAt");
CREATE INDEX IF NOT EXISTS "prompt_collections_visibility_idx" ON "prompt_collections"("visibility");

CREATE TABLE IF NOT EXISTS "prompt_history" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"promptId" TEXT,"action" TEXT NOT NULL DEFAULT 'created',"content" TEXT NOT NULL,"negativePrompt" TEXT,"category" TEXT,"modality" TEXT,"variables" JSONB,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "prompt_history_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "prompt_history_ownerId_createdAt_idx" ON "prompt_history"("ownerId", "createdAt");
CREATE INDEX IF NOT EXISTS "prompt_history_promptId_createdAt_idx" ON "prompt_history"("promptId", "createdAt");

CREATE TABLE IF NOT EXISTS "style_categories" ("id" TEXT NOT NULL,"slug" TEXT NOT NULL,"title" TEXT NOT NULL,"description" TEXT,"sortOrder" INTEGER NOT NULL DEFAULT 0,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "style_categories_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "style_categories_slug_key" ON "style_categories"("slug");
CREATE INDEX IF NOT EXISTS "style_categories_sortOrder_idx" ON "style_categories"("sortOrder");

CREATE TABLE IF NOT EXISTS "style_presets" ("id" TEXT NOT NULL,"ownerId" TEXT,"categoryId" TEXT,"title" TEXT NOT NULL,"description" TEXT,"type" TEXT NOT NULL DEFAULT 'custom',"prompt" TEXT,"settings" JSONB,"tags" JSONB,"visibility" TEXT NOT NULL DEFAULT 'private',"favorite" BOOLEAN NOT NULL DEFAULT false,"deletedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "style_presets_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "style_presets_ownerId_updatedAt_idx" ON "style_presets"("ownerId", "updatedAt");
CREATE INDEX IF NOT EXISTS "style_presets_type_visibility_idx" ON "style_presets"("type", "visibility");
CREATE INDEX IF NOT EXISTS "style_presets_categoryId_idx" ON "style_presets"("categoryId");

CREATE TABLE IF NOT EXISTS "creator_folders" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"parentId" TEXT,"name" TEXT NOT NULL,"visibility" TEXT NOT NULL DEFAULT 'private',"permissions" JSONB,"metadata" JSONB,"deletedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "creator_folders_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "creator_folders_ownerId_parentId_idx" ON "creator_folders"("ownerId", "parentId");
CREATE INDEX IF NOT EXISTS "creator_folders_visibility_idx" ON "creator_folders"("visibility");

CREATE TABLE IF NOT EXISTS "creator_assets" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"folderId" TEXT,"mediaFileId" TEXT,"workflowId" TEXT,"promptId" TEXT,"templateId" TEXT,"modelId" TEXT,"type" TEXT NOT NULL,"title" TEXT NOT NULL,"description" TEXT,"status" TEXT NOT NULL DEFAULT 'active',"visibility" TEXT NOT NULL DEFAULT 'private',"tags" JSONB,"metadata" JSONB,"version" INTEGER NOT NULL DEFAULT 1,"deletedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "creator_assets_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "creator_assets_ownerId_type_updatedAt_idx" ON "creator_assets"("ownerId", "type", "updatedAt");
CREATE INDEX IF NOT EXISTS "creator_assets_folderId_idx" ON "creator_assets"("folderId");
CREATE INDEX IF NOT EXISTS "creator_assets_visibility_status_idx" ON "creator_assets"("visibility", "status");
CREATE INDEX IF NOT EXISTS "creator_assets_mediaFileId_idx" ON "creator_assets"("mediaFileId");

CREATE TABLE IF NOT EXISTS "creator_favorites" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"targetType" TEXT NOT NULL,"targetId" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "creator_favorites_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "creator_favorites_ownerId_targetType_targetId_key" ON "creator_favorites"("ownerId", "targetType", "targetId");
CREATE INDEX IF NOT EXISTS "creator_favorites_ownerId_createdAt_idx" ON "creator_favorites"("ownerId", "createdAt");

CREATE TABLE IF NOT EXISTS "assistant_sessions" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"title" TEXT NOT NULL DEFAULT 'Creator Copilot',"status" TEXT NOT NULL DEFAULT 'active',"context" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "assistant_sessions_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "assistant_sessions_ownerId_updatedAt_idx" ON "assistant_sessions"("ownerId", "updatedAt");
CREATE INDEX IF NOT EXISTS "assistant_sessions_status_idx" ON "assistant_sessions"("status");

CREATE TABLE IF NOT EXISTS "assistant_messages" ("id" TEXT NOT NULL,"sessionId" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"role" TEXT NOT NULL,"content" TEXT NOT NULL,"intent" TEXT,"actions" JSONB,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "assistant_messages_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "assistant_messages_sessionId_createdAt_idx" ON "assistant_messages"("sessionId", "createdAt");
CREATE INDEX IF NOT EXISTS "assistant_messages_ownerId_createdAt_idx" ON "assistant_messages"("ownerId", "createdAt");