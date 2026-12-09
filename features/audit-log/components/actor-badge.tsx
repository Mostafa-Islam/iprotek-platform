"use client";
/**
 * File: features/audit-log/components/actor-badge.tsx
 * Purpose: Badge with the actor type of an audit row ("Admin", "iProtek support visit"…) and a short tooltip
 *          (native title) explaining it. Used by the audit table and the details drawer.
 */
import Badge from "@/components/ui/badge";
import { ACTOR_TYPE_HINT, ACTOR_TYPE_LABEL, ACTOR_TYPE_TONE } from "../labels";
import type { AuditActorType } from "../types";

export default function ActorBadge({ type }: { type: AuditActorType }) {
    return (
        <span title={ACTOR_TYPE_HINT[type]} className="inline-flex cursor-help">
            <Badge tone={ACTOR_TYPE_TONE[type]}>{ACTOR_TYPE_LABEL[type]}</Badge>
        </span>
    );
}
