/**
 * File: app/(auth)/activate/page.tsx
 * URL: /activate?token=…
 * Purpose: New admins open this link to set their password and activate the account.
 */
import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck, TriangleAlert } from "lucide-react";
import ActivateForm from "@/features/auth/components/activate-form";
import { getActivation } from "@/features/auth/data";

export default function ActivatePage({ searchParams }: PageProps<"/activate">) {
    return (
        <main className="grid min-h-screen place-items-center bg-bg p-6">
            <div className="w-full max-w-sm rounded-hero border border-border bg-surface p-8 shadow-card">
                {/* searchParams is read inside <Suspense> (Cache Components) */}
                <Suspense fallback={<p className="text-center text-ink-3">Checking your link…</p>}>
                    <ActivateContent searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}

// Checks the token with the API, then shows the form or an "invalid link" message
async function ActivateContent({ searchParams }: Pick<PageProps<"/activate">, "searchParams">) {
    const { token } = await searchParams;
    const value = typeof token === "string" ? token : "";
    const invite = value ? await getActivation(value) : undefined;

    // Wrong, used or expired link
    if (!invite) {
        return (
            <div className="text-center">
                <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-warning-soft text-warning-ink">
                    <TriangleAlert className="size-6" />
                </span>
                <h1 className="text-h2 font-bold text-ink">Link not valid</h1>
                <p className="mt-2 text-small text-ink-3">This activation link is invalid, already used or expired. Ask your administrator for a new one.</p>
                <Link href="/login" className="mt-6 inline-block font-medium text-primary-600 hover:underline">Go to sign in</Link>
            </div>
        );
    }

    return (
        <>
            <div className="mb-6 flex flex-col items-center text-center">
                <span className="mb-3 grid size-12 place-items-center rounded-control bg-primary-600 text-white">
                    <ShieldCheck className="size-6" />
                </span>
                <h1 className="text-h2 font-bold text-ink">Welcome, {invite.name}</h1>
                <p className="mt-1 text-small text-ink-3">Set a password for {invite.email}</p>
            </div>

            <ActivateForm token={value} />
        </>
    );
}