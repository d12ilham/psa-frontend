import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  requireAuth,
  requireRole,
  type AuthenticatedRequest,
} from "../middleware/auth";
import { safeJsonParse } from "../lib/colourUtils";

const router = Router();

const createTemplateSchema = z.object({
  kind: z.enum(["SECTION", "PAGE"]),
  name: z.string().min(2),
  description: z.string().optional(),
  category: z.string().optional(),
  sectorCode: z.string().nullable().optional(),
  payload: z.record(z.unknown()),
});

const updateTemplateSchema = createTemplateSchema.partial();

function formatTemplate(t: {
  id: string;
  kind: string;
  name: string;
  description: string;
  category: string;
  sectorCode: string | null;
  payloadJson: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: t.id,
    kind: t.kind,
    name: t.name,
    description: t.description,
    category: t.category,
    sectorCode: t.sectorCode,
    payload: safeJsonParse(t.payloadJson, {}),
    createdBy: t.createdBy,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

router.get("/", requireAuth, async (req, res) => {
  const kind =
    typeof req.query.kind === "string" ? req.query.kind.toUpperCase() : "";
  const where =
    kind === "SECTION" || kind === "PAGE" ? { kind } : undefined;
  const list = await prisma.cmsTemplate.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
  res.json(list.map(formatTemplate));
});

router.post(
  "/",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req: AuthenticatedRequest, res) => {
    const parsed = createTemplateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const created = await prisma.cmsTemplate.create({
      data: {
        kind: parsed.data.kind,
        name: parsed.data.name.trim(),
        description: (parsed.data.description || "").trim(),
        category: (parsed.data.category || "General").trim() || "General",
        sectorCode: parsed.data.sectorCode ?? null,
        payloadJson: JSON.stringify(parsed.data.payload),
        createdBy: req.user?.email || req.user?.name || "admin",
      },
    });

    res.status(201).json(formatTemplate(created));
  }
);

router.put(
  "/:id",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const parsed = updateTemplateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const existing = await prisma.cmsTemplate.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      res.status(404).json({ error: "Template not found" });
      return;
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.kind !== undefined) data.kind = parsed.data.kind;
    if (parsed.data.name !== undefined) data.name = parsed.data.name.trim();
    if (parsed.data.description !== undefined)
      data.description = parsed.data.description.trim();
    if (parsed.data.category !== undefined)
      data.category = parsed.data.category.trim() || "General";
    if (parsed.data.sectorCode !== undefined)
      data.sectorCode = parsed.data.sectorCode;
    if (parsed.data.payload !== undefined)
      data.payloadJson = JSON.stringify(parsed.data.payload);

    const updated = await prisma.cmsTemplate.update({
      where: { id: req.params.id },
      data,
    });
    res.json(formatTemplate(updated));
  }
);

router.delete(
  "/:id",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const existing = await prisma.cmsTemplate.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      res.status(404).json({ error: "Template not found" });
      return;
    }
    await prisma.cmsTemplate.delete({ where: { id: req.params.id } });
    res.json({ deleted: true, id: req.params.id });
  }
);

export default router;
