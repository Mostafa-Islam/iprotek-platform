"use client";
/**
 * File: features/history/components/history-tab-loader.tsx
 * Purpose: Content of the History tab before it was opened. The history is loaded only when it is wanted: the tabs
 *          show a tab's content only while it is active, so this mounts when the user opens the tab and switches the
 *          URL to ?tab=history (other params kept) → the server page loads the history and the tab stays open.
 */
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HistorySkeletonClient } from "./history-skeleton";

export default function HistoryTabLoader() {
    const router = useRouter();
    const pathname = usePathname();
    const search = useSearchParams();

    useEffect(() => {
        const params = new URLSearchParams(search.toString());
        params.set("tab", "history");
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, [router, pathname, search]);

    return <HistorySkeletonClient />;
}
