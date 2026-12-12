/**
 * File: features/maintenance/ppm/schema.ts
 * Purpose: Zod rules for the Add / Edit PPM plan form — the same rules the API applies
 *          (interval range per unit, end ≥ start, staff or skill, "create before" shorter than the period).
 *          Numbers are typed as text (like the status dialog) and turned into numbers in payload.ts.
 */
import { z } from "zod";
import { WO_PRIORITIES } from "../work-orders/types";
import { INTERVAL_MAX, frequencyLabel, minPeriodDays, type FrequencyUnit } from "./schedule";
import { FREQUENCY_PRESETS } from "./tones";

const whole = (max: number, message: string) => z.string().regex(/^\d{1,5}$/, message).refine((v) => Number(v) <= max, message);

export const ppmFormSchema = z
    .object({
        title: z.string().trim().min(3, "Enter a title (at least 3 characters)").max(150, "Maximum 150 characters"),
        description: z.string().trim().max(4000, "Maximum 4000 characters"),
        categoryId: z.string().min(1, "Select a PM category"),
        workOrderCategoryId: z.string(),
        priority: z.union([z.enum(WO_PRIORITIES), z.literal("")]),
        // Where
        buildingId: z.string().min(1, "Select a building"),
        levelId: z.string(),
        unitId: z.string(),
        assetIds: z.array(z.string()).max(200, "At most 200 assets"),
        workOrderMode: z.enum(["PER_ASSET", "SINGLE"]),
        // Who
        assignmentMode: z.enum(["STAFF", "SKILL"]),
        assigneeIds: z.array(z.string()).max(20, "At most 20 assignees"),
        skill: z.string(),
        estimatedMinutes: z.union([z.literal(""), whole(10_080, "Minutes from 5 to 10080")]),
        // Checklist (objects for useFieldArray)
        tasks: z.array(z.object({ title: z.string().trim().min(1, "Write the check or remove the line").max(200, "Maximum 200 characters") })).max(50, "At most 50 checklist items"),
        // Schedule
        preset: z.enum(["daily", "weekly", "monthly", "quarterly", "yearly", "custom"]), // FREQUENCY_PRESETS + custom
        customUnit: z.enum(["DAY", "WEEK", "MONTH"]),
        interval: z.string().regex(/^\d{1,3}$/, "Enter a number"),
        startDate: z.iso.date("Pick a start date"),
        endDate: z.union([z.iso.date("Pick a date"), z.literal("")]),
        leadDays: whole(90, "0 to 90 days"),
        needsAppointment: z.boolean(), // Step 35: a visit to book with the unit's resident for every work order (unit plans only)
    })
    .superRefine((v, ctx) => {
        const { unit, interval } = frequencyOf(v);
        if (v.preset === "custom" && (interval < 1 || interval > INTERVAL_MAX[unit])) {
            ctx.addIssue({ code: "custom", path: ["interval"], message: `1 to ${INTERVAL_MAX[unit]}` });
        }
        if (v.endDate && v.endDate < v.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "On or after the start date" });
        if (v.assignmentMode === "STAFF" && v.assigneeIds.length === 0) ctx.addIssue({ code: "custom", path: ["assigneeIds"], message: "Select at least one assignee, or assign by skill" });
        if (v.assignmentMode === "SKILL" && !v.skill) ctx.addIssue({ code: "custom", path: ["skill"], message: "Select a skill" });
        if (v.estimatedMinutes && Number(v.estimatedMinutes) < 5) ctx.addIssue({ code: "custom", path: ["estimatedMinutes"], message: "At least 5 minutes" });
        // Same rule as the API: the work order is created less than one period before the due date
        const min = minPeriodDays(unit, interval || 1);
        if (Number(v.leadDays) >= min) {
            ctx.addIssue({ code: "custom", path: ["leadDays"], message: `Less than ${min} day(s) — the plan repeats ${frequencyLabel(unit, interval || 1).toLowerCase()}` });
        }
    });

export type PpmFormValues = z.infer<typeof ppmFormSchema>;

// Preset / custom fields → unit + interval
export function frequencyOf(v: Pick<PpmFormValues, "preset" | "customUnit" | "interval">): { unit: FrequencyUnit; interval: number } {
    const preset = FREQUENCY_PRESETS.find((p) => p.value === v.preset);
    return preset ? { unit: preset.unit, interval: preset.interval } : { unit: v.customUnit, interval: Number(v.interval) || 0 };
}
