"use client";

import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react";
import { brand } from "@/lib/brand";
import { useTranslations } from "next-intl";

export default function TermsPage() {
  const t = useTranslations("terms");
  const tCommon = useTranslations("common");
  const tFooter = useTranslations("footer");
  const values = {
    appName: brand.name,
    shortName: brand.shortName,
    description: tCommon("description"),
    independenceNote: tFooter("independence"),
  };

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
        <p>{t("intro", { appName: values.appName, shortName: values.shortName })}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section1Title")}</h2>
        <p>{t("section1Text")}</p>

        <h2 className="text-xl font-bold text-slu-black">
          {t("section2Title", { shortName: values.shortName })}
        </h2>
        <p>{t("section2Text", values)}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section3Title")}</h2>
        <p>{t("section3Intro")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{t("section3Law")}</li>
          <li>{t("section3Content")}</li>
          <li>{t("section3Impersonate")}</li>
          <li>{t("section3Access")}</li>
          <li>{t("section3Bots")}</li>
        </ul>

        <h2 className="text-xl font-bold text-slu-black">{t("section4Title")}</h2>
        <p>{t("section4Intro")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{t("section4Own")}</li>
          <li>{t("section4License", { shortName: values.shortName })}</li>
          <li>{t("section4Edit")}</li>
          <li>{t("section4Review")}</li>
        </ul>

        <h2 className="text-xl font-bold text-slu-black">{t("section5Title")}</h2>
        <p>{t("section5Text", { shortName: values.shortName })}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section6Title")}</h2>
        <p>{t("section6Text", { appName: values.appName })}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section7Title")}</h2>
        <p>{t("section7Text", { shortName: values.shortName })}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section8Title")}</h2>
        <p>{t("section8Text", { shortName: values.shortName })}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section9Title")}</h2>
        <p>{t("section9Text")}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section10Title")}</h2>
        <p>{t("section10Text")}</p>

        <h2 className="text-xl font-bold text-slu-black">{t("section11Title")}</h2>
        <p>{t("section11Text")}</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>{t("contactPhone")}: {brand.phones[0]}</li>
          <li>{t("contactFacebook")}: <a href={brand.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-slu-blue hover:underline">{brand.name}</a></li>
          <li>{t("contactLocation")}: {brand.city}</li>
        </ul>
      </div>
    </section>
  );
}
