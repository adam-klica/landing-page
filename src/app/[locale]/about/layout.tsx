import type { Metadata } from "next";
import { metaStranice } from "@/lib/seoMeta";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return metaStranice(params, "about");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
