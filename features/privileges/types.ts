/**
 * File: features/privileges/types.ts
 * Purpose: ⚠ Shapes of the Privileges API (Step 44): tiers, cards, partners, offers, classes, the residents' side, the partner's page.
 */
export type ResidentType = "owner" | "member" | "master_tenant" | "tenant_member";
export const RESIDENT_TYPES: ResidentType[] = ["owner", "member", "master_tenant", "tenant_member"];
export type Status = "ACTIVE" | "INACTIVE";

export const PARTNER_CATEGORIES = ["DINING", "SHOPPING", "HEALTH", "FITNESS", "BEAUTY", "ENTERTAINMENT", "HOME_SERVICES", "OTHER"] as const;
export type PartnerCategory = (typeof PARTNER_CATEGORIES)[number];
export const CLASS_KINDS = ["GYM", "YOGA", "KIDS", "SWIMMING", "OTHER"] as const;
export type ClassKind = (typeof CLASS_KINDS)[number];

export type Tier = {
    id: string;
    name: string;
    nameAr: string | null;
    color: string;
    benefits: string;
    rank: number;
    validMonths: number;
    automatic: boolean;
    autoTypes: ResidentType[];
    autoBuildings: { id: string; name: string }[];
    autoBuildingIds: string[];
    autoMinRent: number | null;
    status: Status;
    cardCount: number;
};

export type CardState = "valid" | "expired" | "ended";
export type Card = {
    id: string;
    code: string;
    tierId: string;
    tierName: string;
    tierColor: string;
    residentId: string | null;
    residentName: string;
    unitNumber: string;
    buildingName: string | null;
    source: "AUTO" | "MANUAL";
    validFrom: string;
    validUntil: string;
    state: CardState;
    endReason: string | null;
};

export type PrivilegeOptions = {
    tiers: { id: string; name: string; color: string }[];
    buildings: { id: string; name: string }[];
    areas: { id: string; number: string; type: string; buildingId: string }[];
    residents: { id: string; name: string; unitNumber: string; buildingId: string }[];
    scopeAll: boolean;
};

export type Partner = {
    id: string;
    code: string;
    name: string;
    nameAr: string | null;
    category: PartnerCategory;
    contactName: string | null;
    contactPhone: string | null;
    contactEmail: string | null;
    address: string | null;
    startsOn: string;
    endsOn: string | null;
    status: Status;
    hasLogo: boolean;
    hasLink: boolean;
    redeemTokenAt: string | null;
    updatedAt: string;
};
export type PartnerRow = Partner & { offers: number; redemptions: number };

export type Offer = {
    id: string;
    partnerId: string;
    title: string;
    titleAr: string | null;
    description: string;
    discountText: string;
    terms: string | null;
    startsOn: string;
    endsOn: string | null;
    maxPerResident: number | null;
    status: Status;
    tiers: { id: string; name: string }[];
    tierIds: string[];
    redemptions: number;
    hasImage: boolean;
    updatedAt: string;
};
export type PartnerDetail = Omit<Partner, "offers"> & { offers: Offer[]; latest: { id: string; at: string; tierName: string; offerTitle: string; cardCode: string }[] };

// ---------- Classes ----------

export type ClassBase = {
    id: string;
    code: string;
    kind: ClassKind;
    title: string;
    titleAr: string | null;
    description: string | null;
    instructor: string | null;
    buildingId: string | null;
    buildingName: string | null;
    placeUnitId: string | null;
    placeText: string;
    repeat: "ONCE" | "WEEKLY";
    weekdays: number[];
    startsOn: string;
    endsOn: string;
    startTime: string;
    durationMinutes: number;
    capacity: number;
    price: number | null;
    cutoffHours: number;
    status: Status;
    tiers: { id: string; name: string }[];
    tierIds: string[];
    canEdit: boolean;
};
export type ClassRow = ClassBase & { next: { startsAt: string; booked: number; capacity: number } | null };
export type Clash = { code: string; facilityName: string; startsAt: string; endsAt: string };
export type Session = { id: string; startsAt: string; endsAt: string; capacity: number; cancelledAt: string | null; cancelledByName: string | null; cancelReason: string | null; booked: number; waiting: number; attended: number; clashes: Clash[] };
export type ClassDetail = ClassBase & { sessions: Session[] };

export type BookingStatus = "BOOKED" | "WAITLISTED" | "CANCELLED";
export type Attendee = { id: string; residentId: string | null; residentName: string; unitNumber: string; buildingName: string; status: BookingStatus; queuedAt: string; promotedAt: string | null; attended: boolean | null; price: number | null };
export type Attendees = { session: { id: string; classId: string; title: string; startsAt: string; endsAt: string; capacity: number; cancelledAt: string | null; cancelReason: string | null; canEdit: boolean }; rows: Attendee[] };

// ---------- Residents ----------

export type MyCard = {
    code: string;
    companyName: string;
    name: string;
    unitNumber: string;
    buildingName: string;
    tierName: string;
    tierNameAr: string | null;
    tierColor: string;
    benefits: string;
    validUntil: string;
    valid: boolean;
    token: string | null;
    tokenExpiresAt: string | null;
    dayCode: string | null;
};
export type MyOffer = {
    id: string;
    title: string;
    titleAr: string | null;
    description: string;
    discountText: string;
    terms: string | null;
    endsOn: string | null;
    hasImage: boolean;
    maxPerResident: number | null;
    used: number;
    usedUp: boolean;
    partner: { id: string; name: string; nameAr: string | null; category: PartnerCategory; address: string | null; phone: string | null; hasLogo: boolean };
};
export type MySession = {
    sessionId: string;
    classId: string;
    title: string;
    titleAr: string | null;
    kind: ClassKind;
    description: string | null;
    instructor: string | null;
    placeText: string;
    startsAt: string;
    endsAt: string;
    price: number | null;
    cutoffHours: number;
    tierNames: string[];
    allowed: boolean;
    seatsLeft: number;
    waiting: number;
    mine: { bookingId: string; status: BookingStatus; position: number | null } | null;
    canBook: boolean;
    canLeave: boolean;
};

// ---------- Partner page ----------

export type RedeemPage = { partnerName: string; partnerNameAr: string | null; hasLogo: boolean; companyName: string; active: boolean };
export type RedeemCheck = { firstName: string; tierName: string; tierColor: string; valid: boolean; offers: { id: string; title: string; discountText: string; terms: string | null; problem: string | null }[] };
