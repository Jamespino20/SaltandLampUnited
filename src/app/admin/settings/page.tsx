"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { GearSix, Users, Globe, Bell, Warning, ArrowRight, Translate, Database, ShieldCheck, ShieldStar, Cpu } from "@phosphor-icons/react";

const settingSections = [
  {
    icon: Users,
    title: "Team Management",
    description: "Manage admin users and roles.",
    href: "/admin/settings/team",
  },
  {
    icon: Globe,
    title: "Site Configuration",
    description: "Site name, description, and public settings.",
    href: "/admin/settings/site-config",
  },
  {
    icon: Translate,
    title: "Translations",
    description: "Edit site text and language content.",
    href: "/admin/translations",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Email and push notification preferences.",
    href: "/admin/settings/notifications",
  },
  {
    icon: Warning,
    title: "Advanced",
    description: "Cache, maintenance mode, and system settings.",
    href: "/admin/settings/advanced",
  },
  {
    icon: Database,
    title: "Database",
    description: "Manage database content and records.",
    href: "/admin/database",
  },
  {
    icon: ShieldCheck,
    title: "Audit Log",
    description: "View system activity and change history.",
    href: "/admin/audit",
  },
  {
    icon: ShieldStar,
    title: "Roles",
    description: "Manage user roles and permissions.",
    href: "/admin/roles",
  },
  {
    icon: Cpu,
    title: "AI Models",
    description: "Inspect live Gemini model availability, routing, and probes.",
    href: "/admin/ai",
    adminOnly: true,
  },
];

export default function SettingsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const visibleSections = settingSections.filter(
    (s) => !("adminOnly" in s && s.adminOnly) || isAdmin
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slu-black">Settings</h1>
        <p className="text-sm text-slu-gray-500">
          Configure your admin panel and site settings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {visibleSections.map((section) => {
          const content = (
            <>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slu-gray-100 text-slu-gray-500">
                <section.icon size={20} />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slu-black">{section.title}</h3>
                <p className="mt-0.5 text-sm text-slu-gray-500">
                  {section.description}
                </p>
              </div>
              {section.href ? (
                <ArrowRight size={16} className="mt-1 shrink-0 text-slu-gray-300" />
              ) : (
                <span className="shrink-0 rounded-full bg-slu-gray-100 px-2.5 py-0.5 text-xs font-medium text-slu-gray-500">
                  Coming soon
                </span>
              )}
            </>
          );

          const baseClass = "flex items-start gap-4 rounded-2xl border bg-white p-5 shadow-sm transition-all";

          if (section.href) {
            return (
              <Link
                key={section.title}
                href={section.href}
                className={`${baseClass} border-slu-gray-200 hover:border-slu-gray-300 hover:shadow-md`}
              >
                {content}
              </Link>
            );
          }

          return (
            <div
              key={section.title}
              className={`${baseClass} border-slu-gray-200 opacity-60`}
            >
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
