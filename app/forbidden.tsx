/**
 * File: app/forbidden.tsx
 * Purpose: "No access" page — shown when forbidden() is called
 *          (the API answered 403: the user's role doesn't have the permission).
 */
import Link from "next/link";
import { ShieldX } from "lucide-react";

export default function Forbidden() {
    return (
        <main className="grid min-h-screen place-items-center bg-bg p-6">
            <div className="max-w-sm text-center">
                <span className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
                    <ShieldX className="size-7" />
                </span>
                <h1 className="text-h2 font-bold text-ink">No access</h1>
                <p className="mt-2 text-small text-ink-3">
                    Your role doesn&apos;t have permission to open this page. Ask your administrator if you need access.
                </p>
                <Link href="/locations/buildings" className="mt-6 inline-flex h-10 items-center rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                    Back to Buildings
                </Link>
            </div>
        </main>
    );
}