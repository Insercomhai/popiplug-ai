CREATE TABLE IF NOT EXISTS "DeveloperApp" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "website" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DeveloperApp_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DeveloperApp_userId_createdAt_idx" ON "DeveloperApp"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "DeveloperApp_status_idx" ON "DeveloperApp"("status");
DO $$ BEGIN ALTER TABLE "DeveloperApp" ADD CONSTRAINT "DeveloperApp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ApiKey" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "appId" TEXT,
  "name" TEXT NOT NULL,
  "keyHash" TEXT NOT NULL,
  "prefix" TEXT NOT NULL,
  "maskedKey" TEXT NOT NULL,
  "scopes" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active',
  "expiresAt" TIMESTAMP(3),
  "lastUsedAt" TIMESTAMP(3),
  "ipAllowlist" JSONB,
  "domainAllowlist" JSONB,
  "dailyQuota" INTEGER NOT NULL DEFAULT 1000,
  "monthlyQuota" INTEGER NOT NULL DEFAULT 10000,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ApiKey_keyHash_key" ON "ApiKey"("keyHash");
CREATE INDEX IF NOT EXISTS "ApiKey_userId_status_idx" ON "ApiKey"("userId", "status");
CREATE INDEX IF NOT EXISTS "ApiKey_appId_idx" ON "ApiKey"("appId");
DO $$ BEGIN ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_appId_fkey" FOREIGN KEY ("appId") REFERENCES "DeveloperApp"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ApiKeyUsage" (
  "id" TEXT NOT NULL,
  "apiKeyId" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "endpoint" TEXT NOT NULL,
  "requests" INTEGER NOT NULL DEFAULT 0,
  "credits" INTEGER NOT NULL DEFAULT 0,
  "errors" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ApiKeyUsage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ApiKeyUsage_apiKeyId_date_endpoint_key" ON "ApiKeyUsage"("apiKeyId", "date", "endpoint");
CREATE INDEX IF NOT EXISTS "ApiKeyUsage_date_idx" ON "ApiKeyUsage"("date");
DO $$ BEGIN ALTER TABLE "ApiKeyUsage" ADD CONSTRAINT "ApiKeyUsage_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "ApiKey"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ApiRateLimit" (
  "id" TEXT NOT NULL,
  "apiKeyId" TEXT NOT NULL,
  "windowKey" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "resetsAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ApiRateLimit_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ApiRateLimit_apiKeyId_windowKey_key" ON "ApiRateLimit"("apiKeyId", "windowKey");
CREATE INDEX IF NOT EXISTS "ApiRateLimit_resetsAt_idx" ON "ApiRateLimit"("resetsAt");
DO $$ BEGIN ALTER TABLE "ApiRateLimit" ADD CONSTRAINT "ApiRateLimit_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "ApiKey"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ApiRequest" (
  "id" TEXT NOT NULL,
  "apiKeyId" TEXT,
  "requestId" TEXT NOT NULL,
  "method" TEXT NOT NULL,
  "endpoint" TEXT NOT NULL,
  "statusCode" INTEGER NOT NULL,
  "credits" INTEGER NOT NULL DEFAULT 0,
  "durationMs" INTEGER NOT NULL DEFAULT 0,
  "ipHash" TEXT,
  "userAgent" TEXT,
  "errorCode" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ApiRequest_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ApiRequest_requestId_key" ON "ApiRequest"("requestId");
CREATE INDEX IF NOT EXISTS "ApiRequest_apiKeyId_createdAt_idx" ON "ApiRequest"("apiKeyId", "createdAt");
CREATE INDEX IF NOT EXISTS "ApiRequest_endpoint_createdAt_idx" ON "ApiRequest"("endpoint", "createdAt");
CREATE INDEX IF NOT EXISTS "ApiRequest_statusCode_createdAt_idx" ON "ApiRequest"("statusCode", "createdAt");
DO $$ BEGIN ALTER TABLE "ApiRequest" ADD CONSTRAINT "ApiRequest_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "ApiKey"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ApiWebhook" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "appId" TEXT,
  "url" TEXT NOT NULL,
  "events" JSONB NOT NULL,
  "secretHash" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active',
  "retryAttempts" INTEGER NOT NULL DEFAULT 3,
  "lastSentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ApiWebhook_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ApiWebhook_userId_status_idx" ON "ApiWebhook"("userId", "status");
CREATE INDEX IF NOT EXISTS "ApiWebhook_appId_idx" ON "ApiWebhook"("appId");
DO $$ BEGIN ALTER TABLE "ApiWebhook" ADD CONSTRAINT "ApiWebhook_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "ApiWebhook" ADD CONSTRAINT "ApiWebhook_appId_fkey" FOREIGN KEY ("appId") REFERENCES "DeveloperApp"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ApiWebhookEvent" (
  "id" TEXT NOT NULL,
  "webhookId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  "deliveredAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ApiWebhookEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ApiWebhookEvent_webhookId_createdAt_idx" ON "ApiWebhookEvent"("webhookId", "createdAt");
CREATE INDEX IF NOT EXISTS "ApiWebhookEvent_eventType_status_idx" ON "ApiWebhookEvent"("eventType", "status");
DO $$ BEGIN ALTER TABLE "ApiWebhookEvent" ADD CONSTRAINT "ApiWebhookEvent_webhookId_fkey" FOREIGN KEY ("webhookId") REFERENCES "ApiWebhook"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "DeveloperLog" (
  "id" TEXT NOT NULL,
  "appId" TEXT,
  "userId" TEXT,
  "level" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeveloperLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DeveloperLog_appId_createdAt_idx" ON "DeveloperLog"("appId", "createdAt");
CREATE INDEX IF NOT EXISTS "DeveloperLog_userId_createdAt_idx" ON "DeveloperLog"("userId", "createdAt");
DO $$ BEGIN ALTER TABLE "DeveloperLog" ADD CONSTRAINT "DeveloperLog_appId_fkey" FOREIGN KEY ("appId") REFERENCES "DeveloperApp"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "SdkToken" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "scopes" JSONB NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revokedAt" TIMESTAMP(3),
  CONSTRAINT "SdkToken_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "SdkToken_tokenHash_key" ON "SdkToken"("tokenHash");
CREATE INDEX IF NOT EXISTS "SdkToken_userId_revokedAt_idx" ON "SdkToken"("userId", "revokedAt");

CREATE TABLE IF NOT EXISTS "ApiUsageBilling" (
  "id" TEXT NOT NULL,
  "apiKeyId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "endpoint" TEXT NOT NULL,
  "credits" INTEGER NOT NULL DEFAULT 0,
  "amount" INTEGER NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "status" TEXT NOT NULL DEFAULT 'recorded',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ApiUsageBilling_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ApiUsageBilling_apiKeyId_createdAt_idx" ON "ApiUsageBilling"("apiKeyId", "createdAt");
CREATE INDEX IF NOT EXISTS "ApiUsageBilling_userId_createdAt_idx" ON "ApiUsageBilling"("userId", "createdAt");
DO $$ BEGIN ALTER TABLE "ApiUsageBilling" ADD CONSTRAINT "ApiUsageBilling_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "ApiKey"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
