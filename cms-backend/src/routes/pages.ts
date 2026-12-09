import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  requireAuth,
  requireRole,
  type AuthenticatedRequest,
} from "../middleware/auth";
import { safeJsonParse } from "../lib/colourUtils";
import { getDefaultPageContent } from "../lib/templateDefaults";
import { triggerFrontendRevalidation } from "../lib/revalidate";

const router = Router();

const footnoteSchema = z.object({
  number: z.number().int().min(1),
  text: z.string(),
  sourceName: z.string(),
  url: z.string().optional(),
  openInNewTab: z.boolean().optional(),
});

const createPageSchema = z.object({
  pageType: z.string().min(2),
  title: z.string().min(2),
  paletteMode: z.enum(["GLOBAL_PSA", "SECTOR", "SUB_SECTOR"]).optional(),
  subSectorCode: z.string().nullable().optional(),
  layoutVariant: z.string().optional(),
  isVisible: z.boolean().optional(),
  content: z.record(z.unknown()).optional(),
  footnotes: z.array(footnoteSchema).optional(),
});

const updatePageSchema = z.object({
  title: z.string().min(2).optional(),
  isVisible: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  paletteMode: z.enum(["GLOBAL_PSA", "SECTOR", "SUB_SECTOR"]).optional(),
  subSectorCode: z.string().nullable().optional(),
  layoutVariant: z.string().optional(),
  content: z.record(z.unknown()).optional(),
  footnotes: z.array(footnoteSchema).optional(),
});

const reorderSchema = z.object({
  pageIds: z.array(z.string().min(1)),
});

function formatPage(p: {
  id: string;
  reportId: string;
  pageType: string;
  title: string;
  slug: string;
  sortOrder: number;
  isVisible: boolean;
  paletteMode: string;
  subSectorCode: string | null;
  layoutVariant: string;
  contentJson: string;
  footnotesJson: string;
  updatedAt: Date;
}) {
  return {
    id: p.id,
    reportId: p.reportId,
    pageType: p.pageType,
    title: p.title,
    slug: p.slug,
    sortOrder: p.sortOrder,
    isVisible: p.isVisible,
    paletteMode: p.paletteMode,
    subSectorCode: p.subSectorCode,
    layoutVariant: p.layoutVariant,
    content: safeJsonParse(p.contentJson, {}),
    footnotes: safeJsonParse(p.footnotesJson, []),
    updatedAt: p.updatedAt,
  };
}

router.get("/reports/:reportId/pages", requireAuth, async (req, res) => {
  const pages = await prisma.chapterPage.findMany({
    where: { reportId: req.params.reportId },
    orderBy: { sortOrder: "asc" },
  });
  res.json(pages.map(formatPage));
});

function buildCsTemplateStarterContent(
  csTemplate: string,
  title: string,
  year: number
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    renderMode: "cs_static_template",
    csTemplate,
    title,
  };
  switch (csTemplate) {
    case "insight_detail":
      return {
        ...base,
        insightNumber: 1,
        eyebrow: "Theme One · New Insight",
        detail: "Add an insight overview sentence here.",
        bands: [
          {
            kind: "full_card",
            heading: "Key Findings",
            paragraphs: ["Add detailed analysis and evidence here."],
          },
        ],
      };
    case "data_story":
    case "industry_profile":
      return {
        ...base,
        csTemplate: "data_story",
        eyebrow: "Industry Profile · Data Story",
        charts: [
          {
            kind: "horizontal_bar",
            title: "Sample Workforce Distribution",
            max: 100,
            ticks: [0, 25, 50, 75, 100],
            valueSuffix: "%",
            barColor: "#424996",
            rows: [
              { label: "Category A", value: 65 },
              { label: "Category B", value: 35 },
            ],
          },
        ],
      };
    case "workforce_strategies":
      return {
        ...base,
        eyebrow: "Workforce Strategies",
        intro: "Proposed workforce strategy for Correctional Services.",
        strategies: [
          {
            badge: "Strategy 1",
            title: "New Workforce Strategy",
            workforceInsight: "",
            jscFunction: "",
            objective: "",
            approachIntro: "",
            capabilityAreas: [],
            deliverable: "",
            impact: "",
            timing: "",
            stakeholders: [],
          },
        ],
      };
    case "strategy_project_detail":
      return {
        ...base,
        eyebrow: `Update on ${year - 1} Strategies`,
        paragraphs: ["Add project summary details here."],
        aims: [],
        priorities: [],
        recommendations: [],
      };
    case "looking_forward":
      return {
        ...base,
        eyebrow: "Looking Forward",
        title: `${year + 1} and Beyond`,
        intro: "Future priorities for Correctional Services.",
        broaderPriorities: [],
        emergingPriorities: [],
      };
    case "downloads":
      return {
        ...base,
        eyebrow: "Download PDF",
        fullReport: { heading: "FULL REPORT", title, buttonLabel: `Open ${year} PDF` },
        previousHeading: "PREVIOUS REPORTS",
        previousReports: [],
      };
    default:
      return base;
  }
}

