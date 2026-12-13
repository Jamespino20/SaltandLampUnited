import type { Metadata } from "next";
import localFont from "next/font/local";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { connection } from "next/server";
import { brand } from "@/lib/brand";
import { isDecemberOnServer } from "@/lib/season";
import { MainSiteChrome } from "@/components/layout/MainSiteChrome";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const aileron = localFont({
  src: [
    { path: "./fonts/Aileron-Thin.otf", weight: "100" },
    { path: "./fonts/Aileron-UltraLight.otf", weight: "200" },
    { path: "./fonts/Aileron-Light.otf", weight: "300" },
    { path: "./fonts/Aileron-Regular.otf", weight: "400" },
    { path: "./fonts/Aileron-SemiBold.otf", weight: "600" },
    { path: "./fonts/Aileron-Bold.otf", weight: "700" },
    { path: "./fonts/Aileron-Heavy.otf", weight: "800" },
    { path: "./fonts/Aileron-Black.otf", weight: "900" },
  ],
  variable: "--font-aileron",
  display: "swap",
});

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/icons/slu-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/icons/slu-180.png", sizes: "180x180", type: "image/png" },
    ],
  },
  title: `${brand.name} | Youth Fellowship`,
  description: brand.description,
  keywords: [
    "youth fellowship",
    "Christian youth",
    "Salt and Lamp United",
    "SLU",
    "Baliwag City",
    "teens",
    "tweens",
    "youth",
    "faith",
    "students",
    "purpose",
    "NU Baliwag",
    "National University Baliwag",
    "bulldogs",
    "salt",
    "lamp",
    "salt and lamp",
    "salt & lamp",
  ],
  openGraph: {
    title: `${brand.name} Fellowship`,
    description: brand.description,
    type: "website",
    siteName: brand.name,
    url: "https://saltandlampunited.vercel.app",
  },
  twitter: {
    card: "summary_large_image",
    title: `${brand.name} Fellowship`,
    description: brand.description,
  },
  metadataBase: new URL("https://saltandlampunited.vercel.app"),
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "x_toLt7B_bZkLOi6LsnFAblw0EMMvx__ZvStA__Zt4I",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  const [messages, isDecember] = await Promise.all([
    getMessages(),
    Promise.resolve(isDecemberOnServer()),
  ]);

  return (
    <html lang="en" className={aileron.variable}>
      <body className="min-h-screen bg-slu-offwhite text-slu-black antialiased">
        <NextIntlClientProvider messages={messages}>
          <MainSiteChrome isDecember={isDecember}>{children}</MainSiteChrome>
        </NextIntlClientProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
