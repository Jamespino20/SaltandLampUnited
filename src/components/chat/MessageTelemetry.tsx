"use client";

import { useState } from "react";
import { CaretDown, CaretUp, Cpu, Clock, Gauge } from "@phosphor-icons/react";

export interface MessageTelemetryProps {
  modelUsed?: string;
  durationMs?: number;
  tokensPerSecond?: number | null;
  thinkingLogs?: string[];
  compact?: boolean;
}

function formatDuration(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

export function MessageTelemetry({
  modelUsed,
  durationMs,
  tokensPerSecond,
  thinkingLogs,
  compact = false,
}: MessageTelemetryProps) {
  const [expanded, setExpanded] = useState(false);

  const hasStats =
    Boolean(modelUsed) ||
    durationMs !== undefined ||
    (tokensPerSecond !== undefined && tokensPerSecond !== null) ||
    (thinkingLogs && thinkingLogs.length > 0);

  if (!hasStats) return null;

  return (
    <div
      className={`mt-2.5 border-t border-slu-gray-200/80 pt-2 ${
        compact ? "text-[10px]" : "text-[11px]"
      } text-slu-gray-500`}
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {modelUsed && (
          <span className="inline-flex items-center gap-1 rounded bg-slu-gray-100 px-1.5 py-0.5 font-mono font-medium text-slu-gray-700">
            <Cpu size={11} />
            {modelUsed}
          </span>
        )}
        {durationMs !== undefined && (
          <span className="inline-flex items-center gap-1">
            <Clock size={11} />
            {formatDuration(durationMs)}
          </span>
        )}
        {tokensPerSecond !== undefined && tokensPerSecond !== null && (
          <span className="inline-flex items-center gap-1 font-mono">
            <Gauge size={11} />
            {tokensPerSecond} tkn/s
          </span>
        )}
        {thinkingLogs && thinkingLogs.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="ml-auto inline-flex items-center gap-1 font-medium text-slu-blue hover:underline cursor-pointer"
          >
            Thinking logs ({thinkingLogs.length})
            {expanded ? <CaretUp size={11} /> : <CaretDown size={11} />}
          </button>
        )}
      </div>

      {expanded && thinkingLogs && thinkingLogs.length > 0 && (
        <div className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-lg border border-slu-gray-200 bg-slu-gray-50 p-2 font-mono text-[10px] leading-relaxed text-slu-gray-600">
          {thinkingLogs.map((entry, idx) => (
            <div key={idx} className="whitespace-pre-wrap break-words">
              {entry}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
