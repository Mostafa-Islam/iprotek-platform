// Root HTML layout for the whole app: loads Inter font, global styles and page metadata.
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { siteConfig } from "@/config/site";
import "./globals.css";

// Inter font exposed as a CSS variable (used by --font-sans in globals.css)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Browser tab title and description
export const metadata: Metadata = {
  title: siteConfig.name,
  description: siteConfig.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}