/**
 * File: features/history/components/history-skeleton.tsx
 * Purpose: Loading shape of the History tab (cards, filter bar, two months of rows) — the <Suspense> fallback of the
 *          panel and the content of the tab loader. No hooks: usable from server and client components.
 */
export function HistorySkeletonClient() {
    return (
        <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading history">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-32 rounded-card bg-bg" />
                ))}
            </div>
            <div className="h-16 rounded-card bg-bg" />
            {[0, 1].map((i) => (
                <div key={i} className="space-y-2">
                    <div className="h-4 w-32 rounded bg-bg" />
                    <div className="h-48 rounded-card bg-bg" />
                </div>
            ))}
        </div>
    );
}

export default HistorySkeletonClient;
