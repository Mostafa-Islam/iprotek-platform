"use client";
/**
 * File: features/communication/components/newsletter-form.tsx
 * Purpose: New / Edit Newsletter or Memo form (one form for both — pass "newsletter" to edit, Step 42): kind, title (= the email's
 *          subject), text, audience. It saves a draft; attachments, preview, test and sending are on its page.
 */
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Newspaper, UsersRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { cn } from "@/lib/utils";
import { createNewsletter, updateNewsletter } from "../actions";
import { toNewsletterForm } from "../payload";
import { newsletterFormSchema, type NewsletterFormValues } from "../schema";
import type { FormOptions, Newsletter } from "../types";
import AudiencePicker from "./audience-picker";
import { FormFooter } from "./parts";
import RichTextField from "./rich-text-field";

type NewsletterFormProps = { options: FormOptions; newsletter?: Newsletter; onCancel: () => void; onSaved: (id: string) => void };

export default function NewsletterForm({ options, newsletter, onCancel, onSaved }: NewsletterFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<NewsletterFormValues>({ resolver: zodResolver(newsletterFormSchema), mode: "onTouched", defaultValues: toNewsletterForm(newsletter) });

    // Save (create or update); API errors go to the footer
    const onSubmit = async (values: NewsletterFormValues) => {
        if (newsletter) {
            const result = await updateNewsletter(newsletter.id, values);
            return result.ok ? onSaved(newsletter.id) : setError("root", { message: result.error });
        }
        const result = await createNewsletter(values);
        return result.ok ? onSaved(result.data.id) : setError("root", { message: result.error });
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Text ---------- */}
                <FormSection icon={Newspaper} title="Message">
                    <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                        <Field label="Kind" htmlFor="kind">
                            <select id="kind" {...register("kind")} className={cn(inputClass, "h-10")}>
                                <option value="NEWSLETTER">Newsletter</option>
                                <option value="MEMO">Memo</option>
                            </select>
                        </Field>
                        <Field label="Title" htmlFor="title" required error={errors.title?.message} hint="Also the subject of the email">
                            <input id="title" dir="auto" {...register("title")} aria-invalid={!!errors.title} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Field label="Text" htmlFor="body" required error={errors.body?.message} hint={'The email starts with "Dear <name>,"'}>
                        <Controller control={control} name="body" render={({ field }) => <RichTextField id="body" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={!!errors.body} rows={10} />} />
                    </Field>
                </FormSection>

                {/* ---------- Who ---------- */}
                <FormSection icon={UsersRound} title="Who gets it">
                    <Controller control={control} name="audience" render={({ field }) => <AudiencePicker value={field.value} onChange={field.onChange} options={options} />} />
                    {errors.audience && <p className="text-caption text-danger-ink">{errors.audience.message ?? errors.audience.root?.message}</p>}
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="border-t border-border px-6 py-4">
                <FormFooter error={errors.root?.message} pending={isSubmitting} label={newsletter ? "Save Changes" : "Save Draft"} onCancel={onCancel} />
            </div>
        </form>
    );
}
