/**
 * File: app/(auth)/login/page.tsx
 * URL: /login  (?next=/a/AST-00003 — the page to open after login; only a safe same-site path is followed,
 *      checked again by the login action with lib/safe-next.ts)
 * Purpose: Login page — centered card with the Intelligent Project logo and the login form.
 */
import { Suspense } from "react";
import Image from "next/image";
import LoginForm from "@/features/auth/components/login-form";
import { ForgetSnapshot } from "@/features/resident-app/components/app-effects";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
    return (
        <main className="grid min-h-screen place-items-center bg-bg p-6">
            {/* Logged out, or somebody else logs in: the resident app's offline copy goes (Step 44) */}
            <ForgetSnapshot />
            <div className="w-full max-w-sm rounded-hero border border-border bg-surface p-8 shadow-card">
                {/* Logo + title */}
                <div className="mb-6 flex flex-col items-center text-center">
                    {/* Company logo (Intelligent Project) */}
                    <Image src="/images/logo.png" alt="Intelligent Project" width={200} height={77} priority className="mb-4 h-auto w-[200px]" />
                    <h1 className="text-h2 font-bold text-ink">Sign in</h1>
                    <p className="mt-1 text-small text-ink-3">Facility management platform</p>
                </div>

                {/* searchParams is read inside <Suspense> (Cache Components); the fallback is the same form without "next" */}
                <Suspense fallback={<LoginForm />}>
                    <LoginFormWithNext searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}

// Passes "?next=" to the form (a hidden field); the action decides whether it is safe
async function LoginFormWithNext({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const { next } = await searchParams;
    return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
