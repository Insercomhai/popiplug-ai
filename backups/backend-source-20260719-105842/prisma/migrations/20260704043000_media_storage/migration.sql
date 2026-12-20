CREATE TABLE IF NOT EXISTS "StorageProvider" ("id" TEXT NOT NULL,"code" TEXT NOT NULL,"name" TEXT NOT NULL,"type" TEXT NOT NULL,"status" TEXT NOT NULL DEFAULT 'active',"config" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "StorageProvider_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "StorageProvider_code_key" ON "StorageProvider"("code");

CREATE TABLE IF NOT EXISTS "MediaFolder" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"parentId" TEXT,"name" TEXT NOT NULL,"visibility" TEXT NOT NULL DEFAULT 'private',"metadata" JSONB,"deletedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "MediaFolder_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "MediaFolder_ownerId_deletedAt_idx" ON "MediaFolder"("ownerId","deletedAt");
CREATE INDEX IF NOT EXISTS "MediaFolder_parentId_idx" ON "MediaFolder"("parentId");
DO $$ BEGIN ALTER TABLE "MediaFolder" ADD CONSTRAINT "MediaFolder_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MediaFile" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"folderId" TEXT,"providerId" TEXT,"originalName" TEXT NOT NULL,"fileName" TEXT NOT NULL,"storageKey" TEXT NOT NULL,"url" TEXT,"mimeType" TEXT NOT NULL,"extension" TEXT NOT NULL,"sizeBytes" INTEGER NOT NULL,"checksum" TEXT,"kind" TEXT NOT NULL DEFAULT 'upload',"visibility" TEXT NOT NULL DEFAULT 'private',"status" TEXT NOT NULL DEFAULT 'active',"favorite" BOOLEAN NOT NULL DEFAULT false,"width" INTEGER,"height" INTEGER,"durationSec" INTEGER,"metadata" JSONB,"deletedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "MediaFile_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "MediaFile_storageKey_key" ON "MediaFile"("storageKey");
CREATE INDEX IF NOT EXISTS "MediaFile_ownerId_visibility_deletedAt_idx" ON "MediaFile"("ownerId","visibility","deletedAt");
CREATE INDEX IF NOT EXISTS "MediaFile_mimeType_createdAt_idx" ON "MediaFile"("mimeType","createdAt");
CREATE INDEX IF NOT EXISTS "MediaFile_kind_createdAt_idx" ON "MediaFile"("kind","createdAt");
CREATE INDEX IF NOT EXISTS "MediaFile_checksum_idx" ON "MediaFile"("checksum");
DO $$ BEGIN ALTER TABLE "MediaFile" ADD CONSTRAINT "MediaFile_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "MediaFile" ADD CONSTRAINT "MediaFile_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "MediaFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "MediaFile" ADD CONSTRAINT "MediaFile_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "StorageProvider"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MediaTag" ("id" TEXT NOT NULL,"name" TEXT NOT NULL,"slug" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "MediaTag_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "MediaTag_name_key" ON "MediaTag"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "MediaTag_slug_key" ON "MediaTag"("slug");

CREATE TABLE IF NOT EXISTS "MediaFileTag" ("id" TEXT NOT NULL,"fileId" TEXT NOT NULL,"tagId" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "MediaFileTag_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "MediaFileTag_fileId_tagId_key" ON "MediaFileTag"("fileId","tagId");
CREATE INDEX IF NOT EXISTS "MediaFileTag_tagId_idx" ON "MediaFileTag"("tagId");
DO $$ BEGIN ALTER TABLE "MediaFileTag" ADD CONSTRAINT "MediaFileTag_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "MediaFileTag" ADD CONSTRAINT "MediaFileTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "MediaTag"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MediaUsage" ("id" TEXT NOT NULL,"fileId" TEXT NOT NULL,"ownerId" TEXT,"usageType" TEXT NOT NULL,"targetType" TEXT,"targetId" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "MediaUsage_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "MediaUsage_fileId_createdAt_idx" ON "MediaUsage"("fileId","createdAt");
CREATE INDEX IF NOT EXISTS "MediaUsage_targetType_targetId_idx" ON "MediaUsage"("targetType","targetId");
DO $$ BEGIN ALTER TABLE "MediaUsage" ADD CONSTRAINT "MediaUsage_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MediaVersion" ("id" TEXT NOT NULL,"fileId" TEXT NOT NULL,"version" INTEGER NOT NULL DEFAULT 1,"storageKey" TEXT NOT NULL,"sizeBytes" INTEGER NOT NULL,"checksum" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "MediaVersion_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "MediaVersion_fileId_version_key" ON "MediaVersion"("fileId","version");
DO $$ BEGIN ALTER TABLE "MediaVersion" ADD CONSTRAINT "MediaVersion_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MediaThumbnail" ("id" TEXT NOT NULL,"fileId" TEXT NOT NULL,"kind" TEXT NOT NULL DEFAULT 'preview',"storageKey" TEXT NOT NULL,"url" TEXT,"width" INTEGER,"height" INTEGER,"status" TEXT NOT NULL DEFAULT 'ready',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "MediaThumbnail_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "MediaThumbnail_fileId_kind_idx" ON "MediaThumbnail"("fileId","kind");
DO $$ BEGIN ALTER TABLE "MediaThumbnail" ADD CONSTRAINT "MediaThumbnail_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MediaAccessLog" ("id" TEXT NOT NULL,"fileId" TEXT,"userId" TEXT,"action" TEXT NOT NULL,"ipHash" TEXT,"userAgent" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "MediaAccessLog_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "MediaAccessLog_fileId_createdAt_idx" ON "MediaAccessLog"("fileId","createdAt");
CREATE INDEX IF NOT EXISTS "MediaAccessLog_userId_createdAt_idx" ON "MediaAccessLog"("userId","createdAt");
DO $$ BEGIN ALTER TABLE "MediaAccessLog" ADD CONSTRAINT "MediaAccessLog_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "MediaAccessLog" ADD CONSTRAINT "MediaAccessLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MediaDeletion" ("id" TEXT NOT NULL,"fileId" TEXT NOT NULL,"userId" TEXT,"reason" TEXT,"permanent" BOOLEAN NOT NULL DEFAULT false,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "MediaDeletion_pkey" PRIMARY KEY ("id"));
CREATE INDEX IF NOT EXISTS "MediaDeletion_fileId_createdAt_idx" ON "MediaDeletion"("fileId","createdAt");
DO $$ BEGIN ALTER TABLE "MediaDeletion" ADD CONSTRAINT "MediaDeletion_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "MediaDeletion" ADD CONSTRAINT "MediaDeletion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
