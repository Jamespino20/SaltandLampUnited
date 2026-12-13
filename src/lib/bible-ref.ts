import { BOOKS, getChapterVerseCount } from "./bible-data";

export interface ParsedReference {
  bookId: string;
  bookName: string;
  chapter: number;
  verseStart: number | null;
  verseEnd: number | null;
  /** Canonical display, e.g. "John 3:16-18" */
  display: string;
}

export type ParseResult =
  | { ok: true; ref: ParsedReference }
  | { ok: false; kind: "invalid" | "out-of-range"; error: string };

// Normalized (lowercase, alphanumeric-only) alias -> book id.
const ALIASES: Record<string, string> = {
  gen: "genesis", ge: "genesis", gn: "genesis", genesis: "genesis",
  exo: "exodus", ex: "exodus", exod: "exodus", exodus: "exodus",
  lev: "leviticus", le: "leviticus", lv: "leviticus", leviticus: "leviticus",
  num: "numbers", nu: "numbers", nm: "numbers", numbers: "numbers",
  deu: "deuteronomy", de: "deuteronomy", dt: "deuteronomy", deuteronomy: "deuteronomy",
  jos: "joshua", josh: "joshua", jsh: "joshua", joshua: "joshua",
  jdg: "judges", judg: "judges", jg: "judges", judges: "judges",
  rut: "ruth", ru: "ruth", ruth: "ruth",
  "1sa": "1-samuel", "1sam": "1-samuel", "1sm": "1-samuel", "1samuel": "1-samuel",
  "2sa": "2-samuel", "2sam": "2-samuel", "2sm": "2-samuel", "2samuel": "2-samuel",
  "1ki": "1-kings", "1kgs": "1-kings", "1k": "1-kings", "1kings": "1-kings",
  "2ki": "2-kings", "2kgs": "2-kings", "2k": "2-kings", "2kings": "2-kings",
  "1ch": "1-chronicles", "1chr": "1-chronicles", "1chron": "1-chronicles", "1chronicles": "1-chronicles",
  "2ch": "2-chronicles", "2chr": "2-chronicles", "2chron": "2-chronicles", "2chronicles": "2-chronicles",
  ezr: "ezra", ez: "ezra", ezra: "ezra",
  neh: "nehemiah", ne: "nehemiah", nehemiah: "nehemiah",
  est: "esther", es: "esther", esther: "esther",
  job: "job", jb: "job",
  psa: "psalms", ps: "psalms", psalm: "psalms", pslm: "psalms", psalms: "psalms",
  pro: "proverbs", pr: "proverbs", prov: "proverbs", prv: "proverbs", proverbs: "proverbs",
  ecc: "ecclesiastes", ec: "ecclesiastes", eccl: "ecclesiastes", qoh: "ecclesiastes", ecclesiastes: "ecclesiastes",
  sos: "song-of-solomon", song: "song-of-solomon", songofsolomon: "song-of-solomon",
  cant: "song-of-solomon", canticles: "song-of-solomon",
  isa: "isaiah", is: "isaiah", isai: "isaiah", isaiah: "isaiah",
  jer: "jeremiah", je: "jeremiah", jr: "jeremiah", jeremiah: "jeremiah",
  lam: "lamentations", la: "lamentations", lamentations: "lamentations",
  eze: "ezekiel", ezek: "ezekiel", ezk: "ezekiel", ezekiel: "ezekiel",
  dan: "daniel", da: "daniel", dn: "daniel", daniel: "daniel",
  hos: "hosea", ho: "hosea", hosea: "hosea",
  joe: "joel", jl: "joel", joel: "joel",
  amo: "amos", am: "amos", amos: "amos",
  oba: "obadiah", ob: "obadiah", obadiah: "obadiah",
  jon: "jonah", jnh: "jonah", jonah: "jonah",
  mic: "micah", mi: "micah", micah: "micah",
  nah: "nahum", na: "nahum", nahum: "nahum",
  hab: "habakkuk", habak: "habakkuk", hb: "habakkuk", habakkuk: "habakkuk",
  zep: "zephaniah", zeph: "zephaniah", zp: "zephaniah", zephaniah: "zephaniah",
  hag: "haggai", hg: "haggai", haggai: "haggai",
  zec: "zechariah", zech: "zechariah", zc: "zechariah", zechariah: "zechariah",
  mal: "malachi", ml: "malachi", malachi: "malachi",
  mat: "matthew", mt: "matthew", matt: "matthew", matthew: "matthew",
  mar: "mark", mk: "mark", mr: "mark", mark: "mark",
  luk: "luke", lk: "luke", luke: "luke",
  joh: "john", jn: "john", jo: "john", john: "john",
  act: "acts", ac: "acts", acts: "acts",
  rom: "romans", ro: "romans", rm: "romans", romans: "romans",
  "1co": "1-corinthians", "1cor": "1-corinthians", "1corinthians": "1-corinthians",
  "2co": "2-corinthians", "2cor": "2-corinthians", "2corinthians": "2-corinthians",
  gal: "galatians", ga: "galatians", galatians: "galatians",
  eph: "ephesians", ephesians: "ephesians",
  phi: "philippians", phil: "philippians", php: "philippians", philippians: "philippians",
  col: "colossians", co: "colossians", colossians: "colossians",
  "1th": "1-thessalonians", "1thes": "1-thessalonians", "1thess": "1-thessalonians", "1thessalonians": "1-thessalonians",
  "2th": "2-thessalonians", "2thes": "2-thessalonians", "2thess": "2-thessalonians", "2thessalonians": "2-thessalonians",
  "1ti": "1-timothy", "1tim": "1-timothy", "1timothy": "1-timothy",
  "2ti": "2-timothy", "2tim": "2-timothy", "2timothy": "2-timothy",
  tit: "titus", ti: "titus", titus: "titus",
  phm: "philemon", philem: "philemon", philemon: "philemon",
  heb: "hebrews", he: "hebrews", hebrews: "hebrews",
  jam: "james", jas: "james", jm: "james", james: "james",
  "1pe": "1-peter", "1pet": "1-peter", "1peter": "1-peter",
  "2pe": "2-peter", "2pet": "2-peter", "2peter": "2-peter",
  "1jn": "1-john", "1jo": "1-john", "1john": "1-john",
  "2jn": "2-john", "2jo": "2-john", "2john": "2-john",
  "3jn": "3-john", "3jo": "3-john", "3john": "3-john",
  jud: "jude", jd: "jude", jude: "jude",
  rev: "revelation", re: "revelation", rv: "revelation", apoc: "revelation", revelation: "revelation",
};

