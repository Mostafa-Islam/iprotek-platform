"use client";
/**
 * File: i18n/provider.tsx
 * Purpose: The language of the resident app for client components (Step 44): useT() → t("key", { vars }), useLocale(). Without a provider
 *          (office pages) everything is English.
 */
import { createContext, useCallback, useContext } from "react";
import { translate, type Locale, type TextKey, type Translate, type Vars } from "./index";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
    return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext);

export function useT(): Translate {
    const locale = useLocale();
    return useCallback((key: TextKey, vars?: Vars) => translate(locale, key, vars), [locale]);
}
