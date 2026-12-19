/**
 * File: i18n/phrases.test.mts
 * Purpose: The Arabic resident app has no English gaps (Step 44): every text of the pages residents open is in phrases.ts, every keyed text in
 *          ar.ts keeps its {values}; how values, dates and lists are translated. Run: npm test
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { ar } from "./ar.ts";
import { en } from "./en.ts";
import { phrasesOf, rawTexts } from "./phrase-scan.mts";
import { hasArabic, translatePhrase } from "./phrases.ts";

// Pages and parts a resident can open (new ones: add them here; pages written with useT() / getT() don't need it)
const FILES = [
    ...["messages", "messages/[id]", "my-events", "book", "book/[id]", "my-bookings", "order-service", "order-service/[id]", "my-services", "my-inspections", "my-appointments", "work-requests", "work-requests/[id]"].map((p) => `app/(company)/${p}/page.tsx`),
    ...["resident-welcome", "my-announcement-card", "my-event-card", "newsletter-files"].map((f) => `features/communication/components/${f}.tsx`),
    ...["resident-booking-panel", "my-bookings-list", "availability-grid"].map((f) => `features/facilities/components/${f}.tsx`),
    ...["my-requests-list", "order-panel"].map((f) => `features/services/components/${f}.tsx`),
    ...["request-details", "requester-actions", "work-request-form", "work-requests-table", "linked-work-order-card", "my-requests-cards", "add-work-request-button"].map((f) => `features/maintenance/work-requests/components/${f}.tsx`),
    "features/ratings/components/jobs-to-rate.tsx",
    "features/maintenance/appointments/components/my-appointments-list.tsx",
    "features/maintenance/defects/components/linked-defect-card.tsx",
    "features/dashboard/components/quick-actions.tsx",
    ...["detail-header", "star-rating", "photo-grid", "url-filter-note", "confirm-dialog", "dialog-footer", "form/file-drop"].map((f) => `components/ui/${f}.tsx`),
];

test("no resident page shows a text without <Tx> or tr()", () => {
    // The requests table is only for the office: residents get cards
    const raw = FILES.filter((f) => !f.endsWith("/work-requests-table.tsx")).flatMap((file) => rawTexts(file).map((t) => `${file}: ${t}`));
    assert.deepEqual(raw, []);
});

test("amounts, places and times inside longer texts stay as they are", () => {
    assert.equal(translatePhrase("QAR 150.00 · 2 h"), "150.00 ر.ق · 2 ساعة");
    assert.equal(translatePhrase("QAR 150 instead of 250"), "QAR 150 instead of 250");
    assert.equal(translatePhrase("Meet at the gate"), "Meet at the gate");
    assert.equal(translatePhrase("Deposit QAR 200.00"), "التأمين 200.00 ر.ق");
    assert.equal(translatePhrase("Thu 17 Dec"), "الخميس 17 ديسمبر");
});

test("every text of the resident pages has Arabic", () => {
    const missing: string[] = [];
    for (const file of FILES) {
        assert.ok(existsSync(file), `${file} doesn't exist any more — update the list`);
        for (const phrase of phrasesOf(file)) {
            // Enough when the translation of the text with some values changes it: patterns and " · " lists count too
            const sample = phrase.replace(/\{(\d)\}/g, "7$1");
            if (!hasArabic(phrase) && translatePhrase(sample) === sample) missing.push(`${file}: ${phrase}`);
        }
    }
    assert.deepEqual(missing, []);
});

test("keyed texts keep their {values} in Arabic", () => {
    const values = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    for (const key of Object.keys(en) as (keyof typeof en)[]) assert.equal(values(ar[key]), values(en[key]), key);
});

test("translates values inside a text, and leaves names alone", () => {
    assert.equal(translatePhrase("Book Corniche Pool"), "حجز Corniche Pool");
    assert.equal(translatePhrase("Move-in form — U-0301"), "نموذج الاستلام — U-0301");
    assert.equal(translatePhrase("All buildings"), "كل المباني");
    assert.equal(translatePhrase("Corniche Tower"), "Corniche Tower");
    assert.equal(translatePhrase("U-0301"), "U-0301");
});

test("translates dates, opening hours and lists", () => {
    assert.equal(translatePhrase("14 Dec 2026, 18:00–19:00"), "14 ديسمبر 2026، 18:00–19:00");
    assert.equal(translatePhrase("Sun–Thu 06:00–22:00 · Sat closed"), "الأحد–الخميس 06:00–22:00 · السبت مغلق");
    assert.equal(translatePhrase("Free · B1-14"), "مجاني · B1-14");
    assert.equal(translatePhrase("Sam may come on Monday"), "Sam may come on Monday");
});

test("keeps the space around a text", () => {
    assert.equal(translatePhrase(" Cancel "), " إلغاء ");
});
