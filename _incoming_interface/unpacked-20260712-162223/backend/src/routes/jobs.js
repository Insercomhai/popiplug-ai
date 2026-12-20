import { Router } from "express";
import { prisma } from "../db/prisma.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const jobs = await prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
    res.json({ data: jobs });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const job = await prisma.job.create({
      data: {
        type: req.body.type || "render",
        prompt: req.body.prompt || null,
        input: req.body.input || {}
      }
    });

    res.status(202).json({ job, queue: { status: "queued" } });
  } catch (error) {
    next(error);
  }
});

export default router;
