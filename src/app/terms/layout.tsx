import type { Metadata } from "next";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Terms of Service | ${brand.name}`,
  description: `Terms and conditions for using the ${brand.name} website and community platform.`,
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