const ORDINAL_WORDS: Record<string, string> = {
  first: "1", second: "2", third: "3", i: "1", ii: "2", iii: "3",
};

/** Resolve a book token (e.g. "jn", "1 john", "Psalm") to a book id. */
export function resolveBookId(raw: string): string | undefined {
  const key = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!key) return undefined;
  if (ALIASES[key]) return ALIASES[key];
  // Single-word prefix fallback (min 3 chars to avoid junk matches).
  if (key.length >= 3) {
    const hits = BOOKS.filter(
      (b) =>
        b.id.replace(/[^a-z0-9]/g, "").startsWith(key) ||
        b.name.toLowerCase().replace(/[^a-z0-9]/g, "").startsWith(key)
    );
    if (hits.length === 1) return hits[0].id;
  }
  return undefined;
}

const REF_RE =
  /^(?:(1|2|3|first|second|third|i|ii|iii)\s+)?([a-zA-Z.' ]+?)\s+(\d+)(?:\s*[:v.]\s*(\d+)(?:\s*[-\u2013\u2014]\s*(\d+))?)?$/;

const INVALID_MSG =
  "That doesn't look like a Bible reference. Try e.g. \u201CJohn 3:16\u201D or \u201CPsalm 23\u201D.";

/** Parse and bounds-check a reference like "John 3:16-18" or "Malachi 4". */
export function parseReference(input: string): ParseResult {
  const text = input.trim();
  if (!text) return { ok: false, kind: "invalid", error: INVALID_MSG };
  const m = text.match(REF_RE);
  if (!m) return { ok: false, kind: "invalid", error: INVALID_MSG };

  const [, ordRaw, bookRaw, chRaw, vsRaw, veRaw] = m;
  const ord = ordRaw
    ? ORDINAL_WORDS[ordRaw.toLowerCase()] ?? ordRaw
    : "";
  const bookId = resolveBookId(`${ord} ${bookRaw}`.trim());
  if (!bookId) return { ok: false, kind: "invalid", error: INVALID_MSG };

  const book = BOOKS.find((b) => b.id === bookId);
  if (!book) return { ok: false, kind: "invalid", error: INVALID_MSG };

  const chapter = Number(chRaw);
  if (chapter < 1 || chapter > book.chapters) {
    return {
      ok: false,
      kind: "out-of-range",
      error: `${book.name} has ${book.chapters} ${book.chapters === 1 ? "chapter" : "chapters"}.`,
    };
  }

  let verseStart: number | null = null;
  let verseEnd: number | null = null;
  if (vsRaw !== undefined) {
    const maxVerse = getChapterVerseCount(bookId, chapter);
    let vs = Number(vsRaw);
    let ve = veRaw !== undefined ? Number(veRaw) : vs;
    if (vs < 1 || vs > maxVerse || ve < 1 || ve > maxVerse) {
      return {
        ok: false,
        kind: "out-of-range",
        error: `${book.name} ${chapter} has only ${maxVerse} ${maxVerse === 1 ? "verse" : "verses"}.`,
      };
    }
    if (ve < vs) [vs, ve] = [ve, vs];
    verseStart = vs;
    verseEnd = ve;
  }

  const display =
    `${book.name} ${chapter}` +
    (verseStart !== null
      ? `:${verseStart}${verseEnd !== null && verseEnd !== verseStart ? `-${verseEnd}` : ""}`
      : "");

  return {
    ok: true,
    ref: { bookId, bookName: book.name, chapter, verseStart, verseEnd, display },
  };
}
