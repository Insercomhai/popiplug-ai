CREATE TABLE IF NOT EXISTS "AnalyticsEvent" (
  "id" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'product',
  "userId" TEXT,
  "sessionHash" TEXT,
  "ipHash" TEXT,
  "path" TEXT,
  "referrer" TEXT,
  "userAgent" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AnalyticsEvent_eventType_createdAt_idx" ON "AnalyticsEvent"("eventType", "createdAt");
CREATE INDEX IF NOT EXISTS "AnalyticsEvent_category_createdAt_idx" ON "AnalyticsEvent"("category", "createdAt");
CREATE INDEX IF NOT EXISTS "AnalyticsEvent_userId_createdAt_idx" ON "AnalyticsEvent"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "AnalyticsDailySummary" (
  "id" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "metrics" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnalyticsDailySummary_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsDailySummary_date_key" ON "AnalyticsDailySummary"("date");

CREATE TABLE IF NOT EXISTS "AnalyticsAiUsage" (
  "id" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "category" TEXT NOT NULL,
  "provider" TEXT,
  "jobs" INTEGER NOT NULL DEFAULT 0,
  "failedJobs" INTEGER NOT NULL DEFAULT 0,
  "averageMs" INTEGER NOT NULL DEFAULT 0,
  "creditsUsed" INTEGER NOT NULL DEFAULT 0,
  "estimatedCost" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnalyticsAiUsage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsAiUsage_date_category_provider_key" ON "AnalyticsAiUsage"("date", "category", "provider");
CREATE INDEX IF NOT EXISTS "AnalyticsAiUsage_category_date_idx" ON "AnalyticsAiUsage"("category", "date");

CREATE TABLE IF NOT EXISTS "AnalyticsRevenue" (
  "id" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "revenue" INTEGER NOT NULL DEFAULT 0,
  "mrr" INTEGER NOT NULL DEFAULT 0,
  "subscriptions" INTEGER NOT NULL DEFAULT 0,
  "canceled" INTEGER NOT NULL DEFAULT 0,
  "creditPurchases" INTEGER NOT NULL DEFAULT 0,
  "failedPayments" INTEGER NOT NULL DEFAULT 0,
  "refunds" INTEGER NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnalyticsRevenue_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsRevenue_date_key" ON "AnalyticsRevenue"("date");

CREATE TABLE IF NOT EXISTS "AnalyticsMarketplace" (
  "id" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "itemsCreated" INTEGER NOT NULL DEFAULT 0,
  "approved" INTEGER NOT NULL DEFAULT 0,
  "rejected" INTEGER NOT NULL DEFAULT 0,
  "sales" INTEGER NOT NULL DEFAULT 0,
  "downloads" INTEGER NOT NULL DEFAULT 0,
  "reviews" INTEGER NOT NULL DEFAULT 0,
  "reports" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnalyticsMarketplace_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsMarketplace_date_key" ON "AnalyticsMarketplace"("date");

CREATE TABLE IF NOT EXISTS "AnalyticsCommunity" (
  "id" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "posts" INTEGER NOT NULL DEFAULT 0,
  "likes" INTEGER NOT NULL DEFAULT 0,
  "comments" INTEGER NOT NULL DEFAULT 0,
  "shares" INTEGER NOT NULL DEFAULT 0,
  "reports" INTEGER NOT NULL DEFAULT 0,
  "follows" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnalyticsCommunity_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AnalyticsCommunity_date_key" ON "AnalyticsCommunity"("date");

CREATE TABLE IF NOT EXISTS "AnalyticsError" (
  "id" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "code" TEXT,
  "message" TEXT NOT NULL,
  "statusCode" INTEGER,
  "path" TEXT,
  "method" TEXT,
  "userId" TEXT,
  "requestId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AnalyticsError_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AnalyticsError_source_createdAt_idx" ON "AnalyticsError"("source", "createdAt");
CREATE INDEX IF NOT EXISTS "AnalyticsError_statusCode_createdAt_idx" ON "AnalyticsError"("statusCode", "createdAt");

CREATE TABLE IF NOT EXISTS "AnalyticsPerformance" (
  "id" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "path" TEXT,
  "method" TEXT,
  "statusCode" INTEGER,
  "durationMs" INTEGER NOT NULL,
  "userId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AnalyticsPerformance_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AnalyticsPerformance_source_createdAt_idx" ON "AnalyticsPerformance"("source", "createdAt");
CREATE INDEX IF NOT EXISTS "AnalyticsPerformance_path_createdAt_idx" ON "AnalyticsPerformance"("path", "createdAt");
CREATE INDEX IF NOT EXISTS "AnalyticsPerformance_statusCode_createdAt_idx" ON "AnalyticsPerformance"("statusCode", "createdAt");

CREATE TABLE IF NOT EXISTS "SystemHealthSnapshot" (
  "id" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "database" JSONB,
  "redis" JSONB,
  "queue" JSONB,
  "storage" JSONB,
  "providers" JSONB,
  "api" JSONB,
  "alerts" JSONB,
  "public" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SystemHealthSnapshot_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "SystemHealthSnapshot_status_createdAt_idx" ON "SystemHealthSnapshot"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "SystemHealthSnapshot_public_createdAt_idx" ON "SystemHealthSnapshot"("public", "createdAt");

CREATE TABLE IF NOT EXISTS "UserActivitySummary" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "events" INTEGER NOT NULL DEFAULT 0,
  "logins" INTEGER NOT NULL DEFAULT 0,
  "aiJobs" INTEGER NOT NULL DEFAULT 0,
  "marketplace" INTEGER NOT NULL DEFAULT 0,
  "community" INTEGER NOT NULL DEFAULT 0,
  "lastActivityAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UserActivitySummary_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "UserActivitySummary_userId_date_key" ON "UserActivitySummary"("userId", "date");
CREATE INDEX IF NOT EXISTS "UserActivitySummary_date_idx" ON "UserActivitySummary"("date");
