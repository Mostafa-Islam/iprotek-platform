"use client";
/**
 * File: components/ui/signature-pad.tsx
 * Purpose: Draw a signature with a finger, a pen or the mouse (Step 43, no package). onChange gets the drawing as a PNG file after every
 *          stroke, or null when the pad is empty. The canvas keeps a fixed size (600 × 200), so the picture is the same on every screen.
 */
import { useRef, useState } from "react";
import { Eraser } from "lucide-react";

const WIDTH = 600;
const HEIGHT = 200;

export default function SignaturePad({ label, onChange }: { label: string; onChange: (file: File | null) => void }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const drawing = useRef(false);
    const [empty, setEmpty] = useState(true);

    // Screen position → canvas position (the canvas is scaled to the dialog)
    const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        return { x: ((e.clientX - box.left) * WIDTH) / box.width, y: ((e.clientY - box.top) * HEIGHT) / box.height };
    };

    const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const ctx = e.currentTarget.getContext("2d");
        if (!ctx) return;
        e.currentTarget.setPointerCapture(e.pointerId); // the stroke goes on outside the box
        drawing.current = true;
        const { x, y } = point(e);
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#111827"; // ink: the picture is printed on white paper
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y); // a dot
        ctx.stroke();
    };

    const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!drawing.current) return;
        const ctx = e.currentTarget.getContext("2d");
        const { x, y } = point(e);
        ctx?.lineTo(x, y);
        ctx?.stroke();
    };

    const end = () => {
        if (!drawing.current) return;
        drawing.current = false;
        setEmpty(false);
        canvas.current?.toBlob((blob) => onChange(blob && new File([blob], "signature.png", { type: "image/png" })), "image/png");
    };

    const clear = () => {
        canvas.current?.getContext("2d")?.clearRect(0, 0, WIDTH, HEIGHT);
        setEmpty(true);
        onChange(null);
    };

    return (
        <div>
            <div className="relative rounded-control border border-border-strong bg-white">
                <canvas
                    ref={canvas}
                    width={WIDTH}
                    height={HEIGHT}
                    aria-label={label}
                    onPointerDown={start}
                    onPointerMove={move}
                    onPointerUp={end}
                    onPointerCancel={end}
                    className="block h-auto w-full touch-none cursor-crosshair"
                />
                {empty && <p className="pointer-events-none absolute inset-0 grid place-items-center text-small text-ink-3">Sign here</p>}
            </div>
            <button type="button" onClick={clear} disabled={empty} className="mt-2 inline-flex h-8 items-center gap-2 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg disabled:opacity-60">
                <Eraser className="size-3.5" /> Clear
            </button>
        </div>
    );
}
