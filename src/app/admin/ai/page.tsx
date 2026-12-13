"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  ArrowsClockwise,
  CheckCircle,
  Cpu,
  Lightning,
  ShieldWarning,
  Spinner,
  WarningCircle,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type {
  GeminiModelRegistry,
  ModelTier,
  ProbedGeminiModel,
} from "@/lib/gemini";

interface GeminiAdminPayload {
  registry: GeminiModelRegistry;
  cascades: {
    simple: string[];
    complex: string[];
  };
  apiKeyConfigured: boolean;
  cronSecretConfigured: boolean;
}

const TIER_BADGE_CLASS: Record<ModelTier, string> = {
  "flash-lite": "bg-emerald-100 text-emerald-700",
  flash: "bg-sky-100 text-sky-700",
  pro: "bg-violet-100 text-violet-700",
  other: "bg-slu-gray-100 text-slu-gray-600",
};

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function AdminAiModelsPage() {
  const { data: session, status: sessionStatus } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const [payload, setPayload] = useState<GeminiAdminPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRegistry = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/gemini-models", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || `Failed to load registry (${res.status})`);
      } else {
        setPayload(json.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionStatus === "loading") return;
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    void loadRegistry();
  }, [sessionStatus, isAdmin, loadRegistry]);

  const handleRunProbe = async () => {
    setProbing(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/gemini-models", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || `Probe failed (${res.status})`);
      } else {
        setPayload(json.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setProbing(false);
    }
  };

  if (sessionStatus !== "loading" && !isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
        <div className="flex items-center gap-3">
          <ShieldWarning size={24} weight="fill" />
          <div>
            <h1 className="font-semibold">Admin Access Required</h1>
            <p className="text-sm text-rose-700">
              Only admin accounts can inspect or probe Gemini API models.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const registry = payload?.registry;
  const models: ProbedGeminiModel[] = registry?.models ?? [];
  const operationalCount = models.filter((m) => m.operational).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slu-black">
            AI Models & Routing
          </h1>
          <p className="text-sm text-slu-gray-500">
            Live Gemini model availability, complexity-based tier routing, and
            downward free-tier cascade order.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunProbe}
          disabled={probing || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slu-blue px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slu-blue-dark disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          <ArrowsClockwise
            size={18}
            className={cn(probing && "animate-spin")}
          />
          {probing ? "Probing Gemini..." : "Run Live Probe"}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <WarningCircle size={20} weight="fill" className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Gemini probe / load error</p>
            <p className="mt-0.5 text-rose-700">{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-3 rounded-2xl border border-slu-gray-200 bg-white p-8 text-sm text-slu-gray-500">
          <Spinner size={20} className="animate-spin text-slu-blue" />
          Loading operational Gemini model registry...
        </div>
      ) : registry ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slu-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slu-gray-400">
                  Simple Prompts
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  flash-lite tier
                </span>
              </div>
              <p className="mt-2 font-mono text-base font-bold text-slu-black">
                {registry.selected.simple ?? "None operational"}
              </p>
              <p className="mt-2 text-xs text-slu-gray-500">
                Cascade:{" "}
                <span className="font-mono">
                  {payload?.cascades.simple.join(" → ") || "—"}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slu-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slu-gray-400">
                  Complex Prompts
                </span>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                  flash tier
                </span>
              </div>
              <p className="mt-2 font-mono text-base font-bold text-slu-black">
                {registry.selected.complex ?? "None operational"}
              </p>
              <p className="mt-2 text-xs text-slu-gray-500">
                Cascade:{" "}
                <span className="font-mono">
                  {payload?.cascades.complex.join(" → ") || "—"}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slu-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slu-gray-400">
                  Last Health Check
                </span>
                <span className="rounded-full bg-slu-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-slu-gray-600">
                  {registry.source}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-2 text-base font-bold text-slu-black">
                <Lightning size={18} weight="fill" className="text-slu-blue" />
                {operationalCount} / {models.length} operational
              </p>
              <p className="mt-2 text-xs text-slu-gray-500">
                Updated {formatTimestamp(registry.updatedAt)} ·{" "}
                {registry.totalListed} listed by API · Cron secret{" "}
                {payload?.cronSecretConfigured ? "set" : "missing"}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slu-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slu-gray-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <Cpu size={18} className="text-slu-blue" />
                <h2 className="font-semibold text-slu-black">
                  Probed Gemini Candidates
                </h2>
              </div>
              <span className="text-xs text-slu-gray-400">
                Weekly cron: Sundays 00:00 UTC
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slu-gray-100 bg-slu-gray-50 text-xs font-semibold uppercase tracking-wide text-slu-gray-500">
                  <tr>
                    <th className="px-5 py-3">Model</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">HTTP</th>
                    <th className="px-4 py-3">Latency</th>
                    <th className="px-4 py-3">Checked</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slu-gray-100">
                  {models.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-8 text-center text-slu-gray-400"
                      >
                        No probed models recorded yet. Click &ldquo;Run Live
                        Probe&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    models.map((m) => (
                      <tr key={m.id} className="hover:bg-slu-gray-50/60">
                        <td className="px-5 py-3">
                          <div className="font-mono text-xs font-semibold text-slu-black">
                            {m.id}
                          </div>
                          {m.displayName && (
                            <div className="text-xs text-slu-gray-400">
                              {m.displayName}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              TIER_BADGE_CLASS[m.tier]
                            )}
                          >
                            {m.tier}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {m.operational ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle size={14} weight="fill" />
                              Operational
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                              <WarningCircle size={14} weight="fill" />
                              Unavailable
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slu-gray-600">
                          {m.statusCode ?? "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slu-gray-600">
                          {m.latencyMs !== undefined ? `${m.latencyMs}ms` : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-slu-gray-500">
                          {formatTimestamp(m.lastCheckedAt)}
                        </td>
                        <td
                          className="max-w-xs truncate px-5 py-3 text-xs text-slu-gray-500"
                          title={m.error}
                        >
                          {m.error ?? "OK"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
