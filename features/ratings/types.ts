/**
 * File: features/ratings/types.ts
 * Purpose: ⚠ Shapes of the ratings API (CORE, Step 43; src/ratings/): what residents rate, the office list, the averages. Client-safe.
 */
export const RATING_SOURCES = ["WORK_ORDER", "SERVICE_REQUEST"] as const;
export type RatingSource = (typeof RATING_SOURCES)[number];
export const RATING_SOURCE_LABEL: Record<RatingSource, string> = { WORK_ORDER: "Work order", SERVICE_REQUEST: "Service request" };
export const RATING_SOURCE_OPTIONS = RATING_SOURCES.map((value) => ({ value, label: RATING_SOURCE_LABEL[value] }));

// low = 1–2 stars · low-open = still waiting for the office
export const RATING_VIEWS = ["low-open", "low"] as const;
export type RatingView = (typeof RATING_VIEWS)[number];

// A finished job the resident can still rate
export type JobToRate = { source: RatingSource; id: string; code: string; title: string; doneAt: string; rateUntil: string };

export type MyRating = { sourceType: RatingSource; sourceId: string; sourceCode: string; sourceTitle: string; stars: number; comment: string | null; createdAt: string };
export type MyRatings = { waiting: JobToRate[]; rated: MyRating[] };

export type Rating = {
    id: string;
    sourceType: RatingSource;
    sourceId: string;
    sourceCode: string;
    sourceTitle: string;
    residentName: string;
    stars: number;
    low: boolean;
    comment: string | null;
    vendorName: string | null;
    categoryName: string | null;
    serviceName: string | null;
    staffNames: string[];
    buildingId: string;
    buildingName: string;
    unitNumber: string | null;
    handledAt: string | null;
    handledByName: string | null;
    handleNote: string | null;
    followUpId: string | null;
    followUpCode: string | null;
    createdAt: string;
};

export type RatingList = { rows: Rating[]; counts: { all: number; low: number; lowOpen: number }; average: number | null; canFollowUp: boolean; truncated: boolean };

// Average of one technician / vendor (staff and vendor lists)
export type Average = { id: string; name: string; count: number; average: number; low: number };

// The page of the rated job
export const jobHref = (r: { sourceType: RatingSource; sourceId: string }) => (r.sourceType === "WORK_ORDER" ? `/work-orders/${r.sourceId}` : `/service-requests/${r.sourceId}`);
