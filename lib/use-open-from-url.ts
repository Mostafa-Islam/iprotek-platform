"use client";
/**
 * File: lib/use-open-from-url.ts
 * Purpose: Open state of an Add form that may start open from the URL ("?new=1" — dashboard quick actions).
 *          close() also removes "new" from the URL with router.replace (other params kept, no scroll), so a reload or
 *          Back doesn't open the form again. Reads window.location only in the click handler (no useSearchParams →
 *          no extra <Suspense> needed).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";

export function useOpenFromUrl(defaultOpen = false) {
    const router = useRouter();
    const [open, setOpen] = useState(defaultOpen);

    // Close the form (saved or cancelled) and drop "?new=1"
    const close = () => {
        setOpen(false);
        const url = new URL(window.location.href);
        if (!url.searchParams.has("new")) return;
        url.searchParams.delete("new");
        router.replace(`${url.pathname}${url.search}`, { scroll: false });
    };

    return { open, show: () => setOpen(true), close };
}
