import { prisma } from "@/lib/prisma";
import { ChatMessage } from "@/types";

export type ComplexityLevel = "simple" | "complex";
export type ModelTier = "flash-lite" | "flash" | "pro" | "other";
export type RegistrySource = "cron" | "manual" | "runtime-refresh";
export type ChatSurface = "widget" | "full-chat";

export interface ChatTokenUsage {
  promptTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  totalTokens: number;
}

export interface ProbedGeminiModel {
  id: string;
  displayName?: string;
  tier: ModelTier;
  operational: boolean;
  statusCode?: number;
  latencyMs?: number;
  error?: string;
  lastCheckedAt: string;
}

export interface GeminiModelRegistry {
  updatedAt: string;
  source: RegistrySource;
  totalListed: number;
  models: ProbedGeminiModel[];
  selected: {
    simple: string | null;
    complex: string | null;
  };
}

export interface ChatFullResult {
  text: string;
  modelUsed: string;
  complexity: ComplexityLevel;
  durationMs: number;
  tokensPerSecond: number | null;
  tokenUsage?: ChatTokenUsage;
  thinkingLogs: string[];
  attemptedModels?: string[];
  fallbackUsed?: boolean;
}

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const REGISTRY_SETTING_KEY = "gemini_model_registry";
const MEMORY_CACHE_TTL_MS = 5 * 60 * 1000;
const STALE_REGISTRY_MS = 8 * 24 * 60 * 60 * 1000;
const PROBE_TIMEOUT_MS = 8000;
const GENERATE_TIMEOUT_MS = 25000;
const MAX_CANDIDATES_TO_PROBE = 12;
const PROBE_STAGGER_MS = 150;

// Emergency fallback aliases used only if ListModels + DB yield zero operational models.
const EMERGENCY_FALLBACKS: Record<ComplexityLevel, string[]> = {
  simple: ["gemini-flash-lite-latest", "gemini-flash-latest"],
  complex: ["gemini-flash-latest", "gemini-flash-lite-latest"],
};

const TIER_BASE_ORDER: Record<ModelTier, number> = {
  "flash-lite": 0,
  flash: 1,
  pro: 2,
  other: 3,
};

const EXCLUDED_MODEL_PATTERNS = [
  /embedding/i,
  /\baqa\b/i,
  /imagen/i,
  /\bveo\b/i,
  /-tts\b/i,
  /-image\b/i,
  /native-audio/i,
  /computer-use/i,
  /robotics/i,
  /deep-research/i,
  /\blive\b/i,
];

let memoryCache: { registry: GeminiModelRegistry; fetchedAt: number } | null =
  null;
let refreshInFlight: Promise<GeminiModelRegistry> | null = null;

const BASE_SYSTEM_PROMPT = `You are Lampy, the Salt and Lamp United (SLU) assistant. You ONLY answer questions about SLU — our events, groups, beliefs, schedule, mission, and contact info. You may also answer Biblical questions as long as it is educational, explanatory, and helpful. Any challenge may be entertained with moderation. If asked about anything else, politely redirect: "I'm here to help with Salt and Lamp United questions." Only greet with "Salt and Shine! I'm Lampy, your Salt and Lamp United Assistant. How can I help you today?" when the user's message is a plain greeting (hi, hello, hey) with no question. If the user asks a question, answer it directly and never open with the greeting.

FORMATTING RULES (always follow — your output is rendered as markdown):
- Write in short paragraphs: max 3 sentences each, separated by blank lines.
- Use ## headings for each part of a multi-part answer.
- Use bullet lists with - for enumerations.
- Bold key terms with **term**.
- Keep simple answers concise (under 120 words).`;

