// Root HTML layout for the whole app: loads Inter font, global styles and page metadata.
import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import DemoBanner from "@/components/layout/demo-banner";
import { siteConfig } from "@/config/site";
import "./globals.css";

// Inter font exposed as a CSS variable (used by --font-sans in globals.css)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Arabic letters of the resident app (Step 44); not preloaded: the office never needs it
const arabic = Noto_Sans_Arabic({ variable: "--font-noto-arabic", subsets: ["arabic"], preload: false });

// Browser tab title and description
export const metadata: Metadata = {
  title: siteConfig.name,
  description: siteConfig.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${arabic.variable} h-full antialiased`}>
      <body className="min-h-full">
        {/* Demo / staging strip (DEMO_MODE=on, Step 45); nothing otherwise */}
        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>
        {children}
      </body>
    </html>
  );
}