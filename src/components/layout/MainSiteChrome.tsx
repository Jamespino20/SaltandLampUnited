"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { SmoothScroll } from "@/components/animation/SmoothScroll";
import { LightOrb } from "@/components/animation/LightOrb";
import { ScrollProgress } from "@/components/animation/ScrollProgress";
import { PageTransition } from "@/components/transition/PageTransition";
import { LampyWidget } from "./LampyWidget";
import { PrayerWidget } from "@/components/widgets/PrayerWidget";
import { MaintenanceCheck } from "@/components/MaintenanceCheck";
import { ChristmasDecor } from "./ChristmasDecor";

export function MainSiteChrome({
  children,
  isDecember = false,
}: {
  children: React.ReactNode;
  isDecember?: boolean;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isLogin = pathname.startsWith("/login");
  const isFullChat = pathname.startsWith("/chat");

  if (isAdmin || isLogin || isFullChat) {
    return <>{children}</>;
  }

  return (
    <MaintenanceCheck>
      {isDecember && <ChristmasDecor />}
      <ScrollProgress />
      <LightOrb />
      <SmoothScroll>
        <PageTransition>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </PageTransition>
      </SmoothScroll>
      {!isFullChat && <LampyWidget />}
      <PrayerWidget />
    </MaintenanceCheck>
  );
}