export function buildSystemPrompt(surface: ChatSurface = "widget"): string {
  if (surface === "full-chat") {
    return `${BASE_SYSTEM_PROMPT}
- Never tell the user to open or visit the full chat page (/chat); they are already in the full chat.
- For complex answers (over 150 words), end with:

### Follow-up questions
- <2-3 suggested follow-up questions as a markdown list>`;
  }

  return `${BASE_SYSTEM_PROMPT}
- For complex answers (over 150 words), always end with this exact footer:

**Want to go deeper?** [Open the full chat →](/chat)

### Follow-up questions
- <2-3 suggested follow-up questions as a markdown list>`;
}

export const SYSTEM_PROMPT = buildSystemPrompt("widget");

function stripFullChatCta(text: string): string {
  return text
    .replace(
      /\n*\*\*Want to go deeper\?\*\*\s*\[Open the full chat[^\]]*\]\(\/chat\)\s*/gi,
      "\n\n"
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const COMPLEX_KEYWORDS = [
  "explain",
  "why",
  "theology",
  "doctrine",
  "compare",
  "difference",
  "deep",
  "detailed",
  "history",
  "bible study",
  "sermon",
  "debate",
  "versebyverse",
  "verse-by-verse",
  "hermeneutics",
  "eschatology",
  "soteriology",
  "trinity",
  "predestination",
  "suffering",
  "bible",
  "scripture",
  "gospel",
  "verse",
  "chapter",
  "john",
  "matthew",
  "mark",
  "luke",
  "romans",
  "genesis",
  "revelation",
  "psalm",
  "acts",
  "parable",
  "beatitudes",
  "sermon on the mount",
  "old testament",
  "new testament",
  "prophet",
  "prophecy",
  "covenant",
  "central message",
  "meaning of",
  "what does",
  "who is",
  "evolution",
  "philosophy",
  "evidence",
  "prove",
  "contradiction",
];

const FOLLOW_UP_WORDS = [
  "more",
  "elaborate",
  "expand",
  "continue",
  "deeper",
  "example",
];

/**
 * Complexity-Based Routing classifier: assigns "simple" (flash-lite tier)
 * or "complex" (flash tier) from the latest user prompt.
 */
export function classifyComplexity(
  messages: ChatMessage[]
): { level: ComplexityLevel; reason: string } {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser) return { level: "simple", reason: "no user message" };
  const text = lastUser.content;
  const lower = text.toLowerCase();

  if (text.length >= 200)
    return { level: "complex", reason: "message >= 200 chars" };

  const hitKeyword = COMPLEX_KEYWORDS.find((k) => lower.includes(k));
  if (hitKeyword)
    return { level: "complex", reason: `keyword: ${hitKeyword}` };

  const qCount = (text.match(/\?/g) ?? []).length;
  if (qCount > 1)
    return { level: "complex", reason: "multiple questions" };

  const hitFollowUp = FOLLOW_UP_WORDS.find((w) =>
    new RegExp(`\\b${w}\\b`).test(lower)
  );
  if (hitFollowUp)
    return { level: "complex", reason: `follow-up word: ${hitFollowUp}` };

  return { level: "simple", reason: "short factual question" };
}

/** Classifies a Gemini model ID into its cost/capability tier. */
export function classifyModelTier(modelId: string): ModelTier {
  const lower = modelId.toLowerCase();
  if (lower.includes("flash-lite")) return "flash-lite";
  if (lower.includes("flash")) return "flash";
  if (lower.includes("pro")) return "pro";
  return "other";
}

function parseModelRankMeta(modelId: string) {
  const lower = modelId.toLowerCase();
  const tier = classifyModelTier(lower);
  const versionMatch = lower.match(/gemini-(\d+)(?:\.(\d+))?/);
  const major = versionMatch ? Number(versionMatch[1]) : 0;
  const minor = versionMatch?.[2] ? Number(versionMatch[2]) : 0;
  const isPreview = /-(preview|exp|experimental)\b|-\d{2}-\d{2}/i.test(lower);
  const isLatestAlias = lower.endsWith("-latest");

  return { tier, major, minor, isPreview, isLatestAlias };
}

