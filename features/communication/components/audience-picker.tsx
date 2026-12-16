"use client";
/**
 * File: features/communication/components/audience-picker.tsx
 * Purpose: "Who is it for?" of the three forms (Step 42): the whole company (only users who see everything), or buildings → levels →
 *          units, and the resident groups (none ticked = everybody). Shows "N residents, M without email" while choosing.
 *          A chosen place covers what is inside it (shown ticked, can't be changed there).
 */
import { useEffect, useState } from "react";
import { Building2, ChevronRight, Loader2, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { countAudience } from "../actions";
import { RESIDENT_GROUP_OPTIONS, type AudienceCount, type AudienceTarget, type AudienceValue, type FormOptions, type ResidentGroup } from "../types";

type AudiencePickerProps = { value: AudienceValue; onChange: (value: AudienceValue) => void; options: FormOptions };

const same = (a: AudienceTarget, b: AudienceTarget) => a.buildingId === b.buildingId && a.levelId === b.levelId && a.unitId === b.unitId;
// Is b the place a, or inside it?
const covers = (a: AudienceTarget, b: AudienceTarget) => a.buildingId === b.buildingId && (!a.levelId || a.levelId === b.levelId) && (!a.unitId || a.unitId === b.unitId);

export default function AudiencePicker({ value, onChange, options }: AudiencePickerProps) {
    const { targets, groups, wholeCompany } = value;

    // Tick a place: what is inside it isn't needed any more
    const toggle = (place: AudienceTarget) =>
        onChange({ ...value, targets: targets.some((t) => same(t, place)) ? targets.filter((t) => !same(t, place)) : [...targets.filter((t) => !covers(place, t)), place] });
    const toggleGroup = (g: ResidentGroup) => onChange({ ...value, groups: groups.includes(g) ? groups.filter((x) => x !== g) : [...groups, g] });

    // One checkbox line of the tree
    const place = (p: AudienceTarget, label: string) => {
        const chosen = targets.some((t) => same(t, p));
        const covered = !chosen && targets.some((t) => covers(t, p));
        return (
            <label className={cn("flex items-center gap-2 py-1", covered ? "text-ink-3" : "cursor-pointer text-ink")}>
                <input type="checkbox" checked={chosen || covered} disabled={covered} onChange={() => toggle(p)} className="size-4 accent-primary-600" />
                {label}
            </label>
        );
    };

    return (
        <div className="space-y-4">
            {/* ---------- Whole company or places ---------- */}
            {options.canWholeCompany && (
                <div className="grid gap-2 sm:grid-cols-2">
                    {[
                        { whole: true, label: "Whole company", hint: "Every resident of every building", icon: UsersRound },
                        { whole: false, label: "Chosen places", hint: "Buildings, levels or units", icon: Building2 },
                    ].map((o) => (
                        <label key={o.label} className={cn("flex cursor-pointer items-center gap-3 rounded-control border px-4 py-3", wholeCompany === o.whole ? "border-primary-500 bg-primary-50" : "border-border hover:bg-bg")}>
                            <input type="radio" name="audience-kind" checked={wholeCompany === o.whole} onChange={() => onChange({ ...value, wholeCompany: o.whole, targets: [] })} className="accent-primary-600" />
                            <o.icon className="size-5 text-primary-600" />
                            <span>
                                <span className="block font-medium text-ink">{o.label}</span>
                                <span className="block text-caption text-ink-3">{o.hint}</span>
                            </span>
                        </label>
                    ))}
                </div>
            )}

            {/* ---------- Building → level → unit ---------- */}
            {!wholeCompany && (
                <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-control border border-border">
                    {options.buildings.length === 0 && <li className="p-4 text-small text-ink-3">No buildings to choose from.</li>}
                    {options.buildings.map((b) => {
                        const inside = targets.filter((t) => t.buildingId === b.id && t.levelId).length;
                        return (
                            <li key={b.id} className="px-4 py-1.5 text-small">
                                <Branch head={place({ buildingId: b.id, levelId: null, unitId: null }, `${b.code} — ${b.name}`)} count={inside} label={`Levels of ${b.name}`} startOpen={inside > 0}>
                                    {b.levels
                                        .filter((l) => l.units.length > 0)
                                        .map((l) => {
                                            const units = targets.filter((t) => t.levelId === l.id && t.unitId).length;
                                            return (
                                                <Branch key={l.id} head={place({ buildingId: b.id, levelId: l.id, unitId: null }, l.name)} count={units} label={`Units of ${l.name}`} startOpen={units > 0}>
                                                    <div className="flex flex-wrap gap-x-5">
                                                        {l.units.map((u) => (
                                                            <span key={u.id}>{place({ buildingId: b.id, levelId: l.id, unitId: u.id }, u.number)}</span>
                                                        ))}
                                                    </div>
                                                </Branch>
                                            );
                                        })}
                                </Branch>
                            </li>
                        );
                    })}
                </ul>
            )}

            {/* ---------- Resident groups ---------- */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-small">
                <span className="text-ink-2">Only for:</span>
                {RESIDENT_GROUP_OPTIONS.map((g) => (
                    <label key={g.value} className="flex cursor-pointer items-center gap-2 text-ink">
                        <input type="checkbox" checked={groups.includes(g.value)} onChange={() => toggleGroup(g.value)} className="size-4 accent-primary-600" />
                        {g.label}
                    </label>
                ))}
                <span className="text-caption text-ink-3">{groups.length === 0 && "None ticked = every resident"}</span>
            </div>

            <ReachLine value={value} />
        </div>
    );
}

// A checkbox line with an arrow that opens what is inside
function Branch({ head, count, label, startOpen, children }: { head: React.ReactNode; count: number; label: string; startOpen: boolean; children: React.ReactNode }) {
    const [open, setOpen] = useState(startOpen);
    return (
        <div>
            <div className="flex items-center gap-1">
                <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={label} className="grid size-6 place-items-center rounded-control text-ink-3 hover:bg-bg">
                    <ChevronRight className={cn("size-4 transition-transform", open ? "rotate-90" : "rtl:rotate-180")} />
                </button>
                {head}
                {count > 0 && <span className="text-caption text-ink-3">({count} chosen inside)</span>}
            </div>
            {open && <div className="ps-7">{children}</div>}
        </div>
    );
}

// "Reaches 120 residents, 8 without email" — asked half a second after the last change
function ReachLine({ value }: { value: AudienceValue }) {
    const key = JSON.stringify(value);
    const empty = !value.wholeCompany && value.targets.length === 0;
    const [answer, setAnswer] = useState<{ key: string; count?: AudienceCount; error?: string } | null>(null);

    useEffect(() => {
        if (empty) return;
        let stale = false; // a newer choice was made meanwhile
        const timer = setTimeout(async () => {
            const result = await countAudience(JSON.parse(key) as AudienceValue);
            if (!stale) setAnswer(result.ok ? { key, count: result.data } : { key, error: result.error });
        }, 500);
        return () => {
            stale = true;
            clearTimeout(timer);
        };
    }, [key, empty]);

    if (empty) return <p className="text-small text-ink-3">Choose at least one place.</p>;
    if (answer?.key !== key) {
        return (
            <p className="flex items-center gap-2 text-small text-ink-3">
                <Loader2 className="size-4 animate-spin" /> Counting residents…
            </p>
        );
    }
    if (answer.error) return <p className="text-small text-danger-ink">{answer.error}</p>;
    return <ReachText count={answer.count!} />;
}

// Also used by the send dialog
export function ReachText({ count }: { count: AudienceCount }) {
    return (
        <p role="status" className={cn("rounded-control border px-4 py-2 text-small", count.residents ? "border-primary-100 bg-primary-50 text-primary-700" : "border-warning-line bg-warning-soft text-warning-ink")}>
            <span className="font-semibold">
                {count.residents} {count.residents === 1 ? "resident" : "residents"}
            </span>
            , {count.withoutEmail} without email
            {count.residents === 0 && " — nobody lives there now"}
        </p>
    );
}
