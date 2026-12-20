import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { getQueueStats } from "../services/queue.service.js";

const router = Router();

router.get("/", async (req, res) => {
  const checks = {
    api: "ok",
    database: "unknown",
    redis: "unknown",
    queue: "unknown",
    storage: "ok",
    ai: process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== "coloque_sua_chave_aqui" ? "configured" : "missing"
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "error";
  }

  const queueStats = await getQueueStats();
  checks.redis = queueStats.status === "ok" ? "ok" : "error";
  checks.queue = queueStats.status === "ok" ? `length:${queueStats.length}` : "error";

  const healthy = checks.database === "ok" && checks.redis === "ok";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    service: "popiplug-backend",
    checks,
    queue: queueStats,
    timestamp: new Date().toISOString()
  });
});

export default router;

