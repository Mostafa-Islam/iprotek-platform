/**
 * File: i18n/phrase-scan.mts
 * Purpose: Finds every text the resident app shows through <Tx>, tr("…") or the shared parts (PageHeader, EmptyState, Field, Badge…) in the
 *          files residents can open (Step 44). Used only by phrases.test.mts: a text without Arabic fails the test.
 *          {values} inside a text become {1}, {2}… — the same form as the keys of phrases.ts.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";

// Parts that translate these string attributes themselves
const OWN: Record<string, string[]> = {
    PageHeader: ["title", "description"],
    EmptyState: ["title", "description"],
    Modal: ["title", "description"],
    SectionCard: ["title", "description"],
    ConfirmDialog: ["title", "message", "confirmLabel"],
    DialogFooter: ["label"],
    Field: ["label", "hint"],
    FormSection: ["title"],
    FileDrop: ["title", "hint"],
    Switch: ["label", "description"],
    InfoItem: ["label"],
    DetailHeader: ["subtitle"],
    FilterSelect: ["label"],
    WidgetCard: ["title"],
};
const CHILDREN = new Set(["Tx", "Badge", "WidgetEmpty"]);
const hasLetters = (s: string) => /[A-Za-z]{2,}/.test(s);

const decode = (s: string) => s.replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');

// The texts one expression can give: "a" : "b" gives both; a template gives one with {1}
function textsOf(node: ts.Expression): string[] {
    if (ts.isParenthesizedExpression(node)) return textsOf(node.expression);
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
    if (ts.isConditionalExpression(node)) return [...textsOf(node.whenTrue), ...textsOf(node.whenFalse)];
    if (ts.isBinaryExpression(node) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(node.operatorToken.kind)) return [...textsOf(node.right), ...(node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ? [""] : textsOf(node.left))];
    if (ts.isTemplateExpression(node)) return [node.head.text, ...node.templateSpans.map((s) => s.literal.text)].reduce<string[]>((list, part, i) => {
        if (i === 0) return [part];
        const inner = textsOf(node.templateSpans[i - 1].expression).filter((t) => t !== "\u0000");
        return list.flatMap((t) => (inner.length ? inner : ["\u0000"]).map((v) => `${t}${v}${part}`));
    }, []);
    return ["\u0000"]; // a value
}

const number = (text: string) => {
    let n = 0;
    return text.replace(/\u0000/g, () => `{${++n}}`);
};

export function phrasesOf(file: string): string[] {
    const sf = ts.createSourceFile(file, readFileSync(file, "utf8").replace(/\r\n/g, "\n"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const found = new Set<string>();
    const keep = (texts: string[]) => {
        for (const t of texts) {
            const text = number(decode(t).replace(/\s+/g, " ").trim());
            if (hasLetters(text.replace(/\{\d+\}/g, ""))) found.add(text);
        }
    };
    const childTexts = (children: ts.NodeArray<ts.JsxChild>): string[] =>
        children.reduce<string[]>((list, c) => {
            const parts = ts.isJsxText(c) ? [jsxText(c.text)] : ts.isJsxExpression(c) && c.expression ? textsOf(c.expression) : [""];
            return list.flatMap((t) => parts.map((p) => t + p));
        }, [""]);
    const visit = (node: ts.Node) => {
        if (ts.isJsxElement(node) && CHILDREN.has(node.openingElement.tagName.getText())) keep(childTexts(node.children));
        if (ts.isJsxAttribute(node)) {
            const tag = node.parent.parent.tagName.getText();
            const init = node.initializer;
            if (OWN[tag]?.includes(node.name.getText()) && init) keep(ts.isStringLiteral(init) ? [init.text] : ts.isJsxExpression(init) && init.expression ? textsOf(init.expression) : []);
        }
        if (ts.isCallExpression(node) && node.expression.getText() === "tr" && node.arguments[0]) keep(textsOf(node.arguments[0]));
        ts.forEachChild(node, visit);
    };
    visit(sf);
    return [...found];
}

// Texts written straight into the page, without any translation: <p>Pinned</p>, aria-label="Back"
export function rawTexts(file: string): string[] {
    const sf = ts.createSourceFile(file, readFileSync(file, "utf8").replace(/\r\n/g, "\n"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const found: string[] = [];
    const visit = (node: ts.Node) => {
        if (ts.isJsxText(node) && hasLetters(decode(node.text))) {
            const tag = ts.isJsxElement(node.parent) ? node.parent.openingElement.tagName.getText() : "";
            // A badge with an icon beside its text isn't translated by itself: the text needs its own <Tx>
            const plain = ts.isJsxElement(node.parent) && node.parent.children.every((c) => !ts.isJsxElement(c) && !ts.isJsxSelfClosingElement(c));
            if (!CHILDREN.has(tag) || !plain) found.push(node.text.trim());
        }
        if (ts.isJsxAttribute(node) && ["aria-label", "placeholder", "title", "alt"].includes(node.name.getText()) && node.initializer && ts.isStringLiteral(node.initializer) && hasLetters(node.initializer.text)) {
            const tag = node.parent.parent.tagName.getText();
            if (!OWN[tag]?.includes(node.name.getText())) found.push(node.initializer.text);
        }
        ts.forEachChild(node, visit);
    };
    visit(sf);
    return found;
}

// JSX rules: a line break with its spaces disappears at the edges and becomes one space inside
function jsxText(text: string): string {
    const lines = text.split("\n");
    if (lines.length === 1) return text;
    return lines.map((l, i) => (i === 0 ? l.trimEnd() : i === lines.length - 1 ? l.trimStart() : l.trim())).filter(Boolean).join(" ");
}
