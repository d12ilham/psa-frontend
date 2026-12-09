import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  requireAuth,
  requireRole,
  type AuthenticatedRequest,
} from "../middleware/auth";
import { safeJsonParse } from "../lib/colourUtils";
import { triggerFrontendRevalidation } from "../lib/revalidate";

const router = Router();

const updateSharedSchema = z.object({
  title: z.string().min(2).optional(),
  content: z.record(z.unknown()),
});

router.get("/", requireAuth, async (_req, res) => {
  const items = await prisma.sharedTemplateContent.findMany({
    orderBy: { key: "asc" },
  });
  res.json(
    items.map((i) => ({
      id: i.id,
      key: i.key,
      title: i.title,
      content: safeJsonParse(i.contentJson, {}),
      updatedAt: i.updatedAt,
    }))
  );
});

router.get("/:key", requireAuth, async (req, res) => {
  const item = await prisma.sharedTemplateContent.findUnique({
    where: { key: req.params.key },
  });
  if (!item) {
    res.status(404).json({ error: "Shared template content not found" });
    return;
  }
  res.json({
    id: item.id,
    key: item.key,
    title: item.title,
    content: safeJsonParse(item.contentJson, {}),
    updatedAt: item.updatedAt,
  });
});

router.put(
  "/:key",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const parsed = updateSharedSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const updated = await prisma.sharedTemplateContent.upsert({
      where: { key: req.params.key },
      update: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        contentJson: JSON.stringify(parsed.data.content),
      },
      create: {
        key: req.params.key,
        title: parsed.data.title || req.params.key,
        contentJson: JSON.stringify(parsed.data.content),
      },
    });

    await triggerFrontendRevalidation(["/reports"]);
    res.json({
      id: updated.id,
      key: updated.key,
      title: updated.title,
      content: safeJsonParse(updated.contentJson, {}),
      updatedAt: updated.updatedAt,
    });
  }
);

router.post(
  "/:key/sync-reports",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req: AuthenticatedRequest, res) => {
    const key = req.params.key;
    const item = await prisma.sharedTemplateContent.findUnique({
      where: { key },
    });
    if (!item) {
      res.status(404).json({ error: "Shared template content not found" });
      return;
    }

    const sharedContent = safeJsonParse<Record<string, unknown>>(
      item.contentJson,
      {}
    );
    const matchingPageTypes =
      key === "about_psa" ? ["about_psa", "about"] : [key];

    const pages = await prisma.chapterPage.findMany({
      where: { pageType: { in: matchingPageTypes } },
      include: { report: { select: { slug: true, status: true } } },
    });

    const revalidatePaths = new Set<string>(["/reports"]);
    let syncedCount = 0;

    for (const page of pages) {
      const existingContent = safeJsonParse<Record<string, unknown>>(
        page.contentJson,
        {}
      );

      await prisma.chapterPageRevision.create({
        data: {
          pageId: page.id,
          title: page.title,
          contentJson: page.contentJson,
          footnotesJson: page.footnotesJson,
          editedBy: `${req.user?.email || "admin"} (shared-sync)`,
        },
      });

      let mergedContent: Record<string, unknown>;
      if (existingContent.renderMode === "lg_static_template") {
        mergedContent = {
          ...existingContent,
          ...(typeof sharedContent.headline === "string" &&
          sharedContent.headline.trim()
            ? {
                title: sharedContent.headline,
                heroTitle: sharedContent.headline,
              }
            : {}),
          ...(typeof sharedContent.summary === "string" &&
          sharedContent.summary.trim()
            ? {
                intro: sharedContent.summary,
                heroBody: sharedContent.summary,
              }
            : {}),
        };
      } else {
        mergedContent = {
          ...existingContent,
          ...sharedContent,
        };
      }

      await prisma.chapterPage.update({
        where: { id: page.id },
        data: {
          title: item.title || page.title,
          contentJson: JSON.stringify(mergedContent),
        },
      });

      syncedCount += 1;
      if (page.report.status === "PUBLISHED") {
        revalidatePaths.add(`/reports/${page.report.slug}`);
        revalidatePaths.add(`/reports/cms/${page.report.slug}`);
        revalidatePaths.add(`/reports/${page.report.slug}/${page.pageType}`);
        revalidatePaths.add(`/reports/cms/${page.report.slug}/${page.pageType}`);
      }
    }

    await triggerFrontendRevalidation(Array.from(revalidatePaths));
    res.json({ key, syncedCount });
  }
);

export default router;