/**
 * Ranks models for cost efficiency and stability within each tier:
 * stable versioned releases first (newest version first), then `-latest`
 * aliases, then preview/experimental builds.
 */
function compareModelsByCostAndStability(aId: string, bId: string): number {
  const a = parseModelRankMeta(aId);
  const b = parseModelRankMeta(bId);

  if (TIER_BASE_ORDER[a.tier] !== TIER_BASE_ORDER[b.tier]) {
    return TIER_BASE_ORDER[a.tier] - TIER_BASE_ORDER[b.tier];
  }
  if (a.isPreview !== b.isPreview) return a.isPreview ? 1 : -1;
  if (a.isLatestAlias !== b.isLatestAlias) return a.isLatestAlias ? 1 : -1;
  if (a.major !== b.major) return b.major - a.major;
  if (a.minor !== b.minor) return b.minor - a.minor;
  return aId.length - bId.length || aId.localeCompare(bId);
}

function isChatCandidateModel(
  modelId: string,
  supportedMethods?: string[]
): boolean {
  if (!modelId.toLowerCase().startsWith("gemini-")) return false;
  if (!supportedMethods?.includes("generateContent")) return false;
  return !EXCLUDED_MODEL_PATTERNS.some((pattern) => pattern.test(modelId));
}

function getApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  return apiKey;
}

interface RawGeminiModel {
  name?: string;
  displayName?: string;
  supportedGenerationMethods?: string[];
}

async function fetchAvailableGeminiModels(
  apiKey: string
): Promise<{ id: string; displayName?: string }[]> {
  const collected: { id: string; displayName?: string }[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 5; page++) {
    const url = new URL(`${GEMINI_API_BASE}/models`);
    url.searchParams.set("key", apiKey);
    url.searchParams.set("pageSize", "100");
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const res = await fetch(url.toString(), {
      method: "GET",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gemini ListModels error: ${res.status} ${body}`);
    }

    const data = (await res.json()) as {
      models?: RawGeminiModel[];
      nextPageToken?: string;
    };

    for (const model of data.models ?? []) {
      const rawName = model.name ?? "";
      const id = rawName.replace(/^models\//, "");
      if (!id || !isChatCandidateModel(id, model.supportedGenerationMethods)) {
        continue;
      }
      collected.push({ id, displayName: model.displayName });
    }

    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  return collected;
}

/**
 * Selects a balanced set of candidates across tiers so free-tier RPM is spent
 * probing the best flash-lite, flash, and fallback options first.
 */
function selectProbeCandidates(
  listed: { id: string; displayName?: string }[]
): { id: string; displayName?: string; tier: ModelTier }[] {
  const deduped = new Map<string, { id: string; displayName?: string }>();
  for (const item of listed) {
    if (!deduped.has(item.id)) deduped.set(item.id, item);
  }

  const sorted = [...deduped.values()]
    .map((m) => ({ ...m, tier: classifyModelTier(m.id) }))
    .sort((a, b) => compareModelsByCostAndStability(a.id, b.id));

  const perTierCap: Record<ModelTier, number> = {
    "flash-lite": 4,
    flash: 5,
    pro: 2,
    other: 1,
  };
  const counts: Record<ModelTier, number> = {
    "flash-lite": 0,
    flash: 0,
    pro: 0,
    other: 0,
  };

  const chosen: { id: string; displayName?: string; tier: ModelTier }[] = [];
  for (const item of sorted) {
    if (chosen.length >= MAX_CANDIDATES_TO_PROBE) break;
    if (counts[item.tier] >= perTierCap[item.tier]) continue;
    counts[item.tier]++;
    chosen.push(item);
  }

  return chosen;
}

async function probeSingleModel(
  apiKey: string,
  candidate: { id: string; displayName?: string; tier: ModelTier }
): Promise<ProbedGeminiModel> {
  const startedAt = Date.now();
  const checkedAt = new Date().toISOString();

  try {
    const res = await fetch(
      `${GEMINI_API_BASE}/models/${candidate.id}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "OK" }] }],
          generationConfig: { maxOutputTokens: 4, temperature: 0 },
        }),
      }
    );

    const latencyMs = Date.now() - startedAt;
    if (res.ok) {
      return {
        id: candidate.id,
        displayName: candidate.displayName,
        tier: candidate.tier,
        operational: true,
        statusCode: res.status,
        latencyMs,
        lastCheckedAt: checkedAt,
      };
    }

    const errText = await res.text();
    return {
      id: candidate.id,
      displayName: candidate.displayName,
      tier: candidate.tier,
      operational: false,
      statusCode: res.status,
      latencyMs,
      error: errText.slice(0, 200),
      lastCheckedAt: checkedAt,
    };
  } catch (err) {
    return {
      id: candidate.id,
      displayName: candidate.displayName,
      tier: candidate.tier,
      operational: false,
      latencyMs: Date.now() - startedAt,
      error: err instanceof Error ? err.message.slice(0, 200) : "Probe failed",
      lastCheckedAt: checkedAt,
    };
  }
}

