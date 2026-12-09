import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import type {
  ExtractedChapterPage,
  ExtractedReport,
} from "./extract-2026-reports";

const ROOT_DIR = path.resolve(__dirname, "../..");
type JsonObj = Record<string, unknown>;

function evalSimpleTsExpr(node: ts.Expression): unknown {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isNumericLiteral(node)) {
    return Number(node.text);
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isTypeAssertionExpression(node) ||
    ts.isSatisfiesExpression(node)
  ) {
    return evalSimpleTsExpr(node.expression);
  }
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken
  ) {
    return -Number(evalSimpleTsExpr(node.operand));
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((el) => evalSimpleTsExpr(el));
  }
  if (ts.isObjectLiteralExpression(node)) {
    const out: JsonObj = {};
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop)) {
        const key =
          ts.isIdentifier(prop.name) ||
          ts.isStringLiteral(prop.name) ||
          ts.isNumericLiteral(prop.name)
            ? prop.name.text
            : String(evalSimpleTsExpr(prop.name as ts.Expression));
        out[key] = evalSimpleTsExpr(prop.initializer);
      }
    }
    return out;
  }
  return undefined;
}

function readTsConst<T = unknown>(relPath: string, constName: string): T {
  const fullPath = path.join(ROOT_DIR, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const sf = ts.createSourceFile(fullPath, src, ts.ScriptTarget.Latest, true);
  let result: unknown;
  const visit = (node: ts.Node) => {
    if (result !== undefined) return;
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (
          ts.isIdentifier(decl.name) &&
          decl.name.text === constName &&
          decl.initializer
        ) {
          result = evalSimpleTsExpr(decl.initializer);
          return;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(sf, visit);
  return result as T;
}

export function buildCorrectionalServices2026Report(): ExtractedReport {
  const slug = "correctional-services-wir-2026";
  const pdfUrl =
    "https://psa-directus-prod.azurewebsites.net/assets/d5e36137-5d7a-4012-bd9e-c2b33b0bf232.pdf";
  const cs2025Url =
    "https://psa-directus-prod.azurewebsites.net/assets/52d72bd2-e69c-415d-9890-493543b2ea1a";
  const cs2024Url =
    "https://psa-directus-prod.azurewebsites.net/assets/1795783e-35f3-4f0f-8ac4-6414b654a587";

  const prisonCapacity = readTsConst<
    Array<{ jurisdiction: string; values: number[] }>
  >(
    "src/components/reports/correctional-services/data/prisonCapacity.ts",
    "prisonCapacity"
  );

  const imprisonmentRatesByState = readTsConst<
    Array<{ jurisdiction: string; values: number[] }>
  >(
    "src/components/reports/correctional-services/data/imprisonmentRates.ts",
    "stateImprisonmentRates"
  );

  const rawInsights = readTsConst<
    Array<{ label: string; lead: string; detail: string }>
  >(
    "src/components/reports/correctional-services/data/workforceInsights.ts",
    "correctionalInsights"
  );

  const rawJurisdictions = readTsConst<
    Array<{
      code: string;
      name: string;
      employees: number;
      government: number;
      private: number;
      transition: number;
      court: number;
      total: number;
    }>
  >(
    "src/components/reports/correctional-services/views/CorrectionalServicesIndustryProfilePresentationView.tsx",
    "jurisdictions"
  );

  const rawAges = readTsConst<Array<{ label: string; value: number }>>(
    "src/components/reports/correctional-services/views/CorrectionalServicesIndustryProfilePresentationView.tsx",
    "ages"
  );

  const rawChars = readTsConst<
    Array<{ label: string; custodial: number; community: number }>
  >(
    "src/components/reports/correctional-services/views/CorrectionalServicesIndustryProfilePresentationView.tsx",
    "characteristics"
  );

  const rawEnrolments = readTsConst<
    Array<{ qualification: string; color: string; values: number[] }>
  >(
    "src/components/reports/correctional-services/views/CorrectionalServicesIndustryProfilePresentationView.tsx",
    "enrolments"
  );

  const rawAusImp = readTsConst<Array<{ label: string; value: number }>>(
    "src/components/reports/correctional-services/views/CorrectionalServicesIndustryProfilePresentationView.tsx",
    "imprisonmentRates"
  );

  const rawExpenditure = readTsConst<
    Array<{ label: string; value: number; display: string }>
  >(
    "src/components/reports/correctional-services/views/CorrectionalServicesIndustryProfilePresentationView.tsx",
    "expenditure"
  );

  const rawCertThree = readTsConst<Array<[string, number, number]>>(
    "src/components/reports/correctional-services/views/CorrectionalServicesWorkforceInsightTwoView.tsx",
    "certificateThree"
  );

  const rawCertFour = readTsConst<Array<[string, number, number]>>(
    "src/components/reports/correctional-services/views/CorrectionalServicesWorkforceInsightTwoView.tsx",
    "certificateFour"
  );

  const rawExistingStrategies = readTsConst<
    Array<{
      number: string;
      jurisdiction: string;
      period: string;
      title: string;
      summary: string;
      consultation: string;
      update2024: string;
      update2025: string;
      update2026: string;
    }>
  >(
    "src/components/reports/correctional-services/views/CorrectionalServicesExistingStrategiesView.tsx",
    "strategies"
  );

  const rawFederalInitiatives = readTsConst<
    Array<{
      number: string;
      owner: string;
      period: string;
      title: string;
      summary: string[];
      priorities?: string[];
      recommendations?: string[];
    }>
  >(
    "src/components/reports/correctional-services/views/CorrectionalServicesFederalInitiativesView.tsx",
    "initiatives"
  );

  const summaryExtraMap: Record<
    number,
    { bullets?: string[]; afterText?: string }
  > = {
    0: {
      bullets: [
        "supporting employees",
        "enhanced case management",
        "Closing the Gap",
        "one team",
        "KPIs",
        "reducing unnatural deaths",
      ],
      afterText:
        "Under the Plan, NSW has advanced professional development through integrated training programs for employees, such as introducing the Certificate IV in Correctional Practice: Integrated Rehabilitation Services Training and redesigning and relaunching the Certificate III in Correctional Practice: Correctional Officer Primary Training.",
    },
    1: {
      bullets: [
        "Stronger foundations by working across the corrections sector, supporting infrastructure, working across government and delivering legislative reform.",
        "Investing in people by supporting workforce capability and workforce planning, promoting effective leadership, supporting health, safety and wellbeing and building culture.",
        "Breaking the cycle by supporting evidence-based rehabilitation, enhancing health services, delivering culturally informed programs and supporting rehabilitation pathways.",
        "Innovation through improving performance and productivity, streamlining policy and procedure, enhancing risk management.",
      ],
      afterText:
        "This Plan sets out a clear focus on people and culture, which supports skilling and workforce planning.",
    },
    3: {
      bullets: [
        "restoring community safety by holding offenders to account including by delivering responsive Correctional Services",
        "reducing reoffending by delivering rehabilitative corrective services including by delivering perpetrator programs and targeted interventions",
        "supporting a safer workplace for employees including by enhancing capability and capacity, and",
        "building strong community partnerships to support community safety including by improving outcomes for First Nations people.",
      ],
    },
    4: {
      bullets: [
        "reducing reoffending",
        "Closing the Gap",
        "creating high performing teams",
        "building innovation and contemporary practice, and",
        "being safe at work.",
      ],
      afterText:
        "Since the release of the Plan, reoffending has reduced to 35.8 per cent, below the Plan's target of 36.8 per cent. In addition, the Plan has achieved growth in vocational educational training opportunities, improved post-release housing and supervision options, developed new culturally informed rehabilitation units and increased investment in employee safety, cultural capability and modern correctional infrastructure.",
    },
    5: {
      bullets: [
        "enabling employees to act against racism",
        "embedding anti-racism into leadership and decision making",
        "strengthening inclusive and safe workplaces",
        "ensuring communications reinforce the commitment to anti-racism, and",
        "maintaining accountability for anti-racism efforts. These priorities aim to proactively eliminate racial inequity and foster inclusion in the public sector.",
      ],
      afterText:
        "As reported by the Office of the Commissioner for Public Sector Employment (OCPSE), most actions under the Plan are underway, some have been completed (six per cent) and none are delayed (as at November 2024). Monitoring, data collection, pilot training and First Nations workforce initiatives have been delivered, with most delivered by OCPSE, Wellbeing SA and other relevant agencies. Remaining actions in 2026-2027 focus on a race equity tool, further training and a strategy review.",
    },
    7: {
      bullets: [
        "improve lives and reduce harm through targeted rehabilitation and reintegration",
        "supporting the workforce through recruitment and training",
        "infrastructural improvements",
        "Closing the Gap: Reducing the number of First Nations people in the Corrections system",
        "focusing on safety for employees, inmates, remandees, persons in custody, and the community, and",
        "greater collaboration between organisations to improve outcomes.",
      ],
    },
    9: {
      bullets: [
        "build a strong culture of safety, respect and trust",
        "create environments that facilitate positive change to reduce reoffending",
        "drive better outcomes and positive change by partnering with Aboriginal people, and",
        "develop a high-performing organisation where people are empowered.",
      ],
      afterText:
        "The Plan sets out a clear focus on people and culture, which supports skilling and workforce planning.",
    },
  };

  const enrichedStrategies = rawExistingStrategies.map((st, idx) => {
    const extra = summaryExtraMap[idx];
    const summaryBlocks: Array<Record<string, unknown>> = st.summary
      .split("\n\n")
      .filter(Boolean)
      .map((text) => ({ type: "paragraph", text }));
    if (extra?.bullets?.length) {
      summaryBlocks.push({ type: "bullets", items: extra.bullets });
    }
    if (extra?.afterText) {
      summaryBlocks.push({ type: "paragraph", text: extra.afterText });
    }
    return { ...st, summaryBlocks };
  });

  const cs = (csTemplate: string, extra: JsonObj): JsonObj => ({
    renderMode: "cs_static_template",
    csTemplate,
    ...extra,
  });

  let sort = 0;
  const pages: ExtractedChapterPage[] = [
    // 0. Transition / Landing
    {
      pageType: "transition",
      title: "Report Landing / Transition",
      slug: "transition",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: {
        eyebrow: "2026 • PUBLIC SKILLS AUSTRALIA",
        headline: "2026 Correctional Services Workforce Insights Report",
        subheadline: "",
        promptText:
          "Choose how you explore the digital report; begin with the introduction for a comprehensive overview, or go straight to the executive summary for the key insights and strategies.",
        introCardTitle: "Introduction",
        introCardDescription:
          "For readers who want the report background — how it was developed, the methodology and the full report structure.",
        introButtonLabel: "Open the Introduction",
        execCardTitle: "Executive Summary",
        execCardDescription:
          "Straight to the key insights and strategies — the workforce story on one page, built for large screens and briefings.",
        execButtonLabel: "Open the Executive Summary",
        subSectorSectionTitle: "",
        subSectorCards: [],
      },
      footnotes: [],
    },

    // 1. Introduction
    {
      pageType: "introduction",
      title: "Introduction",
      slug: "introduction",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("introduction", {
        eyebrow: "Introduction",
        titleLine1: "2026 Correctional Services",
        titleLine2: "Workforce Insights Report",
        paragraphs: [
          "**The 2026 Correctional Services** Workforce Insights Report is the fourth report generated by Public Skills Australia for the Correctional Services industry-sector since 2023. It builds on previous iterations to identify workforce challenges and strategies to mitigate them. This Report represents the insights, commitment and efforts of the Correctional Services industry-sector that were shared with Public Skills Australia.",
          "Public Skills Australia's Workforce Insights Reports are developed using a combination of qualitative and quantitative data obtained from primary and secondary sources and supported by stakeholder consultations.",
          "Choose to download the PDF report or read on to our interactive digital version.",
        ],
        heroButtons: [
          {
            label: "Download 2026 PDF",
            variant: "dark",
            icon: "download",
            linkType: "page",
            pageType: "downloads",
          },
          {
            label: "Previous Report",
            variant: "outline-green",
            linkType: "page",
            pageType: "downloads",
          },
          {
            label: "PSA Website",
            variant: "outline-white",
            linkType: "url",
            href: "https://publicskillsaustralia.org.au",
            openInNewTab: true,
          },
        ],
        glanceTitle: "THIS REPORT AT A GLANCE",
        glanceGroups: [
          {
            metrics: [
              { value: 4, label: "Drivers of\nChange" },
              { value: 9, label: "Megatrends" },
            ],
          },
          {
            metrics: [
              {
                value: 46500,
                label: "Correctional Services workforce",
                formatNumber: true,
              },
            ],
          },
          {
            metrics: [
              { value: 1, label: "Workforce Theme" },
              { value: 3, label: "Workforce\nInsights" },
            ],
          },
          {
            metrics: [{ value: 1, label: "Proposed 2026\nStrategy" }],
          },
        ],
        structureHeading: "The Digital Report Structure",
        structureSubtitle: "Six parts - select any to explore it",
        structureCards: [
          {
            title: "Executive Summary",
            icon: "/images/reports/introduction/Executive.svg",
            description:
              "An executive overview of the workforce insights and strategies",
            tags: ["Executive Summary"],
            pageType: "executive_summary",
            buttonLabel: "Explore",
          },
          {
            title: "Drivers Of Change",
            icon: "/images/reports/introduction/Drivers.svg",
            description:
              "Four key drivers of change and the nine megatrends shaping long-term workforce trends.",
            tags: ["Drivers of Change", "Nine Megatrends"],
            pageType: "drivers_of_change",
            buttonLabel: "Explore",
          },
          {
            title: "Industry Overview",
            icon: "/images/reports/introduction/Overview.svg",
            description:
              "An overview of the industry-sector and workforce profile data",
            tags: ["Industry Profile"],
            pageType: "industry_overview",
            buttonLabel: "Explore",
          },
          {
            title: "Workforce Insights",
            icon: "/images/reports/introduction/Insights.svg",
            description:
              "An overview of the workforce insights and supporting research, including industry insights.",
            tags: [
              "Summary of Workforce Themes and Insights",
              "Supporting information details for each Insight",
            ],
            pageType: "workforce_insights",
            buttonLabel: "Explore",
          },
          {
            title: "Workforce Strategies",
            icon: "/images/reports/introduction/Strategies.svg",
            description:
              "The Proposed Strategies, and other Strategies/Initiatives informing these.",
            tags: [
              "2026 Proposed Workforce Strategy",
              "Update on 2024 Strategies",
              "Update on 2025 Strategies",
              "Existing Industry-Sector Strategies",
              "Federal Government Initiatives",
            ],
            pageType: "workforce_strategies",
            buttonLabel: "Explore",
          },
          {
            title: "Looking Forward",
            icon: "/images/reports/introduction/Summary.svg",
            description:
              "The future lines of inquiry and priorities for the next reports.",
            tags: ["2027 and Beyond"],
            pageType: "looking_forward",
            buttonLabel: "Explore",
          },
        ],
        bottomBanners: [
          {
            title: "About Public Skills Australia",
            description: "Who we are and how we support the sector.",
            pageType: "about",
            icon: "/images/reports/introduction/About.svg",
            buttonLabel: "View",
          },
          {
            title: "Methodology",
            description: "How the insights and strategies were developed.",
            pageType: "methodology",
            icon: "/images/reports/introduction/Methodology.svg",
            buttonLabel: "View",
          },
        ],
      }),
      footnotes: [],
    },

    // 2. About Public Skills Australia
    {
      pageType: "about",
      title: "About Public Skills Australia",
      slug: "about",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "GLOBAL_PSA",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("about", {
        title: "About Public Skills Australia",
        intro:
          "Public Skills Australia is the Jobs and Skills Council (JSC) for the Public Safety and Government industry, comprising Correctional Services, Defence, Federal, State/Territory and Local Government, Fire and Emergency Services and Police industry-sectors.",
        partnerCard: {
          title: "Working in partnership",
          icon: "/images/reports/about/working-in-partnership.svg",
          description:
            "Through its work, Public Skills Australia actively supports employer and employee bodies in these industries and associated volunteer associations. Public Skills Australia works in partnership with the Department of Employment and Workplace Relations (DEWR) and other JSCs to give effect to broader Ministerial and government priorities.",
        },
        cardsHeading: "Public Skills Australia:",
        cards: [
          {
            title: "Workforce Planning (Workforce Insights)",
            icon: "/images/reports/about/Workforce.svg",
            description:
              "Public Skills Australia undertakes data analysis, research and consultation to deepen understandings of contemporary workforce challenges and what can be done to mitigate these challenges.",
          },
          {
            title: "Training Product Development",
            icon: "/images/reports/about/Training.svg",
            description:
              "Public Skills Australia develops quality training products to strengthen the skills and capabilities of Public Safety and Government workforces.",
          },
          {
            title: "Implementation, Promotion and Monitoring",
            icon: "/images/reports/about/Supports.svg",
            description:
              "Public Skills Australia monitors and promotes the implementation of training products to support career pathways for the Public Safety and Government industry-sectors.",
          },
          {
            title: "Industry Stewardship",
            icon: "/images/reports/about/Industry.svg",
            description:
              "Public Skills Australia consults with, advocates for and promotes the needs of the Public Safety and Government industry-sectors.",
          },
        ],
        commitment: {
          title: "Our commitment",
          icon: "/images/reports/about/Commitment.svg",
          description:
            "Public Skills Australia remains committed to encouraging the participation of First Nations people,[[1]] those from culturally and linguistically diverse backgrounds, those living with or experiencing disabilities, women and other gender diverse people and mature people in the Public Safety and Government industry workforces.",
        },
      }),
      footnotes: [
        {
          number: 1,
          sourceName: "Terminology note",
          text: "Please note, First Nations people will be used as preferred terminology inclusive of Aboriginal and Torres Strait Islanders. When citing a data source (such as government strategies or state of the sector reports) the terminology of the data source will be used to maintain accurate data representation.",
        },
      ],
    },

    // 3. Methodology
    {
      pageType: "methodology",
      title: "Methodology",
      slug: "methodology",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "GLOBAL_PSA",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("methodology", {
        title: "Methodology",
        intro:
          "Public Skills Australia's Workforce Insights Reports are developed using a combination of qualitative and quantitative data obtained from primary and secondary sources. This 2026 Correctional Services Report is supported by data obtained through stakeholder consultations and engagements.",
        consultationSteps: [
          "These consultations were used to gain insight into challenges the Correctional Services industry-sector is facing in developing and maintaining a skilled workforce.",
          "The challenges identified through these consultations were thematically analysed to identify shared challenges and trends. Specific to the Correctional Services industry-sector, and in alignment with the tripartite approach for JSCs, consultations were held with employers, employee bodies and Government organisations, both in-person and through online meetings, workshops and presentations.",
          "Following these consultations, Public Skills Australia conducted secondary qualitative and quantitative research to verify the challenges raised. Additional targeted consultations with senior stakeholders were held to further validate workforce challenges and identify related industry insights.",
        ],
        governanceHeading:
          "Drafts were subsequently progressed through Public Skills Australia's governance process that includes:",
        governanceSteps: [
          {
            title: "1 · Correctional Services Subcommittee",
            body: "The Subcommittee is responsible for recommending this report to the Industry Advisory Group (IAG) for endorsement.",
            detail:
              "This recommendation is made on the basis that the Subcommittee is satisfied that sufficient consultation and engagement has been undertaken, and that consultation feedback was appropriately actioned.",
          },
          {
            title: "2 · Industry Advisory Group",
            body: "The IAG is responsible for endorsing this report to the Public Skills Australia Board for approval to be submitted to DEWR.",
            detail:
              "This endorsement is made on the basis that the IAG is satisfied with the Correctional Services Subcommittee's recommendation for endorsement. The IAG further provides its strategic guidance and endorsement if comfortable that the strategic priorities of Public Safety industry-sectors are also captured.",
          },
          {
            title: "3 · Public Skills Australia Board",
            body: "The Public Skills Australia Board (the Board) is responsible to approve the submission of the report to DEWR.",
            detail:
              "This approval is made on the basis that the Board is satisfied that an appropriate development and consultation process was followed and that the report has been progressed in line with the internal governance requirements of Public Skills Australia.",
          },
        ],
        bottomCards: [
          {
            title: "Data sources",
            icon: "/images/reports/methodology/Data-sources-bottom.svg",
            paragraphs: [
              "The Report uses publicly available datasets accessible from Jobs and Skills Australia (JSA), the Australian Bureau of Statistics (ABS), the National Centre for Vocational Education Research (NCVER) and other supporting online sources. Due to the complexity of large-scale workforce data, no single source provides an accurate or complete picture. Therefore, multiple data sources are used to provide the most accurate representation of the workforce as possible, supported by qualitative research (including interviews with stakeholders). This research was bolstered by literature reviews of government reports and documents, online sources, annual reports, departmental documentation, legislation, research articles and relevant Royal Commission Reports.",
              "Qualitative research further included industry engagement undertaken for the Corrections Implementation Report and the Drivers for Recruitment, Attrition and Retention (Corrections) Report 2025. Consistent with the tripartite approach to industry engagement, Public Skills Australia engaged broadly through both consultation and surveys of Registered Training Organisations (RTOs), private and public employers, union representatives and a small number of current learners.",
            ],
          },
          {
            title: "With thanks",
            icon: "/images/reports/methodology/With-thanks.svg",
            paragraphs: [
              "Public Skills Australia thanks the contributors, including industry representatives, its Board and governance group representatives, DEWR and Jobs and Skills Australia (JSA) for sharing their views and data generously, and supporting the development of this Report.",
            ],
          },
        ],
      }),
      footnotes: [],
    },

    // 4. Executive Summary
    {
      pageType: "executive_summary",
      title: "Executive Summary",
      slug: "executive_summary",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("executive_summary", {
        title: "Executive Summary",
        intro:
          "Public Skills Australia's 2026 Correctional Services Workforce Insights Report (the Report) considers the wider operational contexts impacting Public Safety and Government industries. It identifies four drivers of change that will impact workforce planning in the short to medium term aligned with the nine megatrends detailed in previous Workforce Insights Reports that remain relevant to long term workforce trends.",
        flowAssets: [
          "/images/reports/executive-summary/flow-1-workforce.png",
          "/images/reports/executive-summary/flow-2-insights.png",
          "/images/reports/executive-summary/flow-3-strategies.png",
          "/images/reports/executive-summary/flow-4-forward.png",
        ],
        driversBanner: {
          icon: "/images/reports/introduction/Drivers.svg",
          title: "Drivers of Change",
          description:
            "Four drivers of change that will impact workforce planning in the short to medium term aligned with the nine megatrends detailed in previous Workforce Insights Reports that remain relevant to long term workforce trends.",
          buttonLabel: "Present Drivers of Change",
        },
        insightsSectionTitle: "One Theme, Three Insights",
        theme: {
          eyebrow: "Theme 1 - 3 Insights",
          title: "Correctional Industry-Sector Themes",
          overview:
            "This Report also outlines two key challenges impacting the Correctional Services workforce that were identified in the 2025 Correctional Services Workforce Insights Report and the 2024 Correctional Services Workforce Plan – namely, the Correctional Services recruitment pipeline and the implementation of vocational education and training (VET) – as well as the strategies devised to support efforts to address them. These challenges and their related projects focused on Correctional Officer (CO) occupations in custodial settings rather than Community Corrections Officer (CCO) occupations in community settings. Accordingly, the community corrections workforce became the primary focus for this Report.",
          insightsLead:
            "The Report identifies three industry insights relating to the community corrections workforce. These include:",
          insights: rawInsights.map((ins, i) => ({
            eyebrow: `Theme One, Insight ${i === 0 ? "One" : i === 1 ? "Two" : "Three"}`,
            title: ins.lead,
            detail: ins.detail,
          })),
        },
        strategySectionTitle: "2026 Proposed Workforce Strategy",
        strategySectionDesc:
          "The following strategy has been identified to support efforts to address the challenges identified through the above industry insights:",
        strategy: {
          badge: "Strategy 1",
          title:
            "Collaborate with HumanAbility[[2]] to analyse recent updates to the CHC Community Services Training Package to identify contemporary practice that could inform future updates to the Community Corrections specialisations in the officers Certificate III and Certificate IV in Correctional Practice.",
          subtitle:
            "To provide the Correctional Services Subcommittee with an analysis of the suitability of contemporary practices outlined in the CHC Community Services Training Package for potential application to Community Corrections Officer training.",
          workforceInsight: "Community Corrections",
          jscFunction:
            "Training Product Development and Implementation, Promotion and Monitoring",
          objective:
            "To provide the Correctional Services Subcommittee an analysis of contemporary community services practice that could inform the Community Corrections specialisations in the Certificate III and Certificate IV in Correctional Practice.",
          approachIntro:
            "In collaboration with HumanAbility, undertake an analysis of the recent updates to CHC Community Services Training Package addressing the following capability areas to consider contemporary practice in community services and case management and identify whether this may support CCO skills requirements:",
          capabilityAreas: [
            "community services",
            "alcohol and other drugs",
            "behavioural change management",
            "trauma-informed response",
            "training for working with First Nations people",
            "training for dealing with sex offenders",
          ],
          approachOutro:
            "The findings report will be presented to the Correctional Services Subcommittee for further action.",
          deliverable: "Findings Report",
          impact:
            "Support the Correctional Services by providing analysis of contemporary practice in similar capability areas in different industry-sectors.",
          timing: "18-month project",
          stakeholders: [
            "HumanAbility",
            "State and Territory Correctional Services",
            "Private Correctional Service organisations",
            "Public Sector Unions",
            "Enterprise RTOs/RTOs",
          ],
        },
        lookingForward: {
          icon: "/images/reports/executive-summary/flow-4-forward.png",
          title: "2027 and Beyond",
          description:
            "Future lines of inquiry and priorities guiding the 2027 Workforce Insights Reports across Public Safety and Government.",
          buttonLabel: "View 2027 and Beyond",
        },
      }),
      footnotes: [
        {
          number: 2,
          sourceName: "HumanAbility",
          text: "HumanAbility is the Jobs and Skills Council for the Health and Human Services sectors.",
        },
      ],
    },

    // 5. Drivers of Change
    {
      pageType: "drivers_of_change",
      title: "Drivers of Change",
      slug: "drivers_of_change",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "GLOBAL_PSA",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("drivers_of_change", {
        title: "Drivers of Change",
        intro:
          "In 2024, Public Skills Australia identified nine megatrends impacting the Public Safety and Government industry. These megatrends were further considered in the development of the 2025 Workforce Insights Reports.\n\nWhile these megatrends will continue to have longer term implications for workforce planning and development across the Public Safety and Government industry-sectors, the 2026 Workforce Insights Reports have built on these and analysed four key drivers of change that cut across most megatrends.",
        diagramUrl: "/images/reports/drivers-of-change-diagram.png",
        driversHeading: "Four key drivers of change",
        drivers: [
          {
            id: 1,
            number: "DRIVER 1",
            shortTitle:
              "Resilience of organisations to respond to strategic shocks",
            fullTitle:
              "Driver 1 — Resilience of organisations to respond to strategic shocks",
            fullDesc:
              "Organisational resilience is emerging as a critical driver of change across Australia's Public Safety and Government industry-sectors, particularly as agencies confront increasingly frequent and complex strategic shocks. Recent experience with compounding crises (such as increasingly intense bushfires, major cyber attacks and intensifying geopolitical tensions) have exposed structural vulnerabilities and highlighted the need for more adaptive, anticipatory and integrated capabilities. Investment will be required to deepen organisational capabilities that supports system-wide preparedness, robust governance and the ability to maintain critical functions under stress.[[3]]",
          },
          {
            id: 2,
            number: "DRIVER 2",
            shortTitle: "Challenges to workforce productivity",
            fullTitle: "Driver 2 — Challenges to workforce productivity",
            fullDesc:
              "In its Five Pillars of Productivity inquiry reports, the Productivity Commission observed that productivity growth has been slowing globally since the mid-2000s, with Australia experiencing the slowest productivity growth in 60 years. The Productivity Commission identified long-standing pressures that have contributed to the productivity slowdown, including market stagnation, a persistently tight labour market and slower uptake of technological innovations.[[4]] These factors are further exacerbated by emerging challenges linked to the megatrends including an ageing population, technological development, climate change and competition for labour.[[5]]",
          },
          {
            id: 3,
            number: "DRIVER 3",
            shortTitle:
              "Emergence of AI, greater automation and broader digital transformation",
            fullTitle:
              "Driver 3 — Emergence of AI, greater automation and broader digital transformation",
            fullDesc:
              "AI, automation and accelerated digital transformation are powerful drivers of organisational and system-level change in the short term. This is reinforced by a push from the Federal Government for greater adoption of AI and digital initiatives across federal agencies.[[6]] These initiatives signal a shift toward embedding AI into core service delivery, regulatory functions and operational decision making. AI, automation and digital transformation represent an opportunity for significant capability uplift through AI-enabled analytics, automation of high-volume processes and advanced digital platforms that enhance situational awareness, threat detection and emergency response coordination. Conversely, they represent a growing security risk as they are also being leveraged by threat actors to disrupt government services, facilitate foreign interference, enable disinformation, promote false narratives through deepfakes and erode trust in government institutions.[[7]]",
          },
          {
            id: 4,
            number: "DRIVER 4",
            shortTitle: "Workforce inclusivity",
            fullTitle: "Driver 4 — Workforce inclusivity",
            fullDesc:
              "Workforce inclusivity has been a key focus across the labour market. In the Public Safety and Government industry-sectors this is likely to translate into a continued focus on recruiting, retaining and developing employees from diverse cultural, linguistic, gender, disability and neurodivergent backgrounds. As organisations seek to increase workforce participation from these cohorts, they will be required to adapt and change legacy systems and processes to respond to the needs of the modern workforce.",
          },
        ],
        megatrendsHeading: "Nine megatrends",
        megatrendsIntro:
          "Click any megatrend below to view its long-term implications.",
        megatrends: [
          {
            id: "pathways",
            icon: "/images/reports/drivers-of-change/Limitations.svg",
            title: "Limitations in career pathways",
            desc: "Career pathway opportunities for young professionals require further promotion, as potential employees are often unaware of Public Safety and Government career opportunities and pathways.",
          },
          {
            id: "climate",
            icon: "/images/reports/drivers-of-change/Climate.svg",
            title: "Climate change",
            desc: "Climate change impacts emergency preparedness, custodial facility operations and workforce safety across Australia.",
          },
          {
            id: "labour",
            icon: "/images/reports/drivers-of-change/Competition.svg",
            title: "Competition for labour",
            desc: "The industry-sector is competing for labour with the private sector and other parts of the public sector.",
          },
          {
            id: "duties",
            icon: "/images/reports/drivers-of-change/Expansion.svg",
            title: "Expansion of core duties",
            desc: "Employees are increasingly taking on expanded case management, wellbeing and multi-disciplinary duties.",
          },
          {
            id: "diversity",
            icon: "/images/reports/drivers-of-change/Diversity.svg",
            title: "Diversity and inclusion",
            desc: "Equitable gender composition and meaningful participation of First Nations people and diverse cohorts remains an ongoing workforce priority.",
          },
          {
            id: "demographics",
            icon: "/images/reports/drivers-of-change/Demographic.svg",
            title: "Demographic shifts",
            desc: "An ageing workforce can impact institutional knowledge transfer and create emerging skills gaps.",
          },
          {
            id: "tech",
            icon: "/images/reports/drivers-of-change/Technological.svg",
            title: "Technological development",
            desc: "Implementation of new digital and security systems requires ongoing training and capability support.",
          },
          {
            id: "recruitment",
            icon: "/images/reports/drivers-of-change/Recruitment.svg",
            title: "Recruitment and retention",
            desc: "Barriers persist in attracting and retaining custodial and community corrections officers, particularly in regional and remote areas.",
          },
          {
            id: "trust",
            icon: "/images/reports/drivers-of-change/Public.svg",
            title: "Public trust and perceptions",
            desc: "Balancing resourcing constraints with rehabilitation outcomes and community safety shapes public trust and perceptions.",
          },
        ],
        megatrendsClosing:
          "These megatrends were identified in previous Workforce Insights Reports and will continue to have longer term implications for workforce planning and development across the Public Safety and Government industry-sectors.",
      }),
      footnotes: [
        {
          number: 3,
          sourceName: "Australian Government Department of Home Affairs",
          text: "Organisational Resilience: Good Practice Guide, 2024, accessed 25 February 2026.",
        },
        {
          number: 4,
          sourceName: "Productivity Commission",
          text: "Five pillars of productivity inquiries - final reports, 2025, accessed 13 February 2026.",
        },
        {
          number: 5,
          sourceName: "Productivity Commission",
          text: "Five pillars of productivity inquiries, 2025, accessed 25 February 2026.",
        },
        {
          number: 6,
          sourceName:
            "Australian Government Digital Transformation Agency & Department of Finance",
          text: "Policy for the responsible use of AI in government (2025) & National framework for the assurance of artificial intelligence in government (2024), accessed 25 February 2026.",
        },
        {
          number: 7,
          sourceName:
            "Australian Security Intelligence Organisation (ASIO)",
          text: "Director-General's Annual Threat Assessment 2025, accessed 25 February 2026.",
        },
      ],
    },

    // 6. Industry-Sector Overview
    {
      pageType: "industry_overview",
      title: "Correctional Services Industry-Sector Overview",
      slug: "industry_overview",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("industry_overview", {
        title: "Correctional Services Industry-Sector Overview",
        intro:
          "The Correctional Services industry-sector plays a critical role in managing offenders. The workforce spans a broad range of occupations, including COs, who deliver custodial services in corrections facilities, and CCOs, who supervise offenders serving non-custodial sentences or parole in the community. The workforce also includes public servants working inside and outside correctional environments across functions such as administration, education, health, policy and intelligence.",
        heroImage:
          "/images/reports/correctional-services-industry-overview-group-49.svg",
        stats: [
          {
            icon: "landmark",
            value: 7.3,
            prefix: "$",
            suffix: " billion",
            decimals: 1,
            label:
              "net operating expenditure and capital costs for custodial corrections, 2024-25",
          },
          {
            icon: "circle-dollar",
            value: 984,
            prefix: "just under $",
            suffix: " million",
            label:
              "net operating expenditure and capital costs for community corrections, 2024-25",
          },
          {
            icon: "building",
            value: 114,
            label: "custodial facilities across Australia",
          },
          {
            icon: "briefcase",
            value: 46500,
            formatNumber: true,
            label: "total workforce",
          },
        ],
        leadNote:
          "In 2024-25, the net operating expenditure and capital costs for custodial corrections was $7.3 billion and just under $984 million for community corrections.[[8]] Across Australia, there are 114 custodial facilities and a total workforce of 46,500.[[9]] An analysis of the Correctional Services workforce profile identified the following trends:",
        stories: [
          {
            eyebrow: "Trend 1",
            title: "Workforce Growth vs. Demand",
            body: "The Correctional Services industry-sector workforce has grown at an average rate of 4.3 per cent per annum over the past five years.[[10]] Despite overall industry-sector growth, the number of COs has decreased by 13.5 per cent over the same period, declining nationally from approximately 21,500 to 18,600.[[11]] The industry-sector workforce is projected to increase by 6.3 per cent over the next five years, and 11.2 per cent over the next ten years.[[12]] Therefore, the current rate of growth is not keeping pace with the increased number of individuals serving custodial sentences, which has risen by an average of 5.9 per cent.[[13]] Growth in custodial sentences may generate downstream demand for CCOs as persons in custody transition to parole.",
            metrics: [
              "+4.3% p.a. workforce growth",
              "-13.5% COs",
              "+5.9% custodial sentences",
            ],
            href: "industry_profile",
            buttonLabel: "Open Supporting Data",
          },
          {
            eyebrow: "Trend 2",
            title: "Demand for Community Corrections",
            body: "The number of individuals serving a community corrections order has increased, rising by 3.9 per cent since 2020, growing on average 1.5 per cent per year.[[14]] Recidivism rates tend to be lower for adults completing community orders (15.4 per cent returning to community corrections within two years) compared to persons in custody released from correctional facilities (44.5 per cent returning to correctional facilities within two years).[[15]] At the same time, the ratio of individuals serving community corrections orders per CCOs has decreased from 16.5 in 2015-16 to 15.4 in 2024-25.[[16]]",
            metrics: [
              "+3.9% since 2020",
              "15.4% vs 44.5% return within two years",
              "Ratio 16.5 → 15.4",
            ],
            href: "industry_profile_community",
            buttonLabel: "Open Supporting Data",
          },
        ],
      }),
      footnotes: [
        {
          number: 8,
          sourceName: "Productivity Commission & Jobs and Skills Australia",
          text: "Correctional facilities data from Productivity Commission 2026, Report on Government Services, Corrective Services Table 8A.1.; workforce data from Jobs and Skills Australia, ATLAS Pro JSC Downloads, August 2025, downloaded 2 February 2026.",
        },
        {
          number: 9,
          sourceName: "Productivity Commission",
          text: "2026 Report on Government Services, Corrective Services Table 8A.3.",
        },
        {
          number: 10,
          sourceName: "Jobs and Skills Australia",
          text: "ATLAS Pro JSC Downloads, November 2025, downloaded 23 March 2026.",
        },
        {
          number: 11,
          sourceName: "Jobs and Skills Australia",
          text: "ATLAS Pro JSC Downloads, November 2025, downloaded 23 March 2026.",
        },
        {
          number: 12,
          sourceName: "Jobs and Skills Australia",
          text: "ATLAS Pro JSC Downloads, August 2025, downloaded 2 February 2026.",
        },
        {
          number: 13,
          sourceName: "Productivity Commission",
          text: "2026 Report on Government Services, Corrective Services Table 8A.3. Data comparison for individuals in corrections is 2023-4 to 2024-5.",
        },
        {
          number: 14,
          sourceName: "Productivity Commission",
          text: "2026 Report on Government Services, Corrective Services Table 8A.6.",
        },
        {
          number: 15,
          sourceName: "Productivity Commission",
          text: "2026 Report on Government Services - Table C Justice Services, accessed 5 March 2026.",
        },
        {
          number: 16,
          sourceName: "Productivity Commission",
          text: "2026 Report on Government Services, Corrective Services Table 8A.3. This group has not been included in the rate of growth for the custodial population.",
        },
      ],
    },

    // 7. State & Territory (legacy route alias re-themed to Indigo)
    {
      pageType: "state_territory",
      title: "State and Territory Workforce Profile",
      slug: "state_territory",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("state_territory", {
        title: "State and Territory Workforce Profile",
        intro:
          "Jurisdictional breakdown of correctional services workforce headcount, custodial facilities, and 2024–25 operating expenditure across Australia.",
        jurisdictions: [
          { code: "ACT", name: "Australian Capital Territory", employees: "568", facilities: 2, expenditure: "$113m" },
          { code: "NSW", name: "New South Wales", employees: "10,610", facilities: 47, expenditure: "$1.83b" },
          { code: "NT", name: "Northern Territory", employees: "1,443", facilities: 5, expenditure: "$254m" },
          { code: "QLD", name: "Queensland", employees: "8,114", facilities: 14, expenditure: "$1.37b" },
          { code: "SA", name: "South Australia", employees: "2,067", facilities: 9, expenditure: "$360m" },
          { code: "TAS", name: "Tasmania", employees: "767", facilities: 5, expenditure: "$168m" },
          { code: "VIC", name: "Victoria", employees: "4,419", facilities: 15, expenditure: "$1.3b" },
          { code: "WA", name: "Western Australia", employees: "3,314", facilities: 17, expenditure: "$982m" },
        ],
      }),
      footnotes: [
        {
          number: 1,
          sourceName: "State/Territory Correctional Services Annual Reports",
          text: "Correctional Services Employment Headcount by Jurisdiction (2025) across ACT, QLD, NSW, NT, SA, TAS, VIC and WA.",
        },
        {
          number: 2,
          sourceName: "Productivity Commission ROGS 2026",
          text: "Custodial Facilities (at 30 June 2025), Table 8A.3; Operating Expenditure 2024–25FY, Table 8A.2.",
        },
      ],
    },

    // 8. Data Story 1 (industry_profile)
    {
      pageType: "industry_profile",
      title: "Workforce Growth vs. Demand",
      slug: "industry_profile",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("data_story", {
        eyebrow: "Data Story 1",
        title: "Workforce Growth vs. Demand",
        frameSize: "compact",
        charts: [
          {
            kind: "grouped_bar",
            title:
              "Correctional Services and Correctional Officer – Employment Projected Growth ('000)",
            axis: "Y axis: Employment Projected Growth ('000), 0–60.0",
            max: 60,
            tickStep: 10,
            axisLabel: "Employment ('000)",
            decimals: 1,
            series: [
              { label: "Correctional Officers", color: "#9DA8D0" },
              { label: "Correctional Services", color: "#424996" },
            ],
            groups: [
              { label: "May 2025 ('000)", detail: "Baseline", values: [18.6, 43.8] },
              { label: "May 2030 ('000)", detail: "Projected", values: [19.5, 46.6] },
              { label: "May 2035 ('000)", detail: "Projected", values: [20.3, 48.7] },
            ],
            source:
              "Source: Jobs and Skills Australia 2026, Employment 10 year projections by JSCs and JSC sub-sectors ('000)",
          },
          {
            kind: "grouped_bar",
            title:
              "Persons in Custody and Serving Community Corrections Orders",
            axis: "Y axis: Population, 0–90,000",
            max: 90000,
            tickStep: 10000,
            axisLabel: "Population",
            decimals: 0,
            series: [
              { label: "Community Corrections", color: "#9DA8D0" },
              { label: "Custodial Corrections", color: "#424996" },
            ],
            groups: [
              { label: "Dec 2022", values: [78927, 41029] },
              { label: "Dec 2023", values: [80171, 42274] },
              { label: "Dec 2024", values: [82626, 44262] },
              { label: "Dec 2025", values: [81697, 47379] },
            ],
            source:
              "Source: Australian Bureau of Statistics 2026, Corrective Services, Australia December Quarter 2025, Table 1",
          },
          {
            kind: "horizontal_bar",
            title:
              "Correctional Services Employment Headcount by Jurisdiction (2025)",
            max: 12000,
            ticks: [0, 2000, 4000, 6000, 8000, 10000, 12000],
            yAxisLabel: "Jurisdiction",
            barColor: "#9DA8D0",
            rows: [
              { label: "ACT", value: 568 },
              { label: "QLD", value: 8114 },
              { label: "NSW", value: 10610 },
              { label: "NT", value: 1443 },
              { label: "SA", value: 2067 },
              { label: "TAS", value: 767 },
              { label: "VIC", value: 4419 },
              { label: "WA", value: 3314 },
            ],
            source:
              "Source: State/Territory Correctional Services annual reports [[17]]",
            note: "Note: Variations in workforce reporting practices across jurisdictions may affect comparability and figures should be considered indicative.",
          },
        ],
      }),
      footnotes: [
        {
          number: 17,
          sourceName: "State/Territory Correctional Services Annual Reports",
          text: "See the following annual reports of State/Territory Correctional Services and Departments of Justice, Australian Capital Territory, Queensland, New South Wales, Northern Territory, South Australia, Tasmania, Victoria and Western Australia.",
        },
      ],
    },

    // 9. Data Story 2 (industry_profile_community)
    {
      pageType: "industry_profile_community",
      title: "Demand for Community Corrections",
      slug: "industry_profile_community",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("data_story", {
        eyebrow: "Data Story 2",
        title: "Demand for Community Corrections",
        frameSize: "wide",
        charts: [
          {
            kind: "line",
            title: "Community Corrections Offender-to-Staff Ratio – Australia",
            axis: "Y axis: Ratio, 14.5–17.0",
            yMin: 14.5,
            yMax: 17.0,
            yTicks: [17, 16.5, 16, 15.5, 15, 14.5],
            strokeColor: "#9DA8D0",
            decimals: 1,
            pointBelowIndices: [2, 5, 6, 7, 8],
            points: [
              { label: "2015-16", value: 16.5 },
              { label: "2016-17", value: 16.7 },
              { label: "2017-18", value: 15.3 },
              { label: "2018-19", value: 16.4 },
              { label: "2019-20", value: 16.9 },
              { label: "2020-21", value: 15.6 },
              { label: "2021-22", value: 15.9 },
              { label: "2023-24", value: 15.6 },
              { label: "2024-25", value: 15.4 },
            ],
            source:
              "Source: Productivity Commission 2026, Report on Government Services 2026 Justice Part C – 8 Corrective Services, Table 8A.9",
          },
          {
            kind: "tile_grid",
            title:
              "Community Corrections Offender-to-Staff Ratio – by Jurisdiction",
            tiles: [
              { name: "NT", value: 9.7 },
              { name: "QLD", value: 18.4 },
              { name: "WA", value: 13 },
              { name: "SA", value: 31.1 },
              { name: "NSW", value: 18.4 },
              { name: "ACT", value: 6.4 },
              { name: "VIC", value: 7.3 },
              { name: "TAS", value: 16 },
            ],
            source:
              "Source: Productivity Commission 2026, Report on Government Services 2026 Justice Part C – 8 Corrective Services, Table 8A.9",
          },
          {
            kind: "horizontal_bar",
            title: "Community Corrections Orders by Type",
            axis: "X axis: 0–80,000 · rows by financial year",
            max: 80000,
            ticks: [
              0, 10000, 20000, 30000, 40000, 50000, 60000, 70000, 80000,
            ],
            series: [
              { label: "Post-sentence", color: "#788EDE" },
              { label: "Supervision", color: "#9DA8D0" },
              { label: "Reparation", color: "#6869A7" },
              { label: "Restricted movement", color: "#424996" },
            ],
            rows: [
              { label: "2024-2025", values: [521, 74888, 12771, 1993] },
              { label: "2023-2024", values: [470, 74359, 12827, 1774] },
              { label: "2022-2023", values: [448, 73190, 12320, 1710] },
              { label: "2021-2022", values: [469, 73506, 12671, 1728] },
            ],
            source:
              "Source: Productivity Commission 2026, Report on Government Services 2026 Justice Part C – 8 Corrective Services, Table 8A.9",
          },
        ],
      }),
      footnotes: [],
    },

    // 10. Industry Profile Presentation (8 Tabs)
    {
      pageType: "industry_profile_presentation",
      title: "Industry Profile",
      slug: "industry_profile_presentation",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("industry_profile_presentation", {
        eyebrow: "Correctional Services · Industry Overview",
        title: "Industry Profile",
        subtitle: "Select a chart to open it in a large presentation view.",
        tabs: [
          {
            kind: "horizontal_bar",
            title: "Corrections Prisons Officers Workforce by Age",
            axis: "Y axis: Percentage of Total Workforce, 0–30%",
            max: 30,
            ticks: [0, 5, 10, 15, 20, 25, 30],
            valueSuffix: "%",
            decimals: 1,
            barColor: "#424996",
            rows: rawAges,
            source:
              "Source: Jobs and Skills Australia 2025, Occupation – Demographic data (table)",
          },
          {
            kind: "facilities_map",
            title: "Correctional Custodial Facilities, Number (at 30 June 2025)",
            defaultSelected: "ACT",
            jurisdictions: rawJurisdictions.map((j) => ({
              code: j.code,
              name: j.name,
              employees: j.employees,
              government: j.government,
              privateCount: j.private,
              transition: j.transition,
              court: j.court,
              total: j.total,
            })),
            source:
              "Source: Productivity Commission Report on Government Services, Justice Part C – 8 Corrective Services, Table 8A.3",
          },
          {
            kind: "horizontal_bar",
            title:
              "Workforce Characteristics – Custodial Settings and Community Corrections [[18]]",
            axis: "Y axis: Percentage of Total Workforce, 0–80%",
            max: 80,
            ticks: [0, 20, 40, 60, 80],
            valueSuffix: "%",
            decimals: 0,
            series: [
              { label: "Custodial Settings", color: "#424996" },
              { label: "Community Corrections", color: "#9DA8D0" },
            ],
            rows: rawChars.map((c) => ({
              label: c.label,
              values: [c.custodial, c.community],
            })),
            source:
              "Source: Jobs and Skills Australia, Atlas Pro Overview – Correctional Services, 2025; Jobs and Skills Australia, Occupation and Industry Profiles – Occupations, 2025; Australian Bureau of Statistics.",
          },
          {
            kind: "horizontal_bar",
            title: "Correctional Services Training Package Enrolments",
            max: 6000,
            ticks: [0, 1000, 2000, 3000, 4000, 5000, 6000],
            decimals: 0,
            series: rawEnrolments.map((e) => ({
              label: e.qualification,
              color: e.color,
            })),
            extraLegendItems: [
              {
                label: "CSC20115 – Cert. II in Justice Services",
                color: "#D5D7D6",
              },
            ],
            rows: [2024, 2023, 2022, 2021, 2020, 2019].map((yr, yrIdx) => ({
              label: String(yr),
              values: rawEnrolments.map((e) => e.values[5 - yrIdx]),
            })),
            source:
              "Source: NCVER 2025, Total VET students and courses 2024: program enrolments; Total, Training Package, CSC Correctional Services, Program Name [data set].",
          },
          {
            kind: "line",
            title:
              "Average Daily Imprisonment Rate (per 100,000 adult population) – Australia",
            axis: "Y-axis: imprisonment rate (per 100,000 adult population), 2024–2025",
            yMin: 200,
            yMax: 220,
            yTicks: [220, 218, 216, 214, 212, 210, 208, 206, 204, 202, 200],
            yAxisLabel: "Imprisonment rate (per 100,000 adult population)",
            strokeColor: "#424996",
            decimals: 1,
            pointBelowIndices: [0, 3],
            points: rawAusImp,
            source:
              "Source: Australian Bureau of Statistics, Corrective Services Australia – December quarter 2025, Table 3.",
          },
          {
            kind: "wide_grouped_bar",
            title: "Prison Capacity Utilisation by State and Territory",
            subtitle: "Prison capacity utilisation · All prisons · Percentage",
            yAxisLabel: "Percentage",
            yMax: 100,
            yTicks: [100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0],
            valueSuffix: "%",
            decimals: 1,
            defaultPrompt:
              "Hover over or focus a bar to view its exact percentage.",
            series: [
              { label: "2022–23", color: "#424996" },
              { label: "2023–24", color: "#E0E4F1" },
              { label: "2024–25", color: "#AFB8DC" },
            ],
            groups: prisonCapacity.map((p) => ({
              label: p.jurisdiction,
              values: [...p.values],
            })),
            source:
              "Source: Productivity Commission 2026, Report on Government Services, Justice Part C – 8 Corrective Services, Table 8A.15, All prisons. Underlying source: State and territory governments (unpublished).",
          },
          {
            kind: "wide_grouped_bar",
            title:
              "Average Daily Imprisonment Rate (per 100,000 adult population) – State and Territory",
            subtitle:
              "Average daily imprisonment rate per 100,000 adult population",
            yAxisLabel: "Rate per 100,000 adults",
            yMax: 1600,
            yTicks: [1600, 1400, 1200, 1000, 800, 600, 400, 200, 0],
            valueSuffix: "per 100,000 adults",
            decimals: 1,
            defaultPrompt:
              "Hover over or focus a bar to view its exact rate.",
            series: [
              { label: "December 2024", color: "#424996" },
              { label: "March 2025", color: "#AEB6D7" },
              { label: "June 2025", color: "#33439D" },
              { label: "September 2025", color: "#D6DBEC" },
              { label: "December 2025", color: "#8797C9" },
            ],
            groups: imprisonmentRatesByState.map((r) => ({
              label: r.jurisdiction,
              values: [...r.values],
            })),
            sourceUrl:
              "https://www.abs.gov.au/statistics/people/crime-and-justice/corrective-services-australia/dec-quarter-2025",
            sourceLabel:
              "Australian Bureau of Statistics, Corrective Services, Australia, December quarter 2025, Table 3",
            source:
              "Persons, including sex other or unknown; rates based on Estimated Resident Population.",
          },
          {
            kind: "expenditure_map",
            title:
              "Real Net Prisons and Community Corrections Operating Expenditure 2024–25FY",
            highlightMetric: "$6.38 billion",
            nationalTotalLabel: "Australia",
            nationalTotalValue: "$6.38 billion",
            items: rawExpenditure,
            source:
              "Source: Productivity Commission 2026, Report on Government Services, Justice Part C – 8 Corrective Services, Table 8A.2.",
          },
        ],
      }),
      footnotes: [
        {
          number: 18,
          sourceName: "Jobs and Skills Australia & ABS",
          text: "Data for the Community Corrections workforce – female and part time employment is from Jobs and Skills Australia Occupation profile 2025 based on ANZSCO classification 411714 Parole and Probation Officers. First Nations and workforce living outside capital cities data is from ABS Table Builder using ABS 2021 Census dataset.",
        },
      ],
    },

    // 11. Community Corrections Introduction (workforce_insights)
    {
      pageType: "workforce_insights",
      title: "Community Corrections Introduction",
      slug: "workforce_insights",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("workforce_insights_intro", {
        title: "Community Corrections Introduction",
        heroImage: "/images/reports/workforce-insights.png",
        paragraphs: [
          "Recent trends across Australia's Correctional Services industry-sector underscore the growing importance of community-based supervision and the workforce required to deliver it. While previous Workforce Insights Reports focused primarily on the custodial setting, this report focuses on community corrections roles which form an increasingly critical component of the criminal justice system.",
          "The numbers of persons serving community corrections orders has continued to rise in recent years with community corrections orders representing the largest category of correctional supervision nationally. Further, the offender-to-staff ratio remains substantially high across all jurisdictions, emphasising the workload carried by CCOs. Projected growth in the Correctional Services workforce, alongside substantial public investment in the industry-sector across states and territories further emphasises the need to better understand the workforce capabilities required to support community corrections.",
        ],
        cardGroups: [
          {
            heading: "Two challenges",
            intro:
              "Public Skills Australia's 2024 Correctional Services Workforce Plan and the 2025 Correctional Services Workforce Insights Report identified two key challenges impacting the Correctional Services workforce:",
            cards: [
              {
                label: "Challenge 1",
                title: "Recruitment pipeline",
                body: "Correctional Services organisations face a range of perception-based challenges impacting workforce recruitment alongside key drivers resulting in high attrition rates including support structures for new prison officers, increased workload and career pathway limitations.",
              },
              {
                label: "Challenge 2",
                title: "Implementation of VET training",
                body: "Challenges have been identified with the implementation of the Certificate III in Correctional Practice, the entry level qualification for the Correctional Services industry-sector.",
              },
            ],
          },
          {
            heading: "Two 2025 projects",
            intro:
              "To support the industry-sector to address these challenges, Public Skills Australia completed two projects in 2025 to provide deeper insights into their causes and potential mitigation strategies. These included:",
            cards: [
              {
                label: "2025 Project 1",
                title:
                  "Drivers for Recruitment, Attrition and Retention (Corrections)",
                body: "The Drivers for Recruitment, Attrition and Retention (Corrections) Report 2025 examined public perceptions of working in the Correctional Services industry-sector and their impact on recruitment, attrition and retention. It identified five findings that will be considered by the Corrective Services Administrators' Council (CSAC) in 2026. Further information about this Report can be found in the Workforce Insights: Update on 2025 Strategies section (and in the attachments to this Report).",
              },
              {
                label: "2025 Project 2",
                title: "Implementation Report",
                body: "The Corrections Implementation Report 2025 (Implementation Report) focused on the skills maintenance and training challenges in relation to the implementation of the Certificate III in Correctional Practice. Public Skills Australia undertook a research and analysis project regarding the use of the qualification and made three recommendations. Further information about this Report can be found in the Workforce Insights: Update on 2025 Strategies section.",
              },
            ],
            closing:
              "These projects focused on CO occupations in custodial settings rather than CCO occupations. Subsequently, the community corrections workforce became the primary focus for this Report. Stakeholder insights from the 2025 engagements, aided by further research, broadly identified that while CCO training is supported by the entry-level qualifications (*Certificate III and IV in Correctional Practice*), challenges remain with their implementation and delivery. This is being experienced and viewed in different ways by the industry-sector, with some reporting that the challenge was directly related to the qualifications and others reporting that it was related to how the qualifications are contextualised when implemented for training delivery. Both these perspectives will be considered to ensure that any mitigating strategies lead to the shared outcome sought by stakeholders.",
          },
        ],
        sourcesNote:
          "Public Skills Australia, 2026 Correctional Services Workforce Insights Report, pp. 23–24. The challenge summary refers to Public Skills Australia's 2024 Correctional Services Workforce Plan and 2025 Correctional Services Workforce Insights Report.",
      }),
      footnotes: [],
    },

    // 12. Workforce Insights Overview (workforce_insights_2026)
    {
      pageType: "workforce_insights_2026",
      title: "Workforce Insights",
      slug: "workforce_insights_2026",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("workforce_insights_overview", {
        title: "Workforce Insights",
        intro:
          "This Report identifies the following theme and three insights relating to Correctional Services. Select any insight to open its detail page.",
        heroImage: "/images/reports/correctional-workforce-insights-frame-436.svg",
        themeEyebrow: "Theme 1 · 3 insights",
        themeTitle: "Certificate III and IV in Correctional Practice",
        themeOverview:
          "This Report also outlines two key challenges impacting the Correctional Services workforce that were identified in the 2025 Correctional Services Workforce Insights Report and the 2024 Correctional Services Workforce Plan – namely, the Correctional Services recruitment pipeline and the implementation of vocational education and training (VET) – as well as the strategies devised to support efforts to address them. These challenges and their related projects focused on Correctional Officer (CO) occupations in custodial settings rather than Community Corrections Officer (CCO) occupations in community settings. Accordingly, the community corrections workforce became the primary focus for this Report.",
        insights: rawInsights.map((ins, i) => ({
          eyebrow: `Theme One, Insight ${i === 0 ? "One" : i === 1 ? "Two" : "Three"}`,
          summary: `${ins.lead} ${ins.detail}`,
          targetPageType:
            i === 0
              ? "workforce_insights_skills_capabilities"
              : i === 1
                ? "workforce_insights_specialisations"
                : "workforce_insights_career_pathways",
        })),
        challengesHeading:
          "CSC Correctional Services Training Package — challenges",
        challengesIntro:
          "Stakeholders generally supported all specialisations in both the Certificate III and IV in Correctional Practice; however, the following challenges were identified:",
        challengesBullets: [
          "The Certificate III in Correctional Practice does not fully reflect the complexity of community corrections roles.",
          "Certificates III and IV in Correctional Practice do not include emerging capability requirements such as trauma-informed practice, domestic and family violence, sex offenders in the community and mental health (including suicidal ideation).[[23]] As a result, some jurisdictions are utilising non-accredited training to bolster the VET qualifications.",
          "Delivery of Certificates III and IV in Correctional Practice was identified by RTOs as challenging to contextualise for community corrections settings.",
        ],
      }),
      footnotes: [
        {
          number: 23,
          sourceName: "Public Skills Australia 2025",
          text: "Corrections Implementation Report, unpublished.",
        },
      ],
    },

    // 13. Insight 1
    {
      pageType: "workforce_insights_skills_capabilities",
      title: "Theme 1 – Insight 1: Skills & Capabilities",
      slug: "workforce_insights_skills_capabilities",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("insight_detail", {
        insightNumber: 1,
        eyebrow: "Theme One, Insight One",
        title: rawInsights[0].lead,
        bands: [
          {
            kind: "role_overview",
            heading: "The Role of a Community Corrections Officer (CCO)",
            paragraphs: [
              "The role of CCOs is to assess and manage risk, monitor compliance with legal conditions (such as bail, parole and sentencing requirements) and respond to breaches of such conditions. CCOs provide case management and risk assessment of people who are serving a sentence (custodial and non-custodial) and assist in the transition and reintegration of offenders from custodial settings back into the community. They support behavioural change and seek to reduce the likelihood of reoffending.",
              "Through research and consultation, Public Skills Australia identified several distinct challenges that have implications for the workforce and training specific to CCOs across jurisdictions within the Correctional Services industry-sector.",
            ],
          },
          {
            kind: "card_with_callout",
            heading:
              "A. Entry Level Training and Specialisations for Community Corrections Officers",
            paragraphs: [
              "Stakeholders noted challenges in accessing appropriate skills specialisations through the Certificate III in Correctional Practice for CCOs. These skills are captured in Adult and Youth Community Specialisations across both Certificate III and Certificate IV. However, consultations and data verified that organisations are electing to train CCOs through the Certificate IV in Correctional Practice rather than the Certificate III (due to specialisation units of competency in the Certificate III not providing the sufficient complex knowledge required for the role). In some jurisdictions, stakeholders reported that the skills possessed by CCOs are also becoming increasingly valued in the custodial environment for COs.[[19]]",
            ],
            callout:
              "Community corrections roles require dynamic skills and are focused on rehabilitation and reintegration back into a community. This means that CCOs require the capability to support the reduction of recidivism and enable rehabilitation.",
          },
          {
            kind: "full_card",
            heading: "B. Career progression-related training",
            paragraphs: [
              "Career progression for CCOs and challenges in accompanying training was also highlighted as a significant challenge. As CCOs advance through the different government grades (or salary bands), with each level bringing greater complexity and responsibilities within their roles, stakeholders indicated that this progression often did not correspond with accredited skills development.",
              "Consequently, most CCOs undertook further non-accredited training to augment their skill base in line with the increasing demands of their work duties. For management training especially, CCOs (and managers in the custodial systems) frequently returned to VET training to gain the necessary managerial qualifications at a higher Australian Qualification Framework (AQF) level in the Correctional Services Training Package.[[20]]",
            ],
          },
          {
            kind: "card_with_callout",
            heading: "C. In-sector transition",
            paragraphs: [
              "Consultation with the Correctional Services industry-sector revealed that while transitions from community corrections to custodial roles were relatively uncommon, there were successful examples of COs transitioning to community corrections roles. Stakeholders reported anecdotal examples of employees shifting from CO roles to CCO positions, often after injury and as part of support for employee return-to-work plans.",
              "COs who move into community corrections bring valuable experience in managing offenders within the custodial environment, and this background is viewed as a strong foundation for case management roles. However, this potential pipeline from CO to CCO roles is often constrained by the recruitment requirement for higher education qualifications, which may impact the eligibility for COs to apply.",
            ],
            callout:
              "The CCO role is comparatively complex, often requiring an understanding of advanced concepts such as behavioural change, acceptance and commitment theory, trauma-informed response, alcohol and other drug treatments and training for dealing with sex offenders. As such, it is seen as more specialised than what the current Certificate III in Correctional Practice offers. Several jurisdictions reported that they only offered Certificate IV level training for CCO roles.",
          },
          {
            kind: "full_card",
            heading: "D. Regional recruitment",
            paragraphs: [
              "Alongside training challenges are a shortage of CCOs in regional and rural areas. Stakeholders have reported challenges in formulating job packages to attract recruitment outside metropolitan areas, especially given that regional locations vary in their appeal to potential recruits. Moreover, community correctional work in such areas often involves long-distance travel to remote districts, which makes it harder to attract potential recruits.",
              "These distinctive characteristics of community corrections work underscores the need for workforce planning and qualification design that recognises the context-specific capability requirements across the corrections system from the custodial to community levels in regional settings.",
            ],
          },
        ],
      }),
      footnotes: [
        {
          number: 19,
          sourceName: "Victorian Government",
          text: "Correctional Practice Framework, 2024. The refreshed framework better aligns with the work of community and custodial corrections following the 2023 Cultural Review into Adult Custodial Practices.",
        },
        {
          number: 20,
          sourceName: "Correctional Services Training Package",
          text: "Including the Diploma of Correctional Administration and the Advanced Diploma of Correctional Management.",
        },
      ],
    },

    // 14. Insight 2
    {
      pageType: "workforce_insights_specialisations",
      title: "Theme 1 – Insight 2: Use of Specialisations",
      slug: "workforce_insights_specialisations",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("insight_detail", {
        insightNumber: 2,
        eyebrow: "Theme One, Insight Two",
        title: rawInsights[1].lead,
        detail: rawInsights[1].detail,
        bands: [
          {
            kind: "full_card",
            neutralHeading: true,
            heading: "Certificate III and IV in Correctional Practice",
            paragraphs: [
              "For the 2026 Workforce Insights Report, Public Skills Australia sought to explore and better understand the evidence gaps around the CCO workforce and the training available for these occupations. To better understand the challenges for CCOs, the interrelationship between the Certificate III and IV in Correctional Practice was explored, as well as current training and recruitment practices in different jurisdictions (including the acceptance of higher education degrees). The Certificate III and IV in Correctional Practice are qualifications in the CSC Correctional Services Training Package designed as entry level requirements for both COs and CCOs. The two tables below highlight the specialisations relevant to CCOs.",
            ],
          },
          {
            kind: "specialisation_panels",
            panels: [
              {
                title: "Certificate III specialisations",
                accent: "#9DA8D0",
                items: [
                  "Adult Custodial specialisation",
                  "Adult Community specialisation",
                  "Youth Custodial specialisation",
                  "Youth Community specialisation",
                ],
                chartTitle: "Certificate III in Correctional Practice",
                chartAxis: "Y axis: Enrolments vs Completions, 0–6,000",
                max: 6000,
                tickStep: 1000,
                series: [
                  { label: "Enrolments", color: "#596990" },
                  { label: "Completions", color: "#12224F" },
                ],
                groups: rawCertThree.map(([yr, enr, comp]) => ({
                  label: yr,
                  values: [enr, comp],
                })),
                source:
                  "Source: NCVER 2025, Total VET students and courses 2024 [[22]]",
              },
              {
                title: "Certificate IV specialisations",
                accent: "#424996",
                items: [
                  "Case Management specialisation",
                  "Community specialisation",
                  "Emergency Response specialisation",
                  "Supervision specialisation",
                  "Health and Safety electives",
                  "Dog Handling electives",
                  "General electives",
                ],
                chartTitle: "Certificate IV in Correctional Practice",
                chartAxis: "Y axis: Enrolments vs Completions, 0–1,800",
                max: 1800,
                tickStep: 300,
                series: [
                  { label: "Enrolments", color: "#596990" },
                  { label: "Completions", color: "#12224F" },
                ],
                groups: rawCertFour.map(([yr, enr, comp]) => ({
                  label: yr,
                  values: [enr, comp],
                })),
                source:
                  "Source: NCVER 2025, Total VET students and courses 2024 [[22]]",
              },
            ],
          },
        ],
      }),
      footnotes: [
        {
          number: 22,
          sourceName: "NCVER 2025",
          text: "Graph data based on NCVER, Total VET students and courses: VOCSTATS, [data set], NCVER, 2025, accessed 23 March 2026.",
        },
      ],
    },

    // 15. Insight 3
    {
      pageType: "workforce_insights_career_pathways",
      title: "Theme 1 – Insight 3: Career Pathways",
      slug: "workforce_insights_career_pathways",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("insight_detail", {
        insightNumber: 3,
        eyebrow: "Theme One, Insight Three",
        title: rawInsights[2].lead,
        detail: rawInsights[2].detail,
        bands: [
          {
            kind: "section_heading",
            heading: "Enrolment and Completion Rates",
          },
          {
            kind: "kpi_strip",
            metrics: [
              {
                label: "Certificate III",
                value: "≈160",
                detail:
                  "enrolments in units of competency unique to community corrections specialisations [[21]]",
              },
              {
                label: "Certificate IV",
                value: "≈300",
                detail:
                  "enrolments in units of competency for the community corrections specialisations [[21]]",
              },
              {
                label: "2024",
                value: "4,234",
                detail:
                  "more enrolments in the Certificate III compared to the Certificate IV [[22]]",
              },
            ],
          },
          {
            kind: "card_with_callout",
            heading: "",
            paragraphs: [
              "Stakeholders noted that some organisations were electing to train CCOs through the Certificate IV in Correctional Practice rather than the Certificate III in Correctional Practice. Enrolments in units of competency for the Certificate III unique to community corrections specialisations are estimated at approximately 160, whereas enrolments in units of competency for the Certificate IV community corrections specialisations are substantially higher at approximately 300.[[21]] This is despite, as the graphs indicate, 4,234 more enrolments in the Certificate III compared to the Certificate IV in 2024.[[22]] Proportionally, significantly more people are enrolling in these specialisations in the Certificate IV compared to the Certificate III.",
            ],
            ctaLabel:
              "View the Certificate III and IV enrolment and completion charts",
            ctaTarget: "workforce_insights_specialisations",
            afterParagraphs: [
              "Low enrolments and completions in the community corrections specialisations are further compounded by some jurisdictions indicating that they also accept a relevant higher education degree in social sciences. In some jurisdictions, such qualifications are a condition of employment, while in others they are considered highly desirable but not required as a condition for employment.",
            ],
            callout: `${rawInsights[1].lead} ${rawInsights[1].detail}`,
          },
        ],
      }),
      footnotes: [
        {
          number: 21,
          sourceName: "National Centre for Vocational Education Research (NCVER)",
          text: "Total VET students and courses: VOCSTATS, [data set], NCVER, 2025, accessed 23 March 2026. These numbers are rough estimates, with Public Skills Australia using the lower enrolment figure to differentiate between units of competency only included in the specialisations.",
        },
        {
          number: 22,
          sourceName: "NCVER 2025",
          text: "Graph data based on NCVER, Total VET students and courses: VOCSTATS, [data set], NCVER, 2025, accessed 23 March 2026.",
        },
      ],
    },

    // 16. Legacy alias workforce_insights_detail (clean CS Indigo overview)
    {
      pageType: "workforce_insights_detail",
      title: "Workforce Insights",
      slug: "workforce_insights_detail",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("workforce_insights_overview", {
        title: "Workforce Insights",
        intro:
          "Explore the Correctional Practice theme and supporting insights in detail.",
        heroImage: "/images/reports/correctional-workforce-insights-frame-436.svg",
        themeEyebrow: "Theme 1 · 3 insights",
        themeTitle: "Certificate III and IV in Correctional Practice",
        themeOverview:
          "Public Skills Australia analysed the Certificate III and IV in Correctional Practice specialisations and community corrections pathways across jurisdictions.",
        insights: rawInsights.map((ins, i) => ({
          eyebrow: `Theme One, Insight ${i === 0 ? "One" : i === 1 ? "Two" : "Three"}`,
          summary: `${ins.lead} ${ins.detail}`,
          targetPageType:
            i === 0
              ? "workforce_insights_skills_capabilities"
              : i === 1
                ? "workforce_insights_specialisations"
                : "workforce_insights_career_pathways",
        })),
        challengesHeading:
          "CSC Correctional Services Training Package — challenges",
        challengesIntro:
          "Stakeholders generally supported all specialisations in both the Certificate III and IV in Correctional Practice; however, the following challenges were identified:",
        challengesBullets: [
          "The Certificate III in Correctional Practice does not fully reflect the complexity of community corrections roles.",
          "Certificates III and IV in Correctional Practice do not include emerging capability requirements such as trauma-informed practice, domestic and family violence, sex offenders in the community and mental health (including suicidal ideation).[[23]]",
          "Delivery of Certificates III and IV in Correctional Practice was identified by RTOs as challenging to contextualise for community corrections settings.",
        ],
      }),
      footnotes: [
        {
          number: 23,
          sourceName: "Public Skills Australia 2025",
          text: "Corrections Implementation Report, unpublished.",
        },
      ],
    },

    // 17. 2026 Proposed Workforce Strategy
    {
      pageType: "workforce_strategies",
      title: "2026 Proposed Correctional Services Workforce Strategy",
      slug: "workforce_strategies",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("workforce_strategies", {
        eyebrow: "Workforce Strategies",
        title: "2026 Proposed Correctional Services Workforce Strategy",
        intro:
          "Public Skills Australia proposes the following strategy aligned to the workforce insights identified.",
        heroImage: "/images/reports/correctional-workforce-strategies-frame-436.svg",
        strategies: [
          {
            badge: "Strategy 1",
            title:
              "Collaborate with HumanAbility to analyse recent updates to the CHC Community Services Training Package to identify contemporary practice that could inform future updates to the Community Corrections specialisations in the officers Certificate III and Certificate IV in Correctional Practice.",
            workforceInsight: "Community Corrections",
            jscFunction:
              "Training Product Development and Implementation, Promotion and Monitoring",
            objective:
              "To provide the Correctional Services Subcommittee an analysis of contemporary community services practice that could inform the Community Corrections specialisations in the Certificate III and Certificate IV in Correctional Practice.",
            approachIntro:
              "In collaboration with HumanAbility, undertake an analysis of the recent updates to CHC Community Services Training Package addressing the following capability areas to consider contemporary practice in community services and case management and identify whether this may support CCO skills requirements:",
            capabilityAreas: [
              "community services",
              "alcohol and other drugs",
              "behavioural change management",
              "trauma-informed response",
              "training for working with First Nations people",
              "training for dealing with sex offenders",
            ],
            approachOutro:
              "The findings report will be presented to the Correctional Services Subcommittee for further action.",
            deliverable: "Findings Report",
            impact:
              "Support the Correctional Services by providing analysis of contemporary practice in similar capability areas in different industry-sectors.",
            timing: "18-month project",
            stakeholders: [
              "HumanAbility",
              "State and Territory Correctional Services",
              "Private Correctional Service organisations",
              "Public Sector Unions",
              "Enterprise RTOs/RTOs",
            ],
          },
        ],
      }),
      footnotes: [],
    },

    // 18. Update on 2024 Strategies Hub
    {
      pageType: "update_2024_strategies",
      title: "Update on 2024 Strategies",
      slug: "update_2024_strategies",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("strategy_update_hub", {
        eyebrow: "Workforce Strategies · Update on 2024 Workforce Strategies",
        title: "Update on 2024 Strategies",
        heroImage: "/images/reports/correctional-workforce-strategies-frame-436.svg",
        paragraphs: [
          "Public Skills Australia's 2024 Correctional Services Workforce Plan, identified two challenges impacting the Correctional Services workforce:",
          "To support industry with these challenges, Public Skills Australia completed two projects in 2025 to provide deeper insights into their causes.",
        ],
        projectCardStyle: "button",
        projects: [
          {
            eyebrow: "Project One",
            title: "Demand Management",
            accent: "#9DA8D0",
            summary:
              "Correctional Services organisations face a range of recruitment, retention and attrition challenges, indicated by reduced employee numbers and increasing prison populations. This also manifests in attraction based challenges, relating to perceptions and stereotypical narratives about working in this industry-sector.",
            targetPageType: "update_2024_demand_management",
          },
          {
            eyebrow: "Project Two",
            title: "Workforce Mobility",
            accent: "#424996",
            summary:
              "Correctional services organisations face challenges in relation to participation in the VET sector and particularly with the implementation of the Certificate III in Correctional Practice, the entry level qualification for Correctional Services.",
            targetPageType: "update_2024_workforce_mobility",
          },
        ],
      }),
      footnotes: [],
    },

    // 19. 1. Demand Management
    {
      pageType: "update_2024_demand_management",
      title: "1. Demand Management",
      slug: "update_2024_demand_management",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("strategy_project_detail", {
        eyebrow: "2024 Workforce Strategies",
        title: "1. Demand Management",
        heroImage: "/images/reports/correctional-workforce-strategies-frame-436.svg",
        paragraphs: [
          "The Drivers for Recruitment, Attrition and Retention (Corrections) Report 2025 (Drivers Report) examined public perceptions of working in the Correctional Services industry-sector and its impact on recruitment, attraction and attrition. This work supported several strategic priorities including:",
        ],
        priorities: [
          {
            title: "Ministerial Priority 2026",
            description:
              "Using strategic workforce planning and strong stakeholder engagement to continue building a shared, evidence-based view of the challenges and opportunities for industries and across JSCs.",
          },
          {
            title: "Public Skills Australia Strategic Plan",
            description:
              "Support industry-sectors to continue to build and maintain capable and mobile workforces that are future-ready.",
          },
          {
            title: "Drivers of Change",
            description:
              "Resilience of organisations to respond to strategic shocks.",
          },
        ],
        table: {
          heading:
            "The Drivers Report identified five findings and associated recommendations that were presented to the Corrective Services Administrators' Council (CSAC) for consideration in 2026",
          subheading: "The five findings are summarised in the table below:",
          col1Header: "Finding",
          col2Header: "Description",
          rows: [
            {
              col1: "Low awareness and outdated perceptions impact recruitment pools.",
              col2: "There is low awareness of and outdated perceptions about the Correctional Services industry-sector that impacts recruitment pools. Generally, respondents indicated that they often imagined Correctional Services through a custodial lens: uniforms, razor wire and surveillance rather than as a diverse professional field.",
            },
            {
              col1: "The potential recruitment pool for Correctional Services could be increased significantly if more information is accessible about the variety of careers.",
              col2: "Around one-third of respondents indicated they had 'never thought about' Correctional Services as a career option, signalling an awareness gap.",
            },
            {
              col1: "There are identifiable cohorts that could be targeted to improve Correctional Services recruitment pools.",
              col2: "Millennial female respondents presented an important diverse cohort when provided with targeted messaging addressing workplace safety concerns. Professional and degree-qualified respondents showed high receptivity to considering Correctional Services as a career. This was duplicated in respondent cohorts who held managerial roles.",
            },
            {
              col1: "Shifting narratives about Correctional Services changes perceptions and attitudes towards considering a career in this industry-sector.",
              col2: "Priority cohort respondents indicated that safety and meaningful impact messages resonated with them, particularly when supported by authentic workplace evidence. Respondents indicated that messaging effectiveness depends entirely on authenticity. Branding and communications without corresponding workplace improvements may simply increase the distance between promise and reality, ultimately undermining recruitment efforts.",
            },
            {
              col1: "Barriers to considering Correctional Services as a career were predominantly perceptual.",
              col2: "Respondents indicated that the strongest deterrents were fears about safety, emotional resilience and workplace culture, alongside uncertainty about personal capability. Respondents indicated that the perception of being judged by others was a deterrent, with nine per cent citing concerns about broader negative public perceptions and social stigma.",
            },
          ],
        },
        recommendationsHeading:
          "These findings were supported by the following recommendations:",
        recommendations: [
          {
            icon: "/images/reports/correctional-demand-recommendation-search.svg",
            text: "Prioritise recruiting metropolitan Millennial males, Generation Z males and Millennial females.",
            outcome: "Increased applicant pool.",
          },
          {
            icon: "/images/reports/correctional-demand-recommendation-briefcase.svg",
            text: "Focus on opportunities to recruit professionals and managers into Correctional Services careers. Prioritise professionals and managers.",
            outcome: "Quality candidates at all organisational levels.",
          },
          {
            icon: "/images/reports/correctional-demand-recommendation-people.svg",
            text: "Consider strategies to attract employees to relocate or commute to regional locations. Prioritise addressing the mismatch between the target cohort location (metropolitan focus) and facility location (predominantly regional), particularly in relation to commuting to and from work.",
            outcome: "Improved regional facility recruitment.",
          },
          {
            icon: "/images/reports/correctional-demand-recommendation-target.svg",
            text: "Undertake targeted messaging campaigns that present the accurate and accessible information about working in Correctional Services. Prioritise rehabilitation focused narratives and genuine and authentic messaging as primary anchors, and sequence messaging to cohort types.",
            outcome: "Reduced perception barriers and increased engagement.",
          },
        ],
        progressBox: {
          title: "Next Steps",
          body: "Public Skills Australia is now engaging with CSAC to work through the implementation of the findings of the Report. The aim is to support the Correctional Services industry-sector to retain its workforce and manage and reduce attritional rates, while highlighting training opportunities.",
        },
      }),
      footnotes: [],
    },

    // 20. 2. Workforce Mobility
    {
      pageType: "update_2024_workforce_mobility",
      title: "2. Workforce Mobility",
      slug: "update_2024_workforce_mobility",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("strategy_project_detail", {
        eyebrow: "2024 Workforce Strategies",
        title: "2. Workforce Mobility",
        heroImage: "/images/reports/correctional-workforce-strategies-frame-436.svg",
        paragraphs: [
          "The Corrections Implementation Report 2025 (Implementation Report) assessed the skills maintenance and training delivery challenges in relation to the implementation of the Certificate III in Correctional Practice. The Implementation Report supported the following strategic priorities:",
        ],
        priorities: [
          {
            title: "Ministerial Priority 2026",
            description:
              "This project will contribute to addressing Australia's productivity challenges, including undertaking activity that supports building a skilled, adaptable and inclusive workforce and embedding qualification reform principles to deliver streamlined, relevant and future-ready qualifications.",
          },
          {
            title: "Public Skills Australia Strategic Plan",
            description:
              "Support for the industry-sector through high-quality training products, assistance to effective training delivery and the fostering of a more capable workforce.",
          },
          {
            title: "Drivers of Change",
            description: "Challenges to workforce productivity.",
          },
        ],
        partsHeading:
          "The Implementation Report was delivered in multiple parts:",
        reportParts: [
          {
            title: "Part A",
            description:
              "Provided details about the qualification including the packaging rules, RTOs approved to deliver and assess, enrolments, completions and the use of specialisations and electives. Information about the demographic profile of learners undertaking the qualification is also detailed.",
          },
          {
            title: "Part B",
            description:
              "Described the challenges reported by stakeholders when implementing the qualification. It includes an outline of the potential support initiatives aligned to each challenge.",
          },
          {
            title: "Part C",
            description:
              "Set out how the potential opportunities to support RTOs might be designed and implemented, including recommendations.",
          },
          {
            title: "Part D",
            description:
              "Outlined the consultation findings and associated recommendations.",
          },
        ],
        table: {
          subheading:
            "The Implementation Report made the following recommendations:",
          col1Header: "Recommendation",
          col2Header: "Description",
          rows: [
            {
              col1: "Develop a New Implementation Guide",
              col2: "Develop a qualification-specific Implementation Guide that includes specific direction on interpreting language used across the qualification, assessment models and appropriate support guidance aligned to known and emerging learner needs.",
            },
            {
              col1: "Good Practice Forums",
              col2: "Establish a Good Practice Forum series for Correctional Services industry RTOs and employers. This forum would focus on delivery and design challenges to support enhanced training quality and outcomes.",
            },
            {
              col1: "Culturally Appropriate Learning and Assessment Guidance",
              col2: "Develop guidance materials to support the development of culturally appropriate learning and assessment models, practices and tools.",
            },
          ],
        },
        progressBox: {
          title: "Next Steps",
          body: "Public Skills Australia is now engaging with CSAC to work through the implementation of the Report's findings. Public Skills Australia will also be working to support the implementation of the Report's findings which will assist the delivery of the Certificate III in Correctional Practice, including:",
          bullets: [
            "Develop an Implementation Guide tailored to Certificate III in Correctional Practice, incorporating culturally appropriate learning and assessment guidance.",
            "Facilitate a series of events to foster national collaboration, build capacity and address implementation challenges previously identified.",
          ],
        },
      }),
      footnotes: [],
    },

    // 21. Update on 2025 Strategies Hub
    {
      pageType: "update_2025_strategies",
      title: "Update on 2025 Strategies",
      slug: "update_2025_strategies",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("strategy_update_hub", {
        eyebrow: "Workforce Strategies · Update on 2025 Workforce Strategies",
        title: "Update on 2025 Strategies",
        heroImage: "/images/reports/correctional-workforce-strategies-frame-436.svg",
        paragraphs: [
          "Public Skills Australia's 2025 Correctional Services Workforce Plan, identified two challenges impacting the Correctional Services workforce:",
        ],
        challenges: [
          {
            label: "Challenge 1",
            title: "Workforce Lifecycle",
            accent: "#9DA8D0",
            summary:
              "Research and consultations indicated challenges across all stages of the workforce lifecycle contributing to increased workforce challenges.",
            bullets: [
              "Workforce attraction: Engagement indicated challenges to attracting a workforce that reflects the needs of the modern corrections environment.",
              "Workforce recruitment: Existing recruitment challenges could influence how baseline requirements are modified to meet recruitment targets. Additionally, it was noted that the complexities of leave affect recruitment allocations, while regional facilities depend on either relocation funding or local recruitment which creates additional complexities. It was identified that recruitment practices for First Nations employees would benefit from a combination of cultural and role specific processes.",
              "Onboarding: Pre-service training does not necessarily fully equip employees for the complexities of the physical and psychological demands of a Correctional Services role which may be driving retention challenges.",
              "Retention: Limitations on learning and development opportunities, along with the mental health impacts (and increased psychological injury claims) in the industry-sector may be a contributing factor to retention.",
            ],
          },
          {
            label: "Challenge 2",
            title: "First Nations Workforce Participation",
            accent: "#424996",
            summary:
              "The high attrition of First Nations employees is a challenge for the Correctional Services industry-sector, with provision of formal cultural safety and wellbeing supports adding a further challenge in small and regional facilities due to financial limitations. Retention of First Nations employees is also a challenge in some organisations due to resource constraints, such as low attendance to optional cultural awareness or competency training due to employee resourcing limitations.",
          },
        ],
        projectCardStyle: "arrow_circle",
        projectsHeading: "Two 2025 projects",
        projectsIntro:
          "To support industry with these challenges, Public Skills Australia completed two projects in 2025 to provide deeper insights into these challenges.",
        projects: [
          {
            eyebrow: "Project 1",
            title:
              "Correctional Services Skills and Training Pathways (Workforce Lifecycle)",
            accent: "#9DA8D0",
            targetPageType: "update_2025_training_pathways",
          },
          {
            eyebrow: "Project 2",
            title: "First Nations Workforce Participation",
            accent: "#424996",
            targetPageType: "update_2025_first_nations_participation",
          },
        ],
      }),
      footnotes: [],
    },

    // 22. 1. Training Pathways
    {
      pageType: "update_2025_training_pathways",
      title: "1. Correctional Services Skills and Training Pathways (Workforce Lifecycle)",
      slug: "update_2025_training_pathways",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("strategy_project_detail", {
        eyebrow: "2025 Workforce Strategies: Project 01",
        title:
          "1. Correctional Services Skills and Training Pathways (Workforce Lifecycle)",
        heroImage: "/images/reports/correctional-workforce-strategies-frame-436.svg",
        paragraphs: [
          "The 2025 Correctional Services Workforce Insights Report identified a strategy to review skills maintenance approaches throughout the workforce lifecycle. This was later retitled as the Correctional Services Skills and Training Pathways project and funded through activity project funding. The Correctional Services: Skills and Training Pathways Report was recommended to support Correctional Services through the development of comprehensive skills and training pathways in the industry-sector. Through consultation undertaken by Public Skills Australia for the 2025 Correctional Services Workforce Insights Report, it was noted that accredited training is mostly aligned to role progression, whereas non-accredited training is used variably in each jurisdiction and may be undertaken at the employee's own direction in their own time. Further, resource constraints can impact the ability to provide diverse learning and professional development opportunities additional to any contractually mandated training.",
          "It was recognised that training challenges may be contributing to ongoing workforce issues identified across the workforce lifecycle in the Correctional Services industry-sector. The intention of this project is to strengthen training and career pathways opportunities across the industry-sector.",
        ],
        aimsHeading: "This project aims to:",
        aims: [
          "Map current occupational, career and training pathways within jurisdictions",
          "Develop advice to strengthen occupational and educational pathways in Correctional Services",
          "Identify opportunities for career progress into specialist operational roles to promote retention in the industry",
          "Develop career outcomes and better training pathways to onboard, maintain and upskill Correctional Services employees",
          "Identify areas of inconsistency in non-accredited training for future developments of the CSC Correctional Services Training Package.",
        ],
        prioritiesLead:
          "This work will support several strategic priorities including:",
        priorities: [
          {
            title: "Ministerial Priority 2026",
            description:
              "This project will contribute to addressing Australia's productivity challenges, including undertaking activity that supports building a skilled, adaptable and inclusive workforce.",
          },
          {
            title: "Public Skills Australia Strategic Plan",
            description:
              "Support industry-sectors to continue to build and maintain capable and mobile workforces that are future-ready.",
          },
          {
            title: "Drivers of Change",
            description: "Challenges to workforce productivity.",
          },
        ],
        progressBox: {
          title: "Project Progress Update",
          body: "This project is now in progress and is anticipated for delivery in December of 2026. For the next steps of this project, Public Skills Australia will deliver a report that will:",
          bullets: [
            "outline career and training pathways into key roles",
            "identify key stages of development undertaken across jurisdictions and the usage of accredited training to address them",
            "identify areas of non-accredited training that are used to bolster accredited courses",
            "examine areas of potential update to the CSC Correctional Services Training Package.",
          ],
        },
      }),
      footnotes: [],
    },

    // 23. 2. First Nations Participation
    {
      pageType: "update_2025_first_nations_participation",
      title: "2. First Nations Workforce Participation",
      slug: "update_2025_first_nations_participation",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("strategy_project_detail", {
        eyebrow: "2025 Workforce Strategies: Project 02",
        title: "2. First Nations Workforce Participation",
        heroImage: "/images/reports/correctional-workforce-strategies-frame-436.svg",
        paragraphs: [
          "A proposal to Investigate Barriers to First Nations Workforce Participation was put forward for further consideration in the 2025 Correctional Services Workforce Insights Report. This strategy proposal sought to investigate barriers for First Nations people to participate in the Correctional Services workforce, focussing on attraction, attrition and retention. Following the launch of the 2025 Correctional Services Workforce Insights Report, Public Skills Australia received a Statement of Federal Government priorities from the Minister for Employment and Workplace Relations and Minister for Skills and Training. This letter set out a priority to work with First Nations peoples, industry (employers and unions) across all Public Safety and Government industry-sectors and other JSCs to advance the priority reforms under the Closing the Gap National Agreement.",
        ],
        progressBox: {
          title: "Project Progress Update",
          body: "Noting this strategy proposal was scoped alongside the Statement of Federal Government priorities, Public Skills Australia has begun commissioning a research project through a First Nations-led research organisation on First Nations workforce participation across Public Safety and Government industry-sectors (including Correctional Services). This project will deliver a report (for each Public Safety and Government industry-sector) that seeks to collect and analyse statistical data on workforce participation of First Nations people broken down by age, gender, qualification enrolment and attainment over the past five years. The report will further collect qualitative data based on interviews and case studies, identifying personal stories of success working in the Public Safety and Government industry-sectors and resultant education and training journeys. This will seek to understand the challenges faced by, and the factors that impacted successful employment and/or aligned training for First Nations people.",
        },
      }),
      footnotes: [],
    },

    // 24. Existing Industry-Sector Strategies
    {
      pageType: "existing_strategies",
      title: "Existing Industry-Sector Strategies",
      slug: "existing_strategies",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("existing_strategies", {
        eyebrow: "Workforce Strategies",
        title: "Existing Industry-Sector Strategies",
        subtitle:
          "Select a strategy to open its detail and how it informs Public Skills Australia's work.",
        heroImage:
          "/images/reports/correctional-existing-strategies-group-85.svg",
        strategies: enrichedStrategies,
      }),
      footnotes: [],
    },

    // 25. Federal Government Initiatives
    {
      pageType: "federal_initiatives",
      title: "Federal Government Initiatives",
      slug: "federal_initiatives",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "GLOBAL_PSA",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("federal_initiatives", {
        eyebrow: "Workforce Strategies",
        title: "Federal Government Initiatives",
        subtitle:
          "Select a federal initiative to open its detail and how it informs Public Skills Australia's work.",
        heroImage:
          "/images/reports/correctional-federal-initiatives-group-88.svg",
        initiatives: rawFederalInitiatives,
      }),
      footnotes: [],
    },

    // 26. Looking Forward
    {
      pageType: "looking_forward",
      title: "Looking Forward",
      slug: "looking_forward",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("looking_forward", {
        eyebrow: "Looking Forward",
        title: "2027 and Beyond",
        heroImage: "/images/hero-graphic-looking-forward.png",
        intro:
          "Public Skills Australia has built on the 2024 Workforce Plans and the 2025 Correctional Services Workforce Insights Report in the development and delivery of the 2026 Correctional Services Insights Report. These reports continue to be the strategic centrepiece guiding annual Business Plans for Public Skills Australia, alongside Ministerial, industry-sector and other priorities (e.g. Royal Commissions and Inquiries).",
        broaderIntro:
          "The 2027 Workforce Insights Reports will firstly focus on the broader priorities detailed below and may be delivered throughout 2026-27:",
        broaderPriorities: [
          {
            icon: "users-round",
            label: "Broader priority",
            title:
              "Inclusion and participation of First Nations people, women and other genders in the Public Safety and Government workforces.",
          },
          {
            icon: "brain",
            label: "Broader priority",
            title:
              "The use of AI and digital transformation and the impact of these technologies on the Public Safety and Government workforces.",
          },
        ],
        emergingIntro:
          "Additionally, the 2027 Workforce Insights Reports will focus on any other emerging priorities impacting the Correctional Services industry-sector, including:",
        emergingPriorities: [
          {
            icon: "map-pin",
            label: "Emerging priority",
            title:
              "Workforce training, recruitment and retention in rural regional and remote areas.",
          },
          {
            icon: "languages",
            label: "Emerging priority",
            title:
              "Language, Literacy, Numeracy and Digital (LLND) skills support in training the Correctional Services workforce.",
          },
        ],
        calloutText:
          "Beyond these focused lines of inquiry, the 2027 Workforce Insights Reports will seek to examine the impact of the Drivers of Change identified in this year's reports on our industry-sector workforces.",
        heroButtons: [
          {
            label: "Download 2026 PDF",
            variant: "dark",
            icon: "download",
            linkType: "page",
            pageType: "downloads",
          },
          {
            label: "Revisit the Executive Summary",
            variant: "outline-green",
            linkType: "page",
            pageType: "executive_summary",
          },
          {
            label: "Contact Public Skills Australia",
            variant: "outline-white",
            linkType: "url",
            href: "https://publicskillsaustralia.org.au/contact",
            openInNewTab: true,
          },
        ],
      }),
      footnotes: [],
    },

    // 27. Downloads
    {
      pageType: "downloads",
      title: "Downloads & References",
      slug: "downloads",
      sortOrder: sort++,
      isVisible: true,
      paletteMode: "SECTOR",
      subSectorCode: null,
      layoutVariant: "standard",
      content: cs("downloads", {
        eyebrow: "Download PDF",
        title:
          "Correctional Services Workforce Insights Reports downloadable PDFs",
        fullReport: {
          heading: "FULL REPORT",
          title: "2026 Correctional Services Workforce Insights Report",
          buttonLabel: "Open 2026 PDF",
          url: pdfUrl,
        },
        previousHeading: "PREVIOUS REPORTS",
        previousReports: [
          {
            year: "2025",
            title: "Correctional Services Workforce Insights Report",
            url: cs2025Url,
          },
          {
            year: "2024",
            title: "Correctional Services Workforce Plan",
            url: cs2024Url,
          },
        ],
      }),
      footnotes: [],
    },
  ];

  return {
    sectorCode: "correctional-services",
    year: 2026,
    title: "2026 Correctional Services Workforce Insights Report",
    slug,
    shortDescription: "Custodial and Community Corrections across Australia",
    coverImageUrl: "/images/reports/sector-card-correctional-services.png",
    pdfFileUrl: pdfUrl,
    previousPdfs: [
      {
        year: "2025",
        title: "2025 Correctional Services Workforce Insights Report",
        url: cs2025Url,
      },
      {
        year: "2024",
        title: "2024 Correctional Services Workforce Plan",
        url: cs2024Url,
      },
    ],
    psaSectorPageUrl: "https://publicskillsaustralia.org.au",
    contactUrl: "https://publicskillsaustralia.org.au/contact",
    landingIntroDesc:
      "For readers who want the report background — how it was developed, the methodology and the full report structure.",
    landingExecDesc:
      "Straight to the key insights and strategies — the workforce story on one page, built for large screens and briefings.",
    pages,
  };
}
