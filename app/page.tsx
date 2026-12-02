/**
 * File: app/page.tsx
 * URL: /
 * Purpose: No home page — redirects straight to /dashboard.
 */
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/dashboard");
}