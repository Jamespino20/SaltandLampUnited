import { NextResponse } from "next/server";
import { requireRole, requireSession } from "@/lib/api-auth";
import {
  buildCascadeChain,
  GeminiModelRegistry,
  getGeminiRegistry,
  refreshGeminiRegistry,
} from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function authorizeAdmin(): Promise<NextResponse | null> {
  const authResult = await requireSession();
  if (authResult instanceof NextResponse) return authResult;
  return requireRole(authResult.session, "admin");
}

function formatRegistryResponse(registry: GeminiModelRegistry) {
  return {
    registry,
    cascades: {
      simple: buildCascadeChain(registry, "simple"),
      complex: buildCascadeChain(registry, "complex"),
    },
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    cronSecretConfigured: Boolean(
      process.env.SALTANDLAMPUNITED_CRONSECRET || process.env.CRON_SECRET
    ),
  };
}

export async function GET() {
  const denied = await authorizeAdmin();
  if (denied) return denied;

  try {
    const registry = await getGeminiRegistry();
    return NextResponse.json({
      success: true,
      data: formatRegistryResponse(registry),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load Gemini models";
    return NextResponse.json(
      {
        success: false,
        error: message,
        apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
        cronSecretConfigured: Boolean(
          process.env.SALTANDLAMPUNITED_CRONSECRET || process.env.CRON_SECRET
        ),
      },
      { status: 500 }
    );
  }
}

export async function POST() {
  const denied = await authorizeAdmin();
  if (denied) return denied;

  try {
    const registry = await refreshGeminiRegistry("manual");
    return NextResponse.json({
      success: true,
      data: formatRegistryResponse(registry),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Live Gemini probe failed";
    return NextResponse.json(
      {
        success: false,
        error: message,
        apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
        cronSecretConfigured: Boolean(
          process.env.SALTANDLAMPUNITED_CRONSECRET || process.env.CRON_SECRET
        ),
      },
      { status: 500 }
    );
  }
}
