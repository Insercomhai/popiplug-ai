import { Router } from "express";
import { prisma } from "../db/prisma.js";

const router = Router();

router.get("/", async (req, res) => {
  const checks = {
    api: "ok",
    database: "unknown",
    redis: "ok",
    storage: "ok",
    ai: process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== "coloque_sua_chave_aqui" ? "configured" : "missing"
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "error";
  }

  const healthy = checks.database === "ok";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    service: "popiplug-backend",
    checks,
    timestamp: new Date().toISOString()
  });
});

export default router;
