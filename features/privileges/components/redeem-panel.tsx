"use client";
/**
 * File: features/privileges/components/redeem-panel.tsx
 * Purpose: The page of a partner's staff (Step 44, no login): scan the QR with the camera (jsqr, works on iPhone too) or type the card
 *          number and its code → first name, tier, valid or not → choose the offer → confirm. Each confirmation has its own key, so a
 *          double press counts once. The camera picture never leaves the phone.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, CircleAlert, Loader2, RotateCcw, XCircle } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { checkCard, redeemOffer } from "../actions";
import { textOn } from "../tones";
import type { RedeemCheck } from "../types";

const BUTTON = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-control px-5 font-semibold disabled:opacity-60";

export default function RedeemPanel({ token }: { token: string }) {
    const [card, setCard] = useState("");
    const [scanning, setScanning] = useState(false);
    const [result, setResult] = useState<RedeemCheck | null>(null);
    const [offerId, setOfferId] = useState<string | null>(null);
    const [requestKey, setRequestKey] = useState("");
    const [done, setDone] = useState<string | null>(null);
    const { pending, error, setError, run } = useAction();

    const check = useCallback(
        (text: string) => {
            setCard(text);
            setScanning(false);
            run(() => checkCard(token, text), (data) => {
                setResult(data);
                setRequestKey(crypto.randomUUID());
            });
        },
        [run, token],
    );

    const reset = () => {
        setCard("");
        setResult(null);
        setOfferId(null);
        setDone(null);
        setError(null);
    };

    // ---------- Done ----------
    if (done) {
        return (
            <div className="space-y-5 text-center">
                <CheckCircle2 className="mx-auto size-16 text-success" />
                <p className="text-h2 font-bold text-ink">Confirmed</p>
                <p className="text-ink-2">{done}</p>
                <button type="button" onClick={reset} className={cn(BUTTON, "bg-primary-600 text-white")}>
                    Next card
                </button>
            </div>
        );
    }

    // ---------- The card ----------
    if (result) {
        return (
            <div className="space-y-5">
                <div className="rounded-card p-5" style={{ backgroundColor: result.tierColor, color: textOn(result.tierColor) }}>
                    <p dir="auto" className="text-h2 font-bold">{result.firstName}</p>
                    <p>{result.tierName}</p>
                </div>
                {!result.valid ? (
                    <p className="flex items-center gap-2 rounded-control border border-danger-line bg-danger-soft p-4 font-semibold text-danger-ink">
                        <XCircle className="size-5" /> This card has expired — no offers
                    </p>
                ) : result.offers.length === 0 ? (
                    <p className="text-ink-2">There is no offer for this card right now.</p>
                ) : (
                    <fieldset className="space-y-2">
                        <legend className="mb-2 font-semibold text-ink">Choose the offer</legend>
                        {result.offers.map((o) => (
                            <label key={o.id} className={cn("flex cursor-pointer items-start gap-3 rounded-control border p-4", offerId === o.id ? "border-primary-500 bg-primary-50" : "border-border", o.problem && "cursor-not-allowed opacity-60")}>
                                <input type="radio" name="offer" disabled={!!o.problem} checked={offerId === o.id} onChange={() => setOfferId(o.id)} className="mt-1 size-4 accent-primary-600" />
                                <span>
                                    <span className="block font-medium text-ink">
                                        {o.title} — {o.discountText}
                                    </span>
                                    {o.terms && <span className="block text-caption text-ink-3">{o.terms}</span>}
                                    {o.problem && <span className="block text-caption font-medium text-danger-ink">{o.problem}</span>}
                                </span>
                            </label>
                        ))}
                    </fieldset>
                )}
                {error && (
                    <p role="alert" className="rounded-control border border-danger-line bg-danger-soft p-3 text-small font-medium text-danger-ink">
                        {error}
                    </p>
                )}
                {result.valid && result.offers.length > 0 && (
                    <button type="button" disabled={!offerId || pending} onClick={() => offerId && run(() => redeemOffer(token, { card, offerId, requestKey }), (d) => setDone(d.offerTitle))} className={cn(BUTTON, "bg-primary-600 text-white")}>
                        {pending && <Loader2 className="size-5 animate-spin" />} Confirm
                    </button>
                )}
                <button type="button" onClick={reset} className={cn(BUTTON, "border border-border bg-surface text-ink-2")}>
                    <RotateCcw className="size-4" /> Another card
                </button>
            </div>
        );
    }

    // ---------- Scan or type ----------
    return (
        <div className="space-y-5">
            {scanning ? (
                <Scanner
                    onFound={check}
                    onFail={(message) => {
                        setScanning(false);
                        setError(message);
                    }}
                />
            ) : (
                <button type="button" onClick={() => (setError(null), setScanning(true))} disabled={pending} className={cn(BUTTON, "h-16 bg-primary-600 text-white")}>
                    {pending ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />} Scan the card
                </button>
            )}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    if (card.trim()) check(card);
                }}
                className="space-y-2"
            >
                <label htmlFor="card" className="block text-small font-medium text-ink-2">
                    Or type the card number and today&apos;s code
                </label>
                <input id="card" dir="ltr" value={card} onChange={(e) => setCard(e.target.value)} placeholder="PRV-000001 123456" autoComplete="off" className={cn(inputClass, "h-12 text-center font-mono")} />
                <button type="submit" disabled={pending || !card.trim()} className={cn(BUTTON, "border border-border bg-surface text-ink-2")}>
                    Check
                </button>
            </form>
            {error && (
                <p role="alert" className="flex items-start gap-2 rounded-control border border-danger-line bg-danger-soft p-3 text-small font-medium text-danger-ink">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
                </p>
            )}
        </div>
    );
}

// Camera → canvas → jsqr, about 6 times a second; the camera stops when the code is found or the page closes
function Scanner({ onFound, onFail }: { onFound: (text: string) => void; onFail: (message: string) => void }) {
    const video = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        let stream: MediaStream | null = null;
        let timer: ReturnType<typeof setInterval> | undefined;
        let stopped = false;

        async function start() {
            try {
                const [{ default: jsQR }, media] = await Promise.all([import("jsqr"), navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })]);
                stream = media;
                if (stopped || !video.current) return media.getTracks().forEach((t) => t.stop());
                video.current.srcObject = media;
                await video.current.play();
                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
                timer = setInterval(() => {
                    const v = video.current;
                    if (!v?.videoWidth) return;
                    const scale = Math.min(1, 640 / v.videoWidth);
                    canvas.width = v.videoWidth * scale;
                    canvas.height = v.videoHeight * scale;
                    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
                    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const found = jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" });
                    if (found?.data && !stopped) {
                        stopped = true;
                        clearInterval(timer);
                        onFound(found.data);
                    }
                }, 160);
            } catch {
                if (!stopped) onFail("The camera can't be used — allow it in the browser, or type the card number");
            }
        }
        void start();
        return () => {
            stopped = true;
            clearInterval(timer);
            stream?.getTracks().forEach((t) => t.stop());
        };
    }, [onFound, onFail]);

    return <video ref={video} muted playsInline className="aspect-square w-full rounded-card bg-ink object-cover" aria-label="Camera" />;
}
