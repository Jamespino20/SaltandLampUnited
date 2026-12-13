"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface TypableOption {
  value: string;
  label: string;
  keywords?: string;
  group?: string;
}

interface TypableSelectProps {
  options: TypableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  inputClassName?: string;
}

export function TypableSelect({
  options,
  value,
  onChange,
  placeholder = "Type to search...",
  ariaLabel,
  className,
  inputClassName,
}: TypableSelectProps) {
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const matches = options.filter((opt) => {
      const hay = `${opt.label} ${opt.keywords ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
    // Prioritize exact and prefix matches so typing "6" puts "6" before "16".
    return [...matches].sort((a, b) => {
      const al = a.label.toLowerCase();
      const bl = b.label.toLowerCase();
      const aExact = al === q ? 0 : al.startsWith(q) ? 1 : 2;
      const bExact = bl === q ? 0 : bl.startsWith(q) ? 1 : 2;
      return aExact - bExact;
    });
  }, [options, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const commit = (option: TypableOption) => {
    onChange(option.value);
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) commit(target);
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
      inputRef.current?.blur();
    }
  };

  const displayValue = open ? query : selectedOption?.label ?? "";
  let lastGroup: string | undefined;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={ariaLabel}
          value={displayValue}
          placeholder={selectedOption?.label || placeholder}
          onFocus={() => {
            setOpen(true);
            setQuery("");
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            "w-full rounded-xl border border-slu-gray-200 bg-[#F0F0F0] py-2.5 pl-3 pr-8 text-sm text-slu-black placeholder:text-slu-gray-500 focus:border-slu-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-slu-blue/20",
            inputClassName
          )}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle options"
          onClick={() => {
            if (open) {
              setOpen(false);
              setQuery("");
            } else {
              setOpen(true);
              setQuery("");
              inputRef.current?.focus();
            }
          }}
          className="absolute right-2 rounded p-1 text-slu-gray-500 hover:text-slu-black cursor-pointer"
        >
          <CaretDown
            size={14}
            className={cn("transition-transform", open && "rotate-180")}
          />
        </button>
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slu-gray-200 bg-white py-1 shadow-lg"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-xs text-slu-gray-400">
              No matches found
            </li>
          ) : (
            filtered.map((opt, idx) => {
              const showGroup = opt.group && opt.group !== lastGroup;
              if (opt.group) lastGroup = opt.group;
              const isSelected = opt.value === value;
              const isActive = idx === activeIndex;

              return (
                <li key={`${opt.group ?? ""}-${opt.value}`}>
                  {showGroup && (
                    <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-slu-gray-400">
                      {opt.group}
                    </div>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => {
                      // Commit on mousedown so blur doesn't swallow the selection.
                      e.preventDefault();
                      commit(opt);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                      isActive ? "bg-slu-blue/10 text-slu-blue" : "text-slu-black hover:bg-slu-gray-50",
                      isSelected && "font-semibold"
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check size={14} className="shrink-0 text-slu-blue" />
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
