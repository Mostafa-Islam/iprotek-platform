/**
 * File: i18n/index.ts
 * Purpose: Texts of the RESIDENT app in English and Arabic (Step 44; the office side stays English). No package: one flat list per
 *          language, the Arabic one is typed by the English keys → a missing text fails the type check.
 *          translate(locale, "card.validUntil", { date }) fills {date}. Client components: useT() (i18n/provider.tsx); server: getT()
 *          (i18n/server.ts). Texts typed by the office are shown as typed; pick() takes the Arabic version of a name when there is one.
 */
import { ar } from "./ar.ts";
import { en } from "./en.ts";

export type Locale = "en" | "ar";
export type TextKey = keyof typeof en;
export type Vars = Record<string, string | number>;
export type Translate = (key: TextKey, vars?: Vars) => string;

export const LOCALES: { value: Locale; label: string }[] = [
    { value: "en", label: "English" },
    { value: "ar", label: "العربية" },
];

export const isLocale = (value: unknown): value is Locale => value === "en" || value === "ar";
export const dirOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

export function translate(locale: Locale, key: TextKey, vars: Vars = {}): string {
    const text = (locale === "ar" ? ar : en)[key] ?? en[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all));
}

// The Arabic name when the app is in Arabic and the office typed one
export const pick = (locale: Locale, text: string, arabic: string | null | undefined) => (locale === "ar" && arabic ? arabic : text);
