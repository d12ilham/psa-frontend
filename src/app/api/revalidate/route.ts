import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function POST(request: NextRequest) {
  const configuredSecret =
    process.env.CMS_REVALIDATION_SECRET || process.env.REVALIDATION_SECRET || "";
  const headerSecret = request.headers.get("x-revalidation-secret") || "";

  if (process.env.NODE_ENV === "production" && !configuredSecret) {
    return NextResponse.json(
      { error: "Revalidation secret is not configured on the server" },
      { status: 500 }
    );
  }

  if (configuredSecret && headerSecret !== configuredSecret) {
    return NextResponse.json({ error: "Invalid revalidation secret" }, { status: 401 });
  }

  let paths: string[] = ["/reports"];
  try {
    const body = (await request.json()) as { paths?: string[] };
    if (Array.isArray(body?.paths) && body.paths.length > 0) {
      paths = body.paths;
    }
  } catch {
    // fallback to default /reports revalidation
  }

  for (const p of paths) {
    if (typeof p === "string" && p.startsWith("/")) {
      revalidatePath(p);
    }
  }

  return NextResponse.json({ revalidated: true, paths, timestamp: new Date().toISOString() });
}
