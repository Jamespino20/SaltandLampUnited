"use client";

import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react";
import { brand } from "@/lib/brand";
import { useTranslations } from "next-intl";

/** Bold the "Lead:" prefix of "Lead: rest of sentence" strings. */
function lead(text: string): React.ReactNode {
  const idx = text.indexOf(":");
  if (idx <= 0) return text;
  return (
    <>
      <strong>{text.slice(0, idx + 1)}</strong>
      {text.slice(idx + 1)}
    </>
  );
}

export default function PrivacyPage() {
  const t = useTranslations("privacy");
  const tCommon = useTranslations("common");
  const values = { appName: brand.name, shortName: brand.shortName };

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slu-gray-500 transition-colors hover:text-slu-black"
      >
        <ArrowLeft size={16} /> {tCommon("back")}
      </Link>

      <h1 className="mb-2 text-3xl font-bold text-slu-black sm:text-4xl">{t("title")}</h1>
      <p className="mb-8 text-sm text-slu-gray-500">{t("effectiveDate")}</p>

      <div className="prose-slu space-y-6 text-slu-gray-700">
        <p>{t("intro", values)}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section1Title")}</h2>
        <p>{t("section1Intro")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{lead(t("section1Personal"))}</li>
          <li>{lead(t("section1Content"))}</li>
          <li>{lead(t("section1Usage"))}</li>
          <li>{lead(t("section1Chat"))}</li>
        </ul>

        <h2 className="text-xl font-bold text-slu-black">{t("section2Title")}</h2>
        <p>{t("section2Intro")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{t("section2Operate", values)}</li>
          <li>{t("section2Display")}</li>
          <li>{t("section2Respond")}</li>
          <li>{t("section2Improve")}</li>
          <li>{t("section2Communicate")}</li>
          <li>{t("section2Chat")}</li>
        </ul>

        <h2 className="text-xl font-bold text-slu-black">{t("section3Title")}</h2>
        <p>{t("section3Text")}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section4Title")}</h2>
        <p>{t("section4Text")}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section5Title")}</h2>
        <p>{t("section5Intro")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{lead(t("section5Analytics"))}</li>
          <li>{lead(t("section5Hosting"))}</li>
        </ul>

        <h2 className="text-xl font-bold text-slu-black">{t("section6Title")}</h2>
        <p>{t("section6Text", values)}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section7Title")}</h2>
        <p>{t("section7Intro")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{t("section7Access")}</li>
          <li>{t("section7Correct")}</li>
          <li>{t("section7Remove")}</li>
          <li>{t("section7OptOut")}</li>
        </ul>

        <h2 className="text-xl font-bold text-slu-black">{t("section8Title")}</h2>
        <p>{t("section8Text")}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section9Title")}</h2>
        <p>{t("section9Text")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{t("contactPhone")}: {brand.phones[0]}</li>
          <li>{t("contactFacebook")}: <a href={brand.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-slu-blue hover:underline">{brand.name}</a></li>
          <li>{t("contactLocation")}: {brand.city}</li>
        </ul>
      </div>
    </section>
  );
}
