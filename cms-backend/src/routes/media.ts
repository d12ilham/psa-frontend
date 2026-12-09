import { Router } from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole } from "../middleware/auth";
import { sanitizeSvgBuffer } from "../lib/securityUtils";

const router = Router();

export const uploadsDir = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_EXT_MIME: Record<string, Set<string>> = {
  ".pdf": new Set(["application/pdf"]),
  ".png": new Set(["image/png"]),
  ".jpg": new Set(["image/jpeg", "image/jpg"]),
  ".jpeg": new Set(["image/jpeg", "image/jpg"]),
  ".webp": new Set(["image/webp"]),
  ".gif": new Set(["image/gif"]),
  ".svg": new Set(["image/svg+xml"]),
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const safeName = file.originalname
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .toLowerCase();
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB for report PDFs
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMimes = ALLOWED_EXT_MIME[ext];
    const mime = (file.mimetype || "").toLowerCase();
    if (!allowedMimes || !allowedMimes.has(mime)) {
      cb(
        new Error(
          "Unsupported file type. Allowed extensions: PDF, PNG, JPG, JPEG, WEBP, GIF, SVG."
        )
      );
      return;
    }
    cb(null, true);
  },
});

router.get("/", requireAuth, async (req, res) => {
  const category = req.query.category ? String(req.query.category) : undefined;
  const assets = await prisma.mediaAsset.findMany({
    where: category ? { category } : undefined,
    orderBy: { createdAt: "desc" },
  });
  res.json(assets);
});

router.post(
  "/",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || "File upload rejected" });
        return;
      }
      next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    let finalSize = req.file.size;
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (ext === ".svg" || req.file.mimetype.toLowerCase() === "image/svg+xml") {
      try {
        const raw = fs.readFileSync(req.file.path);
        const cleaned = sanitizeSvgBuffer(raw);
        fs.writeFileSync(req.file.path, cleaned);
        finalSize = cleaned.byteLength;
      } catch {
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(400).json({ error: "Failed to sanitize uploaded SVG" });
        return;
      }
    }

    const category = req.body.category
      ? String(req.body.category)
      : req.file.mimetype === "application/pdf"
        ? "pdf"
        : "graphic";

    const asset = await prisma.mediaAsset.create({
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: finalSize,
        url: `/uploads/${req.file.filename}`,
        category,
      },
    });

    res.status(201).json(asset);
  }
);

router.delete(
  "/:id",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const asset = await prisma.mediaAsset.findUnique({
      where: { id: req.params.id },
    });
    if (!asset) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }

    const force = req.query.force === "1";
    if (!force) {
      const needleA = `/uploads/${asset.filename}`;
      const needleB = asset.url;
      const references: string[] = [];

      const reports = await prisma.report.findMany({
        select: {
          title: true,
          coverImageUrl: true,
          pdfFileUrl: true,
          previousPdfsJson: true,
        },
      });
      for (const r of reports) {
        const prevText =
          typeof r.previousPdfsJson === "string"
            ? r.previousPdfsJson
            : JSON.stringify(r.previousPdfsJson || []);
        const combined = `${r.coverImageUrl || ""} ${r.pdfFileUrl || ""} ${prevText}`;
        if (combined.includes(needleA) || (needleB && combined.includes(needleB))) {
          references.push(`Report: ${r.title}`);
        }
      }

      const pages = await prisma.chapterPage.findMany({
        select: {
          title: true,
          contentJson: true,
          report: { select: { title: true } },
        },
      });
      for (const p of pages) {
        const text =
          typeof p.contentJson === "string"
            ? p.contentJson
            : JSON.stringify(p.contentJson || {});
        if (text.includes(needleA) || (needleB && text.includes(needleB))) {
          references.push(`Page: ${p.title} (${p.report.title})`);
        }
      }

      if (references.length > 0) {
        res.status(409).json({
          error:
            "This file is currently referenced by report pages or settings. Pass ?force=1 to delete anyway.",
          references,
        });
        return;
      }
    }

    const fullPath = path.join(uploadsDir, asset.filename);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }

    await prisma.mediaAsset.delete({ where: { id: req.params.id } });
    res.json({ deleted: true, id: req.params.id });
  }
);

export default router;
