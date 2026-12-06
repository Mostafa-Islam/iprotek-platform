"use client";
/**
 * File: features/locations/components/add-level-button.tsx
 * Purpose: "Add Level" button for the Levels page — opens the Add Level modal
 * and shows a success message after the level is created.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Layers, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import LevelForm from "./level-form";
import type { Building, Level, Unit } from "../types";

type AddLevelButtonProps = {
    buildings: Building[];
    levels: Level[];
    units: Unit[];
};

export default function AddLevelButton({ buildings, levels, units }: AddLevelButtonProps) {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    // Hide the success message after 4 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 4000);
        return () => clearTimeout(timer);
    }, [message]);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Plus className="size-4" />
                Add Level
            </button>

            {/* The form mounts only while open → it always starts empty with the latest levels */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-5xl" icon={Layers} title="Add Level" description="Add a new level to a building and set up its units">
                {open && (
                    <LevelForm
                        buildings={buildings}
                        levels={levels}
                        units={units}
                        onCancel={() => setOpen(false)}
                        onCreated={({ name, building, units: count }) => {
                            setOpen(false);
                            setMessage(`${name} added to ${building} with ${count} units`);
                        }}
                    />
                )}
            </Modal>

            {message && (
                <div role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
                    <CheckCircle2 className="size-4" />
                    {message}
                </div>
            )}
        </>
    );
}