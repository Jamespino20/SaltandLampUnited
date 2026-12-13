import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { refreshGeminiRegistry } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorizedCronRequest(request: Request, secret: string): boolean {
  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return false;

  const token = authHeader.slice("Bearer ".length).trim();
  const tokenBuf = Buffer.from(token);
  const secretBuf = Buffer.from(secret);

  if (tokenBuf.length !== secretBuf.length) return false;
  return timingSafeEqual(tokenBuf, secretBuf);
}

export async function GET(request: Request) {
  const secret =
    process.env.SALTANDLAMPUNITED_CRONSECRET || process.env.CRON_SECRET;

  if (!secret) {
    return NextResponse.json(
      {
        success: false,
        error: "SALTANDLAMPUNITED_CRONSECRET is not configured",
      },
      { status: 500 }
    );
  }

  if (!isAuthorizedCronRequest(request, secret)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const registry = await refreshGeminiRegistry("cron");
    const operationalCount = registry.models.filter((m) => m.operational).length;

    return NextResponse.json({
      success: true,
      data: {
        updatedAt: registry.updatedAt,
        source: registry.source,
        totalListed: registry.totalListed,
        probedCount: registry.models.length,
        operationalCount,
        selected: registry.selected,
        models: registry.models,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gemini model probe failed";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
