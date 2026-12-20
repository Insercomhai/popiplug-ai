import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs/promises";
import { Router } from "express";
import multer from "multer";
import { prisma } from "../db/prisma.js";

const router = Router();
const storageRoot = process.env.STORAGE_DIR || "/app/storage";
const uploadDir = path.join(storageRoot, "uploads");

await fs.mkdir(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: Number(process.env.MAX_UPLOAD_MB || 1000) * 1024 * 1024 }
});

router.post("/", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "file_required" });

    const ext = path.extname(req.file.originalname || "");
    const fileName = `${crypto.randomUUID()}${ext}`;
    await fs.rename(req.file.path, path.join(uploadDir, fileName));

    const asset = await prisma.asset.create({
      data: {
        originalName: req.file.originalname,
        fileName,
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: `/storage/uploads/${fileName}`,
        kind: req.body.kind || "upload"
      }
    });

    res.status(201).json({ asset });
  } catch (error) {
    next(error);
  }
});

export default router;
