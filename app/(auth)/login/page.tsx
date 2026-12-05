/**
 * File: app/(auth)/login/page.tsx
 * URL: /login
 * Purpose: Login page — centered card with the iProtek logo and the login form.
 */
import { ShieldCheck } from "lucide-react";
import LoginForm from "@/features/auth/components/login-form";

export default function LoginPage() {
    return (
        <main className="grid min-h-screen place-items-center bg-bg p-6">
            <div className="w-full max-w-sm rounded-hero border border-border bg-surface p-8 shadow-card">
                {/* Logo + title */}
                <div className="mb-6 flex flex-col items-center text-center">
                    <span className="mb-3 grid size-12 place-items-center rounded-control bg-primary-600 text-white">
                        <ShieldCheck className="size-6" />
                    </span>
                    <h1 className="text-h2 font-bold text-ink">Sign in to iProtek</h1>
                    <p className="mt-1 text-small text-ink-3">Facility management platform</p>
                </div>

                <LoginForm />
            </div>
        </main>
    );
}