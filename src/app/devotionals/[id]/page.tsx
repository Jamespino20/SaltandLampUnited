"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Calendar, User, BookOpen, ArrowLeft } from "@phosphor-icons/react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
interface Devotional {
  id: string;
  title: string;
  titleFil?: string | null;
  description?: string | null;
  descriptionFil?: string | null;
  content: string;
  contentFil?: string | null;
  author?: string;
  scriptureRef?: string;
  imageUrl?: string;
  publishedAt: string;
}

export default function DevotionalPage() {
  const t = useTranslations("devotionals");
  const locale = useLocale();
  const isFil = locale === "fil";
  const params = useParams();
  const router = useRouter();
  const [devotional, setDevotional] = useState<Devotional | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/devotionals/${params.id}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setDevotional(res.data);
        } else {
          setError("Devotional not found");
        }
      })
      .catch(() => setError("Failed to load devotional"))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-6 w-32 rounded bg-slu-gray-200" />
          <div className="h-64 rounded-2xl bg-slu-gray-200" />
          <div className="h-8 w-3/4 rounded bg-slu-gray-200" />
          <div className="space-y-3">
            <div className="h-4 rounded bg-slu-gray-200" />
            <div className="h-4 rounded bg-slu-gray-200" />
            <div className="h-4 w-2/3 rounded bg-slu-gray-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !devotional) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <BookOpen className="mx-auto mb-4 text-slu-gray-400" size={48} />
        <h1 className="mb-2 text-2xl font-bold text-slu-black">{error || "Not found"}</h1>
        <Link
          href="/devotionals"
          className="mt-4 inline-flex items-center gap-2 text-slu-blue hover:underline"
        >
          <ArrowLeft size={16} /> {t("backToList")}
        </Link>
      </div>
    );
  }

  const date = new Date(devotional.publishedAt);
  const title = isFil && devotional.titleFil ? devotional.titleFil : devotional.title;
  const description = isFil && devotional.descriptionFil ? devotional.descriptionFil : devotional.description;
  const content = isFil && devotional.contentFil ? devotional.contentFil : devotional.content;

  return (
      <article className="mx-auto max-w-3xl px-4 py-12">
        {/* Back link */}
        <Link
          href="/devotionals"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slu-gray-500 transition-colors hover:text-slu-black"
        >
          <ArrowLeft size={16} /> {t("backToList")}
        </Link>

        {/* Hero image */}
        {devotional.imageUrl && (
          <div className="mb-8 overflow-hidden rounded-2xl">
            <img
              src={devotional.imageUrl}
              alt={title}
              className="h-auto w-full object-cover"
            />
          </div>
        )}

        {/* Meta */}
        <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-slu-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={14} />
            {date.toLocaleDateString("en-US", {
              timeZone: "Asia/Manila",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
          {devotional.author && (
            <span className="inline-flex items-center gap-1.5">
              <User size={14} />
              {devotional.author}
            </span>
          )}
        </div>

        {/* Title */}
        <h1 className="mb-4 text-3xl font-bold text-slu-black sm:text-4xl">
          {title}
        </h1>

        {/* Scripture reference */}
        {description && (
          <p className="mb-4 text-lg leading-relaxed text-slu-gray-600">
            {description}
          </p>
        )}
        {devotional.scriptureRef && (
          <p className="mb-6 text-base italic text-slu-gray-600">
            &ldquo;{devotional.scriptureRef}&rdquo;
          </p>
        )}

        {/* Content */}
        <div
          className="resource-content text-slu-gray-700"
          data-lenis-prevent
          dangerouslySetInnerHTML={{ __html: content }}
        />
      </article>
  );
}
