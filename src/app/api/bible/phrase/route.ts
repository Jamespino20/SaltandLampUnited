import { NextResponse } from "next/server";
import { chatWithSLUFull } from "@/lib/gemini";
import { rateLimit, ipKey } from "@/lib/rate-limit";
import { parseReference } from "@/lib/bible-ref";

const PHRASE_PROMPT = `You map a user's quoted Bible phrase or description to likely Bible references. Reply with ONLY a JSON array of up to 3 reference strings, e.g. ["John 3:16", "Romans 5:8"]. No other text, no markdown, no explanation. If nothing matches, reply [].`;

export interface PhraseCandidate {
  reference: string;
  bookId: string;
  chapter: number;
  verseStart: number | null;
  verseEnd: number | null;
}

function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: Request) {
  try {
    const ip = clientIp(request);
    const rl = rateLimit(ipKey(`bible-phrase:${ip}`), 60_000, 10);
    if (rl.limited) {
      return NextResponse.json(
        { success: false, error: "Too many lookups. Try again in a minute." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { phrase } = body;
    if (
      typeof phrase !== "string" ||
      !phrase.trim() ||
      phrase.trim().length > 200
    ) {
      return NextResponse.json(
        { success: false, error: "A phrase of up to 200 characters is required." },
        { status: 400 }
      );
    }

    const result = await chatWithSLUFull(
      [{ role: "user", content: phrase.trim() }],
      PHRASE_PROMPT,
      { surface: "widget" }
    );

    let raw: string[] = [];
    try {
      const match = result.text.match(/\[[\s\S]*?\]/);
      const parsed: unknown = JSON.parse(match?.[0] ?? "[]");
      if (Array.isArray(parsed)) {
        raw = parsed.filter((s): s is string => typeof s === "string");
      }
    } catch {
      raw = [];
    }

    const candidates: PhraseCandidate[] = [];
    const seen = new Set<string>();
    for (const r of raw.slice(0, 3)) {
      const parsed = parseReference(r);
      if (parsed.ok && !seen.has(parsed.ref.display)) {
        seen.add(parsed.ref.display);
        candidates.push({
          reference: parsed.ref.display,
          bookId: parsed.ref.bookId,
          chapter: parsed.ref.chapter,
          verseStart: parsed.ref.verseStart,
          verseEnd: parsed.ref.verseEnd,
        });
      }
    }

    return NextResponse.json({ success: true, data: { candidates } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Phrase lookup failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
