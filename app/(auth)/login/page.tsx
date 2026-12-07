/**
 * File: app/(auth)/login/page.tsx
 * URL: /login
 * Purpose: Login page — centered card with the Intelligent Project logo and the login form.
 */
import Image from "next/image";
import LoginForm from "@/features/auth/components/login-form";

export default function LoginPage() {
    return (
        <main className="grid min-h-screen place-items-center bg-bg p-6">
            <div className="w-full max-w-sm rounded-hero border border-border bg-surface p-8 shadow-card">
                {/* Logo + title */}
                <div className="mb-6 flex flex-col items-center text-center">
                    {/* Company logo (Intelligent Project) */}
                    <Image src="/images/logo.png" alt="Intelligent Project" width={200} height={77} priority className="mb-4 h-auto w-[200px]" />
                    <h1 className="text-h2 font-bold text-ink">Sign in</h1>
                    <p className="mt-1 text-small text-ink-3">Facility management platform</p>
                </div>

                <LoginForm />
            </div>
        </main>
    );
}