"use client";
/**
 * File: features/maintenance/defects/components/convert-request-form.tsx
 * Purpose: "Convert to Defect" dialog body of a work request (Step 36, reviewers with work-requests.approve + defects.create):
 *          the request's place is under a contractor's DLP, so it becomes a DLP defect instead of a work order. Title,
 *          description, DEFECT category and severity (guessed from the requester's priority); the place, the reporter (the
 *          requester) and the reported date (the day the request was sent) come from the request (API). Saving creates AND
 *          links the defect (one transaction, only once → 409 the second time).
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShieldCheck } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import type { WorkRequest } from "../../work-requests/types";
import { convertRequestToDefect } from "../actions";
import { defectValuesFromRequest, toDefectFromRequestPayload } from "../payload";
import { defectFromRequestFormSchema, type DefectFromRequestFormValues } from "../schema";
import { SEVERITY_HINT, SEVERITY_OPTIONS } from "../tones";
import type { DefectFormOptions } from "../types";

type ConvertRequestFormProps = { request: WorkRequest; categories: DefectFormOptions["categories"]; onCancel: () => void; onDone: (message: string) => void };

export default function ConvertRequestForm({ request, categories, onCancel, onDone }: ConvertRequestFormProps) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<DefectFromRequestFormValues>({ resolver: zodResolver(defectFromRequestFormSchema), defaultValues: defectValuesFromRequest(request) });

    const onSubmit = async (v: DefectFromRequestFormValues) => {
        const result = await convertRequestToDefect(request.id, toDefectFromRequestPayload(v, request));
        if (!result.ok) return setError("root", { message: result.error });
        onDone(`${result.data.defectNumber} created from ${request.requestNumber}`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                {request.dlp && (
                    <p className="flex items-start gap-2 rounded-control border border-success-line bg-success-soft px-3 py-2 text-small text-success-ink">
                        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                        DLP rule: {request.dlp.reason}
                    </p>
                )}
                <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                    <input id="title" {...register("title")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Description" htmlFor="description" required error={errors.description?.message}>
                    <textarea id="description" rows={4} {...register("description")} className={cn(inputClass, "py-2")} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Defect category" htmlFor="categoryId">
                        <select id="categoryId" {...register("categoryId")} className={cn(inputClass, "h-10")}>
                            <option value="">No category</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Severity" htmlFor="severity" required error={errors.severity?.message}>
                        <select id="severity" {...register("severity")} className={cn(inputClass, "h-10")}>
                            {SEVERITY_OPTIONS.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label} — {SEVERITY_HINT[s.value]}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>
                <p className="text-caption text-ink-3">
                    Place, reporter ({request.requesterName}) and reported date (the day the request was sent) come from the request. The requester follows the defect on their request.
                </p>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Create & Link Defect
                </button>
            </div>
        </form>
    );
}
