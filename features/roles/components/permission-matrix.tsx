"use client";
/**
 * File: features/roles/components/permission-matrix.tsx
 * Purpose: The permission grid — rows = features grouped by module, columns = actions
 * (View / Add / Edit / Delete / Approve / Export). Controlled component: receives the
 * selected permission strings and returns the new list through onChange.
 * Rows are built from config/modules.ts, so a new module appears here automatically.
 * Modules not in the company's plan are shown greyed and cannot be selected.
 */
import { ACTIONS, ACTION_LABEL, MODULES, MODULE_FEATURES, type Action, type ModuleKey } from "@/config/modules";
import { cn } from "@/lib/utils";

type PermissionMatrixProps = {
    value: string[];
    onChange?: (permissions: string[]) => void; // omit → read-only
    enabledModules: ModuleKey[];                // modules in the company's plan
};

// Checkbox that can also show a "partly selected" dash (indeterminate)
function Check({ checked, partial, disabled, onChange, label }: { checked: boolean; partial?: boolean; disabled?: boolean; onChange: () => void; label: string }) {
    return (
        <input
            type="checkbox"
            aria-label={label}
            checked={checked}
            disabled={disabled}
            onChange={onChange}
            // "indeterminate" can only be set from JavaScript, not as an HTML attribute
            ref={(el) => {
                if (el) el.indeterminate = !!partial && !checked;
            }}
            className="size-4 cursor-pointer accent-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
        />
    );
}

export default function PermissionMatrix({ value, onChange, enabledModules }: PermissionMatrixProps) {
    const readOnly = !onChange;
    const selected = new Set(value);
    const moduleKeys = Object.keys(MODULES) as ModuleKey[];

    // Every permission of one module (only the actions that feature supports)
    const permissionsOf = (module: ModuleKey) => MODULE_FEATURES[module].flatMap((f) => f.actions.map((a) => `${f.key}.${a}`));
    // Every permission the company can use
    const allowed = enabledModules.flatMap(permissionsOf);

    // Add or remove a group of permissions at once
    const setMany = (perms: string[], on: boolean) => {
        const next = new Set(selected);
        perms.forEach((p) => (on ? next.add(p) : next.delete(p)));
        onChange?.([...next]);
    };

    // Turning ON any action also turns on "view" (you can't edit what you can't see)
    const toggle = (feature: string, action: Action) => {
        const key = `${feature}.${action}`;
        if (selected.has(key)) {
            // Turning OFF "view" turns off the whole row
            setMany(action === "view" ? ACTIONS.map((a) => `${feature}.${a}`) : [key], false);
        } else {
            setMany([key, `${feature}.view`], true);
        }
    };

    const countIn = (perms: string[]) => perms.filter((p) => selected.has(p)).length;

    return (
        <div>
            {/* ---------- Toolbar ---------- */}
            {!readOnly && (
                <div className="mb-3 flex items-center gap-2 text-small">
                    <span className="text-ink-2">
                        <b className="text-ink">{countIn(allowed)}</b> of {allowed.length} permissions selected
                    </span>
                    <button type="button" onClick={() => setMany(allowed, true)} className="ms-auto rounded-control border border-border px-3 py-1.5 font-medium text-primary-700 hover:bg-primary-50">
                        Enable All
                    </button>
                    <button type="button" onClick={() => setMany(allowed, false)} className="rounded-control border border-border px-3 py-1.5 font-medium text-ink-2 hover:bg-bg">
                        Disable All
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-card border border-border">
                <table className="w-full text-small">
                    {/* ---------- Header: action columns ---------- */}
                    <thead className="bg-bg/70 text-overline font-semibold uppercase tracking-wider text-ink-3">
                        <tr>
                            <th className="px-4 py-2.5 text-start">Module / Feature</th>
                            {ACTIONS.map((a) => (
                                <th key={a} className="w-20 px-2 py-2.5 text-center">
                                    {ACTION_LABEL[a]}
                                </th>
                            ))}
                            <th className="w-16 px-2 py-2.5 text-center">All</th>
                        </tr>
                    </thead>

                    {moduleKeys.map((module) => {
                        const inPlan = enabledModules.includes(module);
                        const modulePerms = permissionsOf(module);
                        const moduleCount = countIn(modulePerms);

                        return (
                            // One <tbody> per module = one group
                            <tbody key={module} className={cn("border-t border-border", !inPlan && "opacity-50")}>
                                {/* Module header row with "select whole module" */}
                                <tr className="bg-primary-50/50">
                                    <td className="px-4 py-2 font-semibold text-ink" colSpan={ACTIONS.length + 1}>
                                        {MODULES[module]}
                                        {!inPlan && <span className="ms-2 rounded-full bg-bg px-2 py-0.5 text-caption font-normal text-ink-3">Not in your plan</span>}
                                        {inPlan && moduleCount > 0 && (
                                            <span className="ms-2 text-caption font-normal text-primary-700">
                                                {moduleCount}/{modulePerms.length}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-2 py-2 text-center">
                                        <Check
                                            label={`All ${MODULES[module]}`}
                                            checked={moduleCount === modulePerms.length}
                                            partial={moduleCount > 0}
                                            disabled={readOnly || !inPlan}
                                            onChange={() => setMany(modulePerms, moduleCount !== modulePerms.length)}
                                        />
                                    </td>
                                </tr>

                                {/* Feature rows */}
                                {MODULE_FEATURES[module].map((feature) => {
                                    const rowPerms = feature.actions.map((a) => `${feature.key}.${a}`);
                                    const rowCount = countIn(rowPerms);

                                    return (
                                        <tr key={feature.key} className="border-t border-border/60 hover:bg-bg/40">
                                            <td className="px-4 py-2 ps-8 text-ink-2">{feature.label}</td>

                                            {ACTIONS.map((action) => (
                                                <td key={action} className="px-2 py-2 text-center">
                                                    {/* "—" when this action doesn't exist for the feature */}
                                                    {feature.actions.includes(action) ? (
                                                        <Check
                                                            label={`${feature.label} ${ACTION_LABEL[action]}`}
                                                            checked={selected.has(`${feature.key}.${action}`)}
                                                            disabled={readOnly || !inPlan}
                                                            onChange={() => toggle(feature.key, action)}
                                                        />
                                                    ) : (
                                                        <span className="text-ink-3">—</span>
                                                    )}
                                                </td>
                                            ))}

                                            {/* Whole row */}
                                            <td className="px-2 py-2 text-center">
                                                <Check
                                                    label={`All ${feature.label}`}
                                                    checked={rowCount === rowPerms.length}
                                                    partial={rowCount > 0}
                                                    disabled={readOnly || !inPlan}
                                                    onChange={() => setMany(rowPerms, rowCount !== rowPerms.length)}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        );
                    })}
                </table>
            </div>
        </div>
    );
}