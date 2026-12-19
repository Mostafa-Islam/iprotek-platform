/**
 * File: features/privileges/tones.ts
 * Purpose: Labels, icons and badge colours of the Privileges module for the office (Step 44, client-safe, English).
 */
import { Baby, Dumbbell, Flower2, PersonStanding, Waves, type LucideIcon } from "lucide-react";
import type { BadgeTone } from "@/components/ui/badge";
import type { BookingStatus, CardState, ClassKind, PartnerCategory, ResidentType } from "./types";

const options = <K extends string>(labels: Record<K, string>) => (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));

export const RESIDENT_TYPE_LABEL: Record<ResidentType, string> = { owner: "Unit owners", member: "Unit members", master_tenant: "Master tenants", tenant_member: "Tenant members" };
export const CATEGORY_LABEL: Record<PartnerCategory, string> = { DINING: "Food & drinks", SHOPPING: "Shopping", HEALTH: "Health", FITNESS: "Fitness", BEAUTY: "Beauty", ENTERTAINMENT: "Entertainment", HOME_SERVICES: "Home services", OTHER: "Other" };
export const CATEGORY_OPTIONS = options(CATEGORY_LABEL);

export const CARD_STATE_LABEL: Record<CardState, string> = { valid: "Valid", expired: "Expired", ended: "Ended" };
export const CARD_STATE_TONE: Record<CardState, BadgeTone> = { valid: "success", expired: "warning", ended: "neutral" };
export const CARD_STATE_OPTIONS = options(CARD_STATE_LABEL);

export const KIND_LABEL: Record<ClassKind, string> = { GYM: "Gym", YOGA: "Yoga", KIDS: "Kids", SWIMMING: "Swimming", OTHER: "Other" };
export const KIND_OPTIONS = options(KIND_LABEL);
export const KIND_ICON: Record<ClassKind, LucideIcon> = { GYM: Dumbbell, YOGA: Flower2, KIDS: Baby, SWIMMING: Waves, OTHER: PersonStanding };

export const BOOKING_LABEL: Record<BookingStatus, string> = { BOOKED: "Seat", WAITLISTED: "Waiting", CANCELLED: "Cancelled" };
export const BOOKING_TONE: Record<BookingStatus, BadgeTone> = { BOOKED: "success", WAITLISTED: "warning", CANCELLED: "neutral" };

export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// "Sun, Tue · 18:00 · 60 min"
export const scheduleText = (c: { repeat: "ONCE" | "WEEKLY"; weekdays: number[]; startTime: string; durationMinutes: number }) => `${c.repeat === "ONCE" ? "Once" : c.weekdays.map((d) => DAY_SHORT[d]).join(", ")} · ${c.startTime} · ${c.durationMinutes} min`;

// Black or white text on a tier's colour (WCAG luminance)
export function textOn(hex: string): "#111827" | "#ffffff" {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.25 ? "#111827" : "#ffffff";
}
