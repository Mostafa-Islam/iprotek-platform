/**
 * File: features/communication/components/rich-text.tsx
 * Purpose: Draws a stored text (Step 42, rich-text.ts) as React elements: bold, lists, links. React escapes every text and the links
 *          are https / mailto only, so nothing typed can run as code (never dangerouslySetInnerHTML). dir="auto" for Arabic.
 */
import { cn } from "@/lib/utils";
import { parseRichText, type Inline } from "../rich-text";

export default function RichText({ text, className }: { text: string; className?: string }) {
    return (
        <div className={cn("space-y-3 wrap-break-word text-ink-2", className)}>
            {parseRichText(text).map((block, i) =>
                block.type === "list" ? (
                    <ul key={i} dir="auto" className="list-disc space-y-1 ps-5">
                        {block.items.map((item, j) => (
                            <li key={j}>
                                <Line parts={item} />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p key={i} dir="auto">
                        {block.lines.map((line, j) => (
                            <span key={j}>
                                {j > 0 && <br />}
                                <Line parts={line} />
                            </span>
                        ))}
                    </p>
                )
            )}
        </div>
    );
}

// One line: text, bold, links (they open in a new tab that can't reach this one)
function Line({ parts }: { parts: Inline[] }) {
    return parts.map((p, i) => {
        const content =
            p.type === "link" ? (
                <a href={p.href} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-600 underline hover:text-primary-700">
                    {p.text}
                </a>
            ) : (
                p.text
            );
        return p.bold ? (
            <strong key={i} className="font-semibold text-ink">
                {content}
            </strong>
        ) : (
            <span key={i}>{content}</span>
        );
    });
}
