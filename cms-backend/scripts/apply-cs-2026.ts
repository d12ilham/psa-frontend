import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { buildCorrectionalServices2026Report } from "./cs-2026-content";

const prisma = new PrismaClient();

async function main() {
  const csReport = buildCorrectionalServices2026Report();
  console.log(
    `Built CS 2026 report (${csReport.slug}) with ${csReport.pages.length} pages.`
  );

  // 1. Update cms-backend/prisma/seed-data-2026.json for correctional-services-wir-2026 only
  const seedFile = path.join(__dirname, "../prisma/seed-data-2026.json");
  const rawSeed = JSON.parse(fs.readFileSync(seedFile, "utf8")) as {
    reports: Array<Record<string, unknown>>;
    [k: string]: unknown;
  };
  const idx = rawSeed.reports.findIndex(
    (r) => r.slug === "correctional-services-wir-2026"
  );
  if (idx >= 0) {
    rawSeed.reports[idx] = csReport as unknown as Record<string, unknown>;
  } else {
    rawSeed.reports.push(csReport as unknown as Record<string, unknown>);
  }
  fs.writeFileSync(seedFile, JSON.stringify(rawSeed, null, 2), "utf8");
  console.log(`Updated seed-data-2026.json for ${csReport.slug}.`);

  // 2. Sync into dev.db for correctional-services-wir-2026 (preserving existing report id & other reports)
  const existing = await prisma.report.findUnique({
    where: { slug: csReport.slug },
    include: { pages: true },
  });

  if (!existing) {
    console.log(
      `No existing DB report with slug ${csReport.slug}; skipping DB sync (run prisma db seed to create).`
    );
    return;
  }

  await prisma.report.update({
    where: { id: existing.id },
    data: {
      previousPdfsJson: JSON.stringify(csReport.previousPdfs),
      pdfFileUrl: csReport.pdfFileUrl,
    },
  });

  const existingByType = new Map(existing.pages.map((p) => [p.pageType, p]));
  for (const pg of csReport.pages) {
    const match = existingByType.get(pg.pageType);
    const data = {
      title: pg.title,
      slug: pg.slug,
      sortOrder: pg.sortOrder,
      isVisible: pg.isVisible,
      paletteMode: pg.paletteMode,
      subSectorCode: pg.subSectorCode,
      layoutVariant: pg.layoutVariant,
      contentJson: JSON.stringify(pg.content),
      footnotesJson: JSON.stringify(pg.footnotes),
    };
    if (match) {
      await prisma.chapterPage.update({
        where: { id: match.id },
        data,
      });
    } else {
      await prisma.chapterPage.create({
        data: {
          reportId: existing.id,
          pageType: pg.pageType,
          ...data,
        },
      });
    }
  }
  console.log(
    `Upserted ${csReport.pages.length} ChapterPage records for ${csReport.slug} in dev.db.`
  );
}

main()
  .catch((err) => {
    console.error("Failed to apply CS 2026 seed/db:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
