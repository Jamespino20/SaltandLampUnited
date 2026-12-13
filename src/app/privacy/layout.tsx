import type { Metadata } from "next";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Privacy Policy | ${brand.name}`,
  description: `How ${brand.name} collects, uses, and safeguards your personal information.`,
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