router.post(
  "/reports/:reportId/pages",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const parsed = createPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const report = await prisma.report.findUnique({
      where: { id: req.params.reportId },
      include: { sector: true, pages: true },
    });
    if (!report) {
      res.status(404).json({ error: "Report not found" });
      return;
    }

    const normalizedType = parsed.data.pageType
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_]+/g, "_");

    const existingTypes = new Set(report.pages.map((p) => p.pageType));
    let finalPageType = normalizedType;
    if (existingTypes.has(finalPageType)) {
      let suffix = 2;
      while (existingTypes.has(`${normalizedType}_${suffix}`)) {
        suffix += 1;
      }
      finalPageType = `${normalizedType}_${suffix}`;
    }

    const maxOrder = report.pages.reduce(
      (max, p) => Math.max(max, p.sortOrder),
      -1
    );

    const baseContent = getDefaultPageContent(
      normalizedType.startsWith("one_off") || normalizedType === "custom_page"
        ? "one_off_page"
        : normalizedType,
      report.sector.name,
      report.year,
      report.sector.code
    );

    const content =
      parsed.data.content ||
      (normalizedType === "custom_page" ||
      (report.sector.code === "local-government" &&
        baseContent.renderMode !== "lg_static_template")
        ? {
            renderMode:
              report.sector.code === "local-government"
                ? "lg_static_template"
                : "modular_blocks",
            lgTemplate: "custom_page",
            eyebrow: "",
            title: parsed.data.title,
            intro: "",
            customSections: [],
          }
        : report.sector.code === "correctional-services" &&
            !normalizedType.startsWith("one_off")
          ? buildCsTemplateStarterContent(
              normalizedType,
              parsed.data.title,
              report.year
            )
          : baseContent);

    const created = await prisma.chapterPage.create({
      data: {
        reportId: report.id,
        pageType: finalPageType,
        title: parsed.data.title,
        slug: finalPageType,
        sortOrder: maxOrder + 1,
        isVisible: parsed.data.isVisible ?? true,
        paletteMode: parsed.data.paletteMode || "SECTOR",
        subSectorCode: parsed.data.subSectorCode ?? null,
        layoutVariant: parsed.data.layoutVariant || "standard",
        contentJson: JSON.stringify(content),
        footnotesJson: JSON.stringify(parsed.data.footnotes || []),
      },
    });

    if (report.status === "PUBLISHED") {
      await triggerFrontendRevalidation([
        `/reports/${report.slug}`,
        `/reports/cms/${report.slug}`,
        `/reports/${report.slug}/${created.pageType}`,
        `/reports/cms/${report.slug}/${created.pageType}`,
      ]);
    }

    res.status(201).json(formatPage(created));
  }
);

