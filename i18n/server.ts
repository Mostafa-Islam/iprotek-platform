/**
 * File: i18n/server.ts
 * Purpose: The language of the resident app for server components (Step 44): the choice saved on the login (/auth/me). Only residents have
 *          one; office users always get English.
 */
import "server-only";
import { getCurrentUser } from "@/features/auth/data";
import { translate, type Locale, type TextKey, type Translate, type Vars } from "./index";

export async function getLocale(): Promise<Locale> {
    const user = await getCurrentUser();
    return user?.residentId && user.locale === "ar" ? "ar" : "en";
}

export async function getT(): Promise<{ t: Translate; locale: Locale }> {
    const locale = await getLocale();
    return { locale, t: (key: TextKey, vars?: Vars) => translate(locale, key, vars) };
}
