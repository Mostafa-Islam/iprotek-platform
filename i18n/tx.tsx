"use client";
/**
 * File: i18n/tx.tsx
 * Purpose: Arabic for the pages residents SHARE with the office components (Step 44). <Tx>Cancel</Tx> shows the English text as it is, and
 *          in the Arabic resident app its translation from i18n/phrases.ts. Office users always have "en" → nothing changes for them.
 *          The common parts (PageHeader, EmptyState, Modal, Field, Badge…) already pass their own texts through it.
 *          - pieces are put together first: <Tx>Up to {n} hours</Tx> → "Up to 5 hours" → the phrase "Up to {1} hours"
 *          - anything that isn't plain text (icons, elements) is shown unchanged; an unknown text stays English
 *          New pages of the resident app use useT() / getT() with i18n/en.ts + ar.ts instead.
 */
import { Children, useCallback } from "react";
import { translatePhrase } from "./phrases";
import { useLocale } from "./provider";

export function Tx({ children }: { children?: React.ReactNode }): React.ReactNode {
    const locale = useLocale();
    if (locale === "en") return children;
    const parts = Children.toArray(children);
    if (parts.length === 0 || !parts.every((p) => typeof p === "string" || typeof p === "number")) return children;
    return translatePhrase(parts.join(""));
}

// For attributes: placeholder, aria-label
export function useTr() {
    const locale = useLocale();
    return useCallback((text: string) => (locale === "ar" ? translatePhrase(text) : text), [locale]);
}