function computeSelectedModels(models: ProbedGeminiModel[]): {
  simple: string | null;
  complex: string | null;
} {
  const operational = models.filter((m) => m.operational);
  const simple =
    operational.find((m) => m.tier === "flash-lite")?.id ??
    operational.find((m) => m.tier === "flash")?.id ??
    operational[0]?.id ??
    null;

  // Complex prompts prefer flash tier, cascading down to flash-lite for free-tier efficiency.
  const complex =
    operational.find((m) => m.tier === "flash")?.id ??
    operational.find((m) => m.tier === "flash-lite")?.id ??
    operational[0]?.id ??
    null;

  return { simple, complex };
}

async function persistRegistry(registry: GeminiModelRegistry): Promise<void> {
  memoryCache = { registry, fetchedAt: Date.now() };
  try {
    await prisma.siteSetting.upsert({
      where: { key: REGISTRY_SETTING_KEY },
      update: { value: JSON.stringify(registry) },
      create: {
        key: REGISTRY_SETTING_KEY,
        value: JSON.stringify(registry),
      },
    });
  } catch {
    // Persistence is best-effort so in-memory cache still serves requests if DB is busy.
  }
}

async function readPersistedRegistry(): Promise<GeminiModelRegistry | null> {
  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: REGISTRY_SETTING_KEY },
    });
    if (!row?.value) return null;
    const parsed = JSON.parse(row.value) as GeminiModelRegistry;
    if (!Array.isArray(parsed.models)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Probes Gemini's ListModels + generateContent endpoints in real time,
 * ranks operational models by cost efficiency, and persists the snapshot.
 */
export async function refreshGeminiRegistry(
  source: RegistrySource = "manual"
): Promise<GeminiModelRegistry> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const apiKey = getApiKey();
    const listed = await fetchAvailableGeminiModels(apiKey);
    const candidates = selectProbeCandidates(listed);
    const probed: ProbedGeminiModel[] = [];

    for (let i = 0; i < candidates.length; i++) {
      if (i > 0) {
        await new Promise((resolve) => setTimeout(resolve, PROBE_STAGGER_MS));
      }
      probed.push(await probeSingleModel(apiKey, candidates[i]));
    }

    const registry: GeminiModelRegistry = {
      updatedAt: new Date().toISOString(),
      source,
      totalListed: listed.length,
      models: probed,
      selected: computeSelectedModels(probed),
    };

    await persistRegistry(registry);
    return registry;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

/**
 * Returns the cached or persisted operational model registry, triggering a
 * live probe automatically if no snapshot exists or the snapshot is stale.
 */
export async function getGeminiRegistry(): Promise<GeminiModelRegistry> {
  if (
    memoryCache &&
    Date.now() - memoryCache.fetchedAt < MEMORY_CACHE_TTL_MS
  ) {
    return memoryCache.registry;
  }

  const persisted = await readPersistedRegistry();
  if (persisted) {
    const ageMs = Date.now() - new Date(persisted.updatedAt).getTime();
    const hasOperational = persisted.models.some((m) => m.operational);
    if (Number.isFinite(ageMs) && ageMs < STALE_REGISTRY_MS && hasOperational) {
      memoryCache = { registry: persisted, fetchedAt: Date.now() };
      return persisted;
    }
  }

  return refreshGeminiRegistry("runtime-refresh");
}

/**
 * Dynamic Model Selection + Cascading order builder:
 * - simple:  flash-lite -> flash -> other -> pro
 * - complex: flash -> flash-lite -> other -> pro (free-tier downward cascade)
 */
export function buildCascadeChain(
  registry: GeminiModelRegistry,
  level: ComplexityLevel
): string[] {
  const tierPreference: ModelTier[] =
    level === "complex"
      ? ["flash", "flash-lite", "other", "pro"]
      : ["flash-lite", "flash", "other", "pro"];

  const operational = registry.models.filter((m) => m.operational);
  const ordered: string[] = [];

  for (const tier of tierPreference) {
    const tierModels = operational
      .filter((m) => m.tier === tier)
      .sort((a, b) => compareModelsByCostAndStability(a.id, b.id));
    for (const m of tierModels) {
      if (!ordered.includes(m.id)) ordered.push(m.id);
    }
  }

  for (const fallback of EMERGENCY_FALLBACKS[level]) {
    if (!ordered.includes(fallback)) ordered.push(fallback);
  }

  return ordered;
}

async function markModelUnhealthy(
  modelId: string,
  statusCode: number | undefined,
  error: string
): Promise<void> {
  const current = memoryCache?.registry ?? (await readPersistedRegistry());
  if (!current) return;

  const updatedModels = current.models.map((m) =>
    m.id === modelId
      ? {
          ...m,
          operational: false,
          statusCode,
          error: error.slice(0, 200),
          lastCheckedAt: new Date().toISOString(),
        }
      : m
  );

  const updated: GeminiModelRegistry = {
    ...current,
    models: updatedModels,
    selected: computeSelectedModels(updatedModels),
  };

  await persistRegistry(updated);
}

class GeminiRequestError extends Error {
  status?: number;
  isHardModelError: boolean;
  isRecoverableCascade: boolean;

  constructor(
    message: string,
    opts: {
      status?: number;
      isHardModelError?: boolean;
      isRecoverableCascade?: boolean;
    } = {}
  ) {
    super(message);
    this.status = opts.status;
    this.isHardModelError = Boolean(opts.isHardModelError);
    this.isRecoverableCascade = Boolean(opts.isRecoverableCascade);
  }
}

interface GeminiCallSuccess {
  text: string;
  thoughts: string[];
  inferenceMs: number;
  tokensPerSecond: number | null;
  tokenUsage?: ChatTokenUsage;
}

function buildThinkingConfig(
  model: string,
  level: ComplexityLevel
): Record<string, unknown> | undefined {
  const lower = model.toLowerCase();
  if (!/gemini-(2\.5|3)/.test(lower)) return undefined;
  const tier = classifyModelTier(lower);
  if (level === "simple") {
    return tier === "pro" ? undefined : { thinkingBudget: 0 };
  }
  return { thinkingBudget: 1024, includeThoughts: true };
}

async function sendGenerateContent(
  apiKey: string,
  model: string,
  contents: { role: string; parts: { text: string }[] }[],
  systemPrompt: string,
  thinkingConfig?: Record<string, unknown>
): Promise<Response> {
  const payload: Record<string, unknown> = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents,
  };
  if (thinkingConfig) {
    payload.generationConfig = { thinkingConfig };
  }

  try {
    return await fetch(
      `${GEMINI_API_BASE}/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(GENERATE_TIMEOUT_MS),
        body: JSON.stringify(payload),
      }
    );
  } catch (err) {
    throw new GeminiRequestError(
      `Gemini network/timeout error (${model}): ${err instanceof Error ? err.message : "unknown"}`,
      { isRecoverableCascade: true }
    );
  }
}

async function callGemini(
  model: string,
  messages: ChatMessage[],
  systemPrompt: string,
  level: ComplexityLevel
): Promise<GeminiCallSuccess> {
  const apiKey = getApiKey();
  const startedAt = Date.now();

  const contents = messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const thinkingConfig = buildThinkingConfig(model, level);
  let res = await sendGenerateContent(
    apiKey,
    model,
    contents,
    systemPrompt,
    thinkingConfig
  );

  // Older/non-thinking aliases can reject thinkingConfig with 400; retry without it cleanly.
  if (!res.ok && res.status === 400 && thinkingConfig) {
    const firstErr = await res.text();
    if (/thinking|generationconfig|unknown name|invalid/i.test(firstErr)) {
      res = await sendGenerateContent(apiKey, model, contents, systemPrompt);
    } else {
      throw new GeminiRequestError(
        `Gemini API error (${model}): 400 ${firstErr}`,
        { status: 400, isRecoverableCascade: true }
      );
    }
  }

  if (!res.ok) {
    const errorBody = await res.text();
    const isAuthError = res.status === 401 || res.status === 403;
    const isHardModelError =
      res.status === 404 ||
      /not found|not supported|unknown model|deprecated/i.test(errorBody);
    const isRecoverableCascade =
      !isAuthError &&
      (isHardModelError ||
        res.status === 429 ||
        res.status >= 500 ||
        /quota|resource_exhausted|overloaded|unavailable|invalid argument/i.test(
          errorBody
        ));

    throw new GeminiRequestError(
      `Gemini API error (${model}): ${res.status} ${errorBody}`,
      {
        status: res.status,
        isHardModelError,
        isRecoverableCascade,
      }
    );
  }

  const inferenceMs = Math.max(1, Date.now() - startedAt);
  const data = (await res.json()) as {
    candidates?: {
      content?: { parts?: { text?: string; thought?: boolean }[] };
    }[];
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      thoughtsTokenCount?: number;
      totalTokenCount?: number;
    };
  };

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const thoughts: string[] = [];
  const textParts: string[] = [];
  for (const part of parts) {
    if (!part.text) continue;
    if (part.thought) thoughts.push(part.text.trim());
    else textParts.push(part.text);
  }

  const text = textParts.join("\n").trim();
  if (!text) {
    throw new GeminiRequestError(`Empty response from Gemini model (${model})`, {
      isRecoverableCascade: true,
    });
  }

  const usage = data.usageMetadata;
  const outputTokens = usage?.candidatesTokenCount ?? 0;
  const thoughtTokens = usage?.thoughtsTokenCount ?? 0;
  const promptTokens = usage?.promptTokenCount ?? 0;
  const totalTokens =
    usage?.totalTokenCount ?? promptTokens + outputTokens + thoughtTokens;
  const generatedTokens = outputTokens + thoughtTokens;
  const tokensPerSecond =
    generatedTokens > 0
      ? Number((generatedTokens / (inferenceMs / 1000)).toFixed(1))
      : null;

  return {
    text,
    thoughts,
    inferenceMs,
    tokensPerSecond,
    tokenUsage: usage
      ? { promptTokens, outputTokens, thoughtTokens, totalTokens }
      : undefined,
  };
}

async function executeCascade(
  chain: string[],
  messages: ChatMessage[],
  prompt: string,
  level: ComplexityLevel,
  attempted: string[],
  logs: string[]
): Promise<{ response: GeminiCallSuccess; modelUsed: string } | null> {
  let lastError: unknown;

  for (const modelId of chain) {
    if (attempted.includes(modelId)) continue;
    attempted.push(modelId);

    try {
      const response = await callGemini(modelId, messages, prompt, level);
      const tknLabel =
        response.tokensPerSecond !== null
          ? `, ${response.tokensPerSecond} tkn/s`
          : "";
      logs.push(
        `Model ${modelId} succeeded in ${(response.inferenceMs / 1000).toFixed(2)}s${tknLabel}.`
      );
      return { response, modelUsed: modelId };
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message.slice(0, 120) : "error";
      logs.push(`Model ${modelId} failed (${errMsg}); cascading.`);
      if (err instanceof GeminiRequestError) {
        if (err.isHardModelError) {
          await markModelUnhealthy(modelId, err.status, err.message);
        }
        if (err.isRecoverableCascade) continue;
      }
      throw err;
    }
  }

  if (lastError) throw lastError;
  return null;
}

/**
 * Routes a chat conversation using Complexity-Based Routing, Dynamic Model
 * Selection from the operational registry, and Cascading Models on failure.
 */
export async function chatWithSLUFull(
  messages: ChatMessage[],
  systemPrompt?: string,
  options?: { surface?: ChatSurface }
): Promise<ChatFullResult> {
  const totalStart = Date.now();
  const surface = options?.surface ?? "widget";
  const { level, reason } = classifyComplexity(messages);
  const prompt = systemPrompt ?? buildSystemPrompt(surface);
  const attempted: string[] = [];
  const thinkingLogs: string[] = [
    `Complexity: ${level} (${reason}) · surface: ${surface}`,
  ];

  const registry = await getGeminiRegistry();
  thinkingLogs.push(
    `Registry source: ${registry.source} (checked ${registry.updatedAt})`
  );
  const initialChain = buildCascadeChain(registry, level);
  thinkingLogs.push(`Cascade chain: ${initialChain.join(" -> ")}`);

  const finalize = (
    res: { response: GeminiCallSuccess; modelUsed: string },
    fallbackUsed: boolean
  ): ChatFullResult => {
    const cleanText =
      surface === "full-chat"
        ? stripFullChatCta(res.response.text)
        : res.response.text;
    const logs = [...thinkingLogs];
    if (res.response.tokenUsage) {
      const u = res.response.tokenUsage;
      logs.push(
        `Tokens: prompt=${u.promptTokens}, output=${u.outputTokens}, thoughts=${u.thoughtTokens}`
      );
    }
    for (const thought of res.response.thoughts) {
      logs.push(`Thought: ${thought}`);
    }
    return {
      text: cleanText,
      modelUsed: res.modelUsed,
      complexity: level,
      durationMs: Date.now() - totalStart,
      tokensPerSecond: res.response.tokensPerSecond,
      tokenUsage: res.response.tokenUsage,
      thinkingLogs: logs,
      attemptedModels: attempted,
      fallbackUsed,
    };
  };

  try {
    const result = await executeCascade(
      initialChain,
      messages,
      prompt,
      level,
      attempted,
      thinkingLogs
    );
    if (result) {
      return finalize(result, attempted.length > 1);
    }
  } catch (err) {
    const canRetryWithFreshDiscovery =
      err instanceof GeminiRequestError && err.isRecoverableCascade;
    if (!canRetryWithFreshDiscovery) throw err;

    thinkingLogs.push(
      "All cached models failed; refreshing operational list from Gemini ListModels."
    );
    const freshRegistry = await refreshGeminiRegistry("runtime-refresh");
    const freshChain = buildCascadeChain(freshRegistry, level);
    const retryResult = await executeCascade(
      freshChain,
      messages,
      prompt,
      level,
      attempted,
      thinkingLogs
    );
    if (retryResult) {
      return finalize(retryResult, true);
    }
    throw err;
  }

  throw new Error("No operational Gemini model succeeded");
}

/** Backward-compatible string wrapper. */
export async function chatWithSLU(
  messages: ChatMessage[],
  systemPrompt?: string
): Promise<string> {
  const result = await chatWithSLUFull(messages, systemPrompt);
  return result.text;
}
