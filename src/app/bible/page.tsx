"use client";

import { useState, useEffect, useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  BookOpen,
  CaretLeft,
  CaretRight,
  SpinnerGap,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { WaveTransition } from "@/components/sections/WaveTransition";
import { TypableSelect, type TypableOption } from "@/components/ui/TypableSelect";
import {
  BOOKS,
  TRANSLATIONS,
  getBookById,
  getChapterVerseCount,
} from "@/lib/bible-data";
import { parseReference } from "@/lib/bible-ref";
import type { PhraseCandidate } from "@/app/api/bible/phrase/route";

const API = "https://api.midvash.com/v1";

interface VerseData {
  verse: number;
  text: string;
}

interface PassageData {
  reference: string;
  verses: VerseData[];
  translation: string;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Wrap matching words in <mark>; plain text when no words match. */
function renderHighlighted(text: string, words: string[]): ReactNode {
  if (words.length === 0) return text;
  const lower = new Set(words.map((w) => w.toLowerCase()));
  const pattern = new RegExp(`(${words.map(escapeRegExp).join("|")})`, "gi");
  return text.split(pattern).map((part, i) =>
    lower.has(part.toLowerCase()) ? (
      <mark
        key={i}
        className="rounded bg-amber-200/70 px-0.5 text-inherit"
      >
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default function BiblePage() {
  const t = useTranslations("bible");
  const [translation, setTranslation] = useState("niv");
  const [selectedBook, setSelectedBook] = useState("john");
  const [chapter, setChapter] = useState(3);
  const [verseStart, setVerseStart] = useState<number | null>(null);
  const [verseEnd, setVerseEnd] = useState<number | null>(null);
  const [passage, setPassage] = useState<PassageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [customRef, setCustomRef] = useState("");
  const [refError, setRefError] = useState<string | null>(null);
  const [phrase, setPhrase] = useState("");
  const [phraseLoading, setPhraseLoading] = useState(false);
  const [candidates, setCandidates] = useState<PhraseCandidate[]>([]);
  const [highlightWords, setHighlightWords] = useState<string[]>([]);

  const currentBook = getBookById(selectedBook);
  const exactChapterVerses = getChapterVerseCount(selectedBook, chapter);
  const [apiChapterVerses, setApiChapterVerses] = useState<number | null>(null);
  const maxVerse = apiChapterVerses ?? exactChapterVerses;

  const translationOptions: TypableOption[] = useMemo(
    () =>
      TRANSLATIONS.map((v) => ({
        value: v.id,
        label: `${v.name} - ${v.title}`,
        keywords: `${v.id} ${v.lang}`,
      })),
    []
  );

  const bookOptions: TypableOption[] = useMemo(
    () =>
      BOOKS.map((b) => ({
        value: b.id,
        label: b.name,
        keywords: b.id,
        group: b.testament === "old" ? "Old Testament" : "New Testament",
      })),
    []
  );

  const fromVerseOptions: TypableOption[] = useMemo(
    () => [
      { value: "", label: "From" },
      ...Array.from({ length: maxVerse }, (_, i) => {
        const num = String(i + 1);
        return { value: num, label: num };
      }),
    ],
    [maxVerse]
  );

  const toVerseOptions: TypableOption[] = useMemo(
    () => [
      { value: "", label: "To" },
      ...Array.from({ length: maxVerse }, (_, i) => i + 1)
        .filter((v) => verseStart === null || v >= verseStart)
        .map((v) => {
          const num = String(v);
          return { value: num, label: num };
        }),
    ],
    [maxVerse, verseStart]
  );

  async function fetchPassage() {
    setLoading(true);
    setRefError(null);
    try {
      let url: string;
      if (customRef.trim()) {
        // Zero-latency local validation first: exact references skip /parse.
        const local = parseReference(customRef.trim());
        if (!local.ok && local.kind === "out-of-range") {
          setRefError(local.error);
          setPassage(null);
          return;
        }
        if (local.ok) {
          const r = local.ref;
          url = `${API}/${translation}/${r.bookId}/${r.chapter}${r.verseStart !== null ? `/${r.verseStart}${r.verseEnd !== null && r.verseEnd !== r.verseStart ? `-${r.verseEnd}` : ""}` : ""}`;
        } else {
          const parsed = await fetch(
            `${API}/parse?q=${encodeURIComponent(customRef.trim())}`
          );
          const parsedData = await parsed.json();
          if (parsedData.data) {
            const d = parsedData.data;
            url = `${API}/${translation}/${d.book_slug}/${d.chapter}${d.verse_start ? `/${d.verse_start}${d.verse_end && d.verse_end !== d.verse_start ? `-${d.verse_end}` : ""}` : ""}`;
          } else {
            throw new Error("Could not parse reference");
          }
        }
      } else if (verseStart !== null && verseEnd !== null && verseEnd !== verseStart) {
        url = `${API}/${translation}/${selectedBook}/${chapter}/${verseStart}-${verseEnd}`;
      } else if (verseStart !== null) {
        url = `${API}/${translation}/${selectedBook}/${chapter}/${verseStart}`;
      } else {
        url = `${API}/${translation}/${selectedBook}/${chapter}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error("Passage not found");
      const data = await res.json();
      if (!data.data) throw new Error("No data");

      const d = data.data;
      const meta = data.meta;
      const verses: VerseData[] = [];

      if (d.verses && Array.isArray(d.verses)) {
        d.verses.forEach((text: string, i: number) => {
          verses.push({
            verse: (d.verse || 1) + i,
            text: text.trim(),
          });
        });
      } else if (d.text) {
        verses.push({ verse: d.verse || 1, text: d.text.trim() });
      }

      const bookName = currentBook?.name || d.bookName || selectedBook;
      const refDisplay = meta?.reference || d.reference || customRef || `${bookName} ${chapter}`;

      // Only trust API verse total for exact upper bound when fetching a full chapter.
      if (!customRef.trim() && verseStart === null) {
        const fullCount = meta?.total || d.verses?.length || verses.length;
        setApiChapterVerses(fullCount > 0 ? fullCount : null);
      }

      setPassage({
        reference: refDisplay,
        verses,
        translation: TRANSLATIONS.find((t) => t.id === translation)?.name || translation,
      });
    } catch {
      setPassage(null);
    } finally {
      setLoading(false);
    }
  }

  async function submitPhrase() {
    const text = phrase.trim();
    if (!text || phraseLoading) return;
    setPhraseLoading(true);
    setCandidates([]);
    try {
      const res = await fetch("/api/bible/phrase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phrase: text }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.candidates)) {
        setCandidates(data.data.candidates);
        const words = Array.from(
          new Set(
            text
              .toLowerCase()
              .split(/[^a-z']+/)
              .filter((w) => w.length > 3)
          )
        );
        setHighlightWords(words);
      }
    } catch {
      // stay silent — user can still browse manually
    } finally {
      setPhraseLoading(false);
    }
  }

  function applyCandidate(c: PhraseCandidate) {
    setSelectedBook(c.bookId);
    setChapter(c.chapter);
    setVerseStart(c.verseStart);
    setVerseEnd(c.verseEnd ?? c.verseStart);
    setCustomRef("");
    setRefError(null);
  }

  useEffect(() => {
    setApiChapterVerses(null);
  }, [selectedBook, chapter]);

  useEffect(() => {
    if (!customRef.trim()) {
      fetchPassage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBook, chapter, translation, verseStart, verseEnd]);

  function prevChapter() {
    setVerseStart(null);
    setVerseEnd(null);
    if (chapter > 1) {
      setChapter(chapter - 1);
    } else {
      const idx = BOOKS.findIndex((b) => b.id === selectedBook);
      if (idx > 0) {
        setSelectedBook(BOOKS[idx - 1].id);
        setChapter(BOOKS[idx - 1].chapters);
      }
    }
  }

  function nextChapter() {
    setVerseStart(null);
    setVerseEnd(null);
    if (currentBook && chapter < currentBook.chapters) {
      setChapter(chapter + 1);
    } else {
      const idx = BOOKS.findIndex((b) => b.id === selectedBook);
      if (idx < BOOKS.length - 1) {
        setSelectedBook(BOOKS[idx + 1].id);
        setChapter(1);
      }
    }
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#0A0A0A]">
        <div
          aria-hidden
          className="absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-slu-blue/30 blur-3xl"
        />
        <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
          <h1 className="text-4xl font-bold text-white sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/70">
            {t("subtitle")}
          </p>
        </div>
      </section>

      <WaveTransition from="dark" to="light" />

      <section className="bg-[#F0F0F0] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slu-gray-200 bg-white p-6 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Translation */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slu-black">
                  {t("selectVersion")}
                </label>
                <TypableSelect
                  options={translationOptions}
                  value={translation}
                  onChange={setTranslation}
                  placeholder="Type version (e.g. NIV, BNB)..."
                  ariaLabel={t("selectVersion")}
                />
              </div>

              {/* Book */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slu-black">
                  {t("selectBook")}
                </label>
                <TypableSelect
                  options={bookOptions}
                  value={selectedBook}
                  onChange={(bookId) => {
                    setSelectedBook(bookId);
                    setChapter(1);
                    setVerseStart(null);
                    setVerseEnd(null);
                    setCustomRef("");
                  }}
                  placeholder="Type book (e.g. Malachi, John)..."
                  ariaLabel={t("selectBook")}
                />
              </div>

              {/* Chapter */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slu-black">
                  {t("selectChapter")}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevChapter}
                    className="rounded-lg border border-slu-gray-200 p-2 text-slu-gray-500 hover:bg-slu-gray-100"
                  >
                    <CaretLeft size={16} />
                  </button>
                  <span className="min-w-[3rem] text-center text-sm font-semibold text-slu-black">
                    {chapter}
                  </span>
                  <button
                    type="button"
                    onClick={nextChapter}
                    className="rounded-lg border border-slu-gray-200 p-2 text-slu-gray-500 hover:bg-slu-gray-100"
                  >
                    <CaretRight size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Verse range picker */}
            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setVerseStart(null); setVerseEnd(null); }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    verseStart === null
                      ? "bg-slu-blue text-white"
                      : "bg-slu-gray-100 text-slu-gray-600 hover:bg-slu-gray-200"
                  }`}
                >
                  Full Chapter
                </button>
                <TypableSelect
                  options={fromVerseOptions}
                  value={verseStart !== null ? String(verseStart) : ""}
                  onChange={(val) => {
                    const v = val ? Number(val) : null;
                    setVerseStart(v);
                    if (v !== null && (verseEnd === null || verseEnd < v)) {
                      setVerseEnd(v);
                    }
                  }}
                  placeholder="From"
                  ariaLabel="From verse"
                  className="w-24"
                  inputClassName="rounded-lg py-1.5 pl-2.5 pr-7 text-xs"
                />
                <span className="text-xs text-slu-gray-400">to</span>
                <TypableSelect
                  options={toVerseOptions}
                  value={verseEnd !== null ? String(verseEnd) : ""}
                  onChange={(val) => {
                    const v = val ? Number(val) : null;
                    setVerseEnd(v);
                  }}
                  placeholder="To"
                  ariaLabel="To verse"
                  className="w-24"
                  inputClassName="rounded-lg py-1.5 pl-2.5 pr-7 text-xs"
                />
                <span className="text-xs text-slu-gray-400">
                  ({maxVerse} {maxVerse === 1 ? "verse" : "verses"})
                </span>
              </div>
            </div>

            {/* Custom reference input */}
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={customRef}
                onChange={(e) => setCustomRef(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchPassage()}
                placeholder={t("enterReference") || "e.g. john 3:16-18, psalm 23"}
                className="flex-1 rounded-xl border border-slu-gray-200 bg-[#F0F0F0] px-4 py-2.5 text-sm text-slu-black placeholder:text-slu-gray-400 focus:border-slu-blue focus:outline-none focus:ring-2 focus:ring-slu-blue/20"
              />
              <button
                type="button"
                onClick={fetchPassage}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-slu-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slu-blue-dark disabled:opacity-50"
              >
                {loading ? (
                  <SpinnerGap size={16} className="animate-spin" />
                ) : (
                  <MagnifyingGlass size={16} />
                )}
                {t("read") || "Read"}
              </button>
            </div>
            {refError && (
              <p className="mt-2 text-xs font-medium text-rose-600">{refError}</p>
            )}

            {/* Find by phrase */}
            <div className="mt-4 border-t border-slu-gray-100 pt-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitPhrase()}
                  placeholder={'Find by phrase, e.g. "do not fear"'}
                  className="flex-1 rounded-xl border border-slu-gray-200 bg-[#F0F0F0] px-4 py-2.5 text-sm text-slu-black placeholder:text-slu-gray-400 focus:border-slu-blue focus:outline-none focus:ring-2 focus:ring-slu-blue/20"
                />
                <button
                  type="button"
                  onClick={submitPhrase}
                  disabled={phraseLoading || !phrase.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-slu-blue/10 px-5 py-2.5 text-sm font-semibold text-slu-blue transition-colors hover:bg-slu-blue/20 disabled:opacity-50"
                >
                  {phraseLoading ? (
                    <SpinnerGap size={16} className="animate-spin" />
                  ) : (
                    <MagnifyingGlass size={16} />
                  )}
                  Find
                </button>
              </div>
              {candidates.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {candidates.map((c) => (
                    <button
                      key={c.reference}
                      type="button"
                      onClick={() => applyCandidate(c)}
                      className="rounded-full border border-slu-blue/30 bg-slu-blue/5 px-3 py-1.5 text-xs font-semibold text-slu-blue transition-colors hover:bg-slu-blue hover:text-white"
                    >
                      {c.reference}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Passage display */}
          <div className="mt-6 rounded-2xl border border-slu-gray-200 bg-white p-8 shadow-sm">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-slu-gray-500">
                <SpinnerGap size={20} className="animate-spin" />
                {t("loadingPassage") || "Loading..."}
              </div>
            ) : passage && passage.verses.length > 0 ? (
              <div>
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slu-black">
                    {passage.reference}
                  </h2>
                  <span className="rounded-full bg-slu-blue/10 px-3 py-1 text-xs font-semibold text-slu-blue">
                    {passage.translation}
                  </span>
                </div>
                <div className="space-y-1">
                  {passage.verses.map((verse) => (
                    <p key={verse.verse} className="text-base leading-relaxed text-slu-gray-700">
                      <sup className="mr-1 text-xs font-bold text-slu-blue">
                        {verse.verse}
                      </sup>
                      {renderHighlighted(verse.text, highlightWords)}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slu-blue/10 text-slu-blue">
                  <BookOpen size={28} />
                </div>
                <p className="font-semibold text-slu-black">
                  {t("noPassage") || "Select a book and chapter to start reading."}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
