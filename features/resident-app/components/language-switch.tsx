"use client";
/**
 * File: features/resident-app/components/language-switch.tsx
 * Purpose: "Language / اللغة" on the More page (Step 44): English or Arabic. Saved on the login (User.locale), so it follows the person to
 *          every device; the saved answer brings the page back in the new language and direction at once, without a reload.
 *          The title is in both languages on purpose: people must find it in a language they can't read.
 */
import { Languages, Loader2 } from "lucide-react";
import { saveLocale } from "@/features/notifications/actions";
import { LOCALES } from "@/i18n";
import { useLocale } from "@/i18n/provider";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

export default function LanguageSwitch() {
    const locale = useLocale();
    const { pending, error, run } = useAction();
    return (
        <div className="px-5 py-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                {pending ? <Loader2 className="size-5 shrink-0 animate-spin text-primary-600" /> : <Languages className="size-5 shrink-0 text-primary-600" />}
                <p id="language-title" className="flex-1 font-medium whitespace-nowrap text-ink">
                    Language / <span lang="ar" className="font-arabic">اللغة</span>
                </p>
                <div role="group" aria-labelledby="language-title" className="flex w-full gap-2 sm:w-auto">
                    {LOCALES.map((l) => (
                        <button
                            key={l.value}
                            type="button"
                            lang={l.value}
                            aria-pressed={locale === l.value}
                            disabled={pending}
                            onClick={() => locale !== l.value && run(() => saveLocale(l.value))}
                            className={cn("h-11 flex-1 rounded-control border px-6 font-medium disabled:opacity-60", l.value === "ar" && "font-arabic", locale === l.value ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2")}
                        >
                            {l.label}
                        </button>
                    ))}
                </div>
            </div>
            {error && <p role="alert" className="mt-2 text-small text-danger">{error}</p>}
        </div>
    );
}