router.put(
  "/reports/:reportId/pages/reorder",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    await prisma.$transaction(
      parsed.data.pageIds.map((id, index) =>
        prisma.chapterPage.updateMany({
          where: { id, reportId: req.params.reportId },
          data: { sortOrder: index },
        })
      )
    );

    const updated = await prisma.chapterPage.findMany({
      where: { reportId: req.params.reportId },
      orderBy: { sortOrder: "asc" },
    });

    const parentReport = await prisma.report.findUnique({
      where: { id: req.params.reportId },
      select: { slug: true, status: true },
    });
    if (parentReport?.status === "PUBLISHED") {
      await triggerFrontendRevalidation([
        `/reports/${parentReport.slug}`,
        `/reports/cms/${parentReport.slug}`,
      ]);
    }

    res.json(updated.map(formatPage));
  }
);

router.get("/pages/:pageId", requireAuth, async (req, res) => {
  const page = await prisma.chapterPage.findUnique({
    where: { id: req.params.pageId },
  });
  if (!page) {
    res.status(404).json({ error: "Chapter page not found" });
    return;
  }
  res.json(formatPage(page));
});

router.put(
  "/pages/:pageId",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req: AuthenticatedRequest, res) => {
    const parsed = updatePageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const existing = await prisma.chapterPage.findUnique({
      where: { id: req.params.pageId },
      include: { report: true },
    });
    if (!existing) {
      res.status(404).json({ error: "Chapter page not found" });
      return;
    }

    await prisma.chapterPageRevision.create({
      data: {
        pageId: existing.id,
        title: existing.title,
        contentJson: existing.contentJson,
        footnotesJson: existing.footnotesJson,
        editedBy: req.user?.email || req.user?.name || "admin",
      },
    });

    // Keep at most 25 most recent revisions per chapter page
    const staleRevisions = await prisma.chapterPageRevision.findMany({
      where: { pageId: existing.id },
      orderBy: { createdAt: "desc" },
      skip: 25,
      select: { id: true },
    });
    if (staleRevisions.length > 0) {
      await prisma.chapterPageRevision.deleteMany({
        where: { id: { in: staleRevisions.map((r) => r.id) } },
      });
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.isVisible !== undefined)
      data.isVisible = parsed.data.isVisible;
    if (parsed.data.sortOrder !== undefined)
      data.sortOrder = parsed.data.sortOrder;
    if (parsed.data.paletteMode !== undefined)
      data.paletteMode = parsed.data.paletteMode;
    if (parsed.data.subSectorCode !== undefined)
      data.subSectorCode = parsed.data.subSectorCode;
    if (parsed.data.layoutVariant !== undefined)
      data.layoutVariant = parsed.data.layoutVariant;
    if (parsed.data.content !== undefined)
      data.contentJson = JSON.stringify(parsed.data.content);
    if (parsed.data.footnotes !== undefined)
      data.footnotesJson = JSON.stringify(parsed.data.footnotes);

    const updated = await prisma.chapterPage.update({
      where: { id: req.params.pageId },
      data,
    });

    if (existing.report.status === "PUBLISHED") {
      await triggerFrontendRevalidation([
        `/reports/${existing.report.slug}`,
        `/reports/cms/${existing.report.slug}`,
        `/reports/${existing.report.slug}/${existing.pageType}`,
        `/reports/cms/${existing.report.slug}/${existing.pageType}`,
      ]);
    }

    res.json(formatPage(updated));
  }
);

router.get("/pages/:pageId/revisions", requireAuth, async (req, res) => {
  const revisions = await prisma.chapterPageRevision.findMany({
    where: { pageId: req.params.pageId },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  res.json(
    revisions.map((rev) => ({
      id: rev.id,
      pageId: rev.pageId,
      title: rev.title,
      editedBy: rev.editedBy,
      createdAt: rev.createdAt,
      content: safeJsonParse(rev.contentJson, {}),
      footnotes: safeJsonParse(rev.footnotesJson, []),
    }))
  );
});

router.post(
  "/pages/:pageId/revisions/:revisionId/restore",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req: AuthenticatedRequest, res) => {
    const existing = await prisma.chapterPage.findUnique({
      where: { id: req.params.pageId },
      include: { report: true },
    });
    if (!existing) {
      res.status(404).json({ error: "Chapter page not found" });
      return;
    }

    const revision = await prisma.chapterPageRevision.findUnique({
      where: { id: req.params.revisionId },
    });
    if (!revision || revision.pageId !== existing.id) {
      res.status(404).json({ error: "Revision not found for this page" });
      return;
    }

    await prisma.chapterPageRevision.create({
      data: {
        pageId: existing.id,
        title: existing.title,
        contentJson: existing.contentJson,
        footnotesJson: existing.footnotesJson,
        editedBy: `${req.user?.email || "admin"} (pre-restore)`,
      },
    });

    const updated = await prisma.chapterPage.update({
      where: { id: existing.id },
      data: {
        title: revision.title,
        contentJson: revision.contentJson,
        footnotesJson: revision.footnotesJson,
      },
    });

    if (existing.report.status === "PUBLISHED") {
      await triggerFrontendRevalidation([
        `/reports/${existing.report.slug}`,
        `/reports/cms/${existing.report.slug}`,
        `/reports/${existing.report.slug}/${existing.pageType}`,
        `/reports/cms/${existing.report.slug}/${existing.pageType}`,
      ]);
    }

    res.json(formatPage(updated));
  }
);

router.post(
  "/pages/:pageId/duplicate",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const source = await prisma.chapterPage.findUnique({
      where: { id: req.params.pageId },
      include: {
        report: {
          include: {
            pages: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    });
    if (!source) {
      res.status(404).json({ error: "Chapter page not found" });
      return;
    }

    const existingTypes = new Set(source.report.pages.map((p) => p.pageType));
    const baseCopyType = `${source.pageType}_copy`;
    let finalPageType = baseCopyType;
    if (existingTypes.has(finalPageType)) {
      let suffix = 2;
      while (existingTypes.has(`${baseCopyType}_${suffix}`)) {
        suffix += 1;
      }
      finalPageType = `${baseCopyType}_${suffix}`;
    }

    const created = await prisma.$transaction(async (tx) => {
      await tx.chapterPage.updateMany({
        where: {
          reportId: source.reportId,
          sortOrder: { gt: source.sortOrder },
        },
        data: {
          sortOrder: { increment: 1 },
        },
      });

      return tx.chapterPage.create({
        data: {
          reportId: source.reportId,
          pageType: finalPageType,
          title: `${source.title} (Copy)`,
          slug: finalPageType,
          sortOrder: source.sortOrder + 1,
          isVisible: source.isVisible,
          paletteMode: source.paletteMode,
          subSectorCode: source.subSectorCode,
          layoutVariant: source.layoutVariant,
          contentJson: source.contentJson,
          footnotesJson: source.footnotesJson,
        },
      });
    });

    if (source.report.status === "PUBLISHED") {
      await triggerFrontendRevalidation([
        `/reports/${source.report.slug}`,
        `/reports/cms/${source.report.slug}`,
        `/reports/${source.report.slug}/${created.pageType}`,
        `/reports/cms/${source.report.slug}/${created.pageType}`,
      ]);
    }

    res.status(201).json(formatPage(created));
  }
);

router.delete(
  "/pages/:pageId",
  requireAuth,
  requireRole("SUPER_ADMIN", "EDITOR"),
  async (req, res) => {
    const existing = await prisma.chapterPage.findUnique({
      where: { id: req.params.pageId },
      include: { report: { select: { slug: true, status: true } } },
    });
    if (!existing) {
      res.status(404).json({ error: "Chapter page not found" });
      return;
    }
    await prisma.chapterPage.delete({ where: { id: req.params.pageId } });
    if (existing.report.status === "PUBLISHED") {
      await triggerFrontendRevalidation([
        `/reports/${existing.report.slug}`,
        `/reports/cms/${existing.report.slug}`,
      ]);
    }
    res.json({ deleted: true, id: req.params.pageId });
  }
);

export default router;
