/**
 * TerraMorph rich text
 *
 * One small, dependency-free grammar shared by the Morphe composer and the
 * reply renderer. It covers the formats a premium intake conversation needs:
 *
 *   **bold**      *italic*      __underline__      ==highlight==
 *   ~~strike~~    `code`        # heading          > quote
 *   - bullet      1. ordered    --- rule           ``` fenced code ```
 *
 * The same markers are understood by the Word export, so a message keeps its
 * emphasis when it moves from the chat into a document.
 */
import type { ReactNode } from "react";

export type InlineFormat = "bold" | "italic" | "underline" | "highlight";

const INLINE_PATTERN =
  /(\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|==[^=\n]+==|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|https?:\/\/[^\s]+)/g;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Render the inline marks inside a single line of text. */
export function renderInline(text: string, keyPrefix = "i"): ReactNode[] {
  const parts = text.split(INLINE_PATTERN);
  return parts.map((part, index) => {
    if (!part) return null;
    const key = `${keyPrefix}-${index}`;

    if (/^\*\*[^*\n]+\*\*$/.test(part)) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (/^__[^_\n]+__$/.test(part)) return <u key={key} className="msg-u">{part.slice(2, -2)}</u>;
    if (/^~~[^~\n]+~~$/.test(part)) return <s key={key}>{part.slice(2, -2)}</s>;
    if (/^==[^=\n]+==$/.test(part)) return <mark key={key} className="msg-mark">{part.slice(2, -2)}</mark>;
    if (/^\*[^*\n]+\*$/.test(part)) return <em key={key}>{part.slice(1, -1)}</em>;
    if (/^_[^_\n]+_$/.test(part)) return <em key={key}>{part.slice(1, -1)}</em>;
    if (/^`[^`\n]+`$/.test(part)) return <code key={key} className="msg-code">{part.slice(1, -1)}</code>;

    if (/^https?:\/\//.test(part)) {
      const match = part.match(/^(https?:\/\/[^\s)]+)([),.!?;:]*)$/);
      const url = match?.[1] ?? part;
      const trailing = match?.[2] ?? "";
      return (
        <span key={key}>
          <a href={url} target="_blank" rel="noreferrer" className="msg-link">{url}</a>
          {trailing}
        </span>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

const isHeading = (line: string) => /^(#{1,4})\s+/.test(line);
const isRule = (line: string) => /^\s*(?:---+|\*\*\*+)\s*$/.test(line);
const isBullet = (line: string) => /^\s*[-*•]\s+/.test(line);
const isOrdered = (line: string) => /^\s*\d+[.)]\s+/.test(line);
const isQuote = (line: string) => /^\s*>\s?/.test(line);
const isFence = (line: string) => /^\s*```/.test(line);
const startsBlock = (line: string) =>
  isHeading(line) || isRule(line) || isBullet(line) || isOrdered(line) || isQuote(line) || isFence(line);

const cleanListItem = (line: string) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "");

/** Render a full multi-line reply with headings, lists, quotes, rules and code. */
export function RichContent({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i += 1; continue; }

    // Fenced code block
    if (isFence(line)) {
      const language = line.replace(/^\s*```/, "").trim();
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !isFence(lines[i])) { body.push(lines[i]); i += 1; }
      i += 1;
      blocks.push(
        <pre key={`b-${key++}`} className="msg-pre" data-language={language || undefined}>
          <code>{body.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Heading
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = Math.min(heading[1].length, 3);
      const Tag = (`h${level + 2}`) as "h3" | "h4" | "h5";
      blocks.push(
        <Tag key={`b-${key++}`} className={`msg-h msg-h${level}`}>{renderInline(heading[2], `b-${key}`)}</Tag>,
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (isRule(line)) {
      blocks.push(<hr key={`b-${key++}`} className="msg-hr" />);
      i += 1;
      continue;
    }

    // Blockquote
    if (isQuote(line)) {
      const body: string[] = [];
      while (i < lines.length && isQuote(lines[i])) {
        body.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote key={`b-${key++}`} className="msg-quote">{body.map((l, li) => <p key={li}>{renderInline(l, `b-${key}-${li}`)}</p>)}</blockquote>,
      );
      continue;
    }

    // Ordered list
    if (isOrdered(line)) {
      const items: string[] = [];
      while (i < lines.length && isOrdered(lines[i])) { items.push(cleanListItem(lines[i])); i += 1; }
      blocks.push(
        <ol key={`b-${key++}`} className="msg-list msg-list-ordered">
          {items.map((item, li) => <li key={li}>{renderInline(item, `b-${key}-${li}`)}</li>)}
        </ol>,
      );
      continue;
    }

    // Bullet list
    if (isBullet(line)) {
      const items: string[] = [];
      while (i < lines.length && isBullet(lines[i])) { items.push(cleanListItem(lines[i])); i += 1; }
      blocks.push(
        <ul key={`b-${key++}`} className="msg-list">
          {items.map((item, li) => <li key={li}>{renderInline(item, `b-${key}-${li}`)}</li>)}
        </ul>,
      );
      continue;
    }

    // Paragraph: gather until a blank line or the start of another block
    const paragraph: string[] = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) {
      paragraph.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <p key={`b-${key++}`} className="msg-p">
        {paragraph.map((l, li) => (
          <span key={li}>
            {li > 0 ? <br /> : null}
            {renderInline(l, `b-${key}-${li}`)}
          </span>
        ))}
      </p>,
    );
  }

  return <>{blocks}</>;
}

/* --------------------------------------------------------- composer editing */

const FORMAT_MARKERS: Record<InlineFormat, readonly [string, string]> = {
  bold: ["**", "**"],
  italic: ["*", "*"],
  underline: ["__", "__"],
  highlight: ["==", "=="],
};

export interface EditResult { value: string; start: number; end: number }

/**
 * Toggle an inline mark around the current selection.
 * - A selection is wrapped (and unwrapped again if the marks are already there).
 * - An empty selection inserts the pair with the caret between the marks.
 */
export function applyInlineFormat(
  value: string,
  start: number,
  end: number,
  format: InlineFormat,
): EditResult {
  const [open, close] = FORMAT_MARKERS[format];
  const selected = value.slice(start, end);
  const before = value.slice(0, start);
  const after = value.slice(end);

  // Unwrap when the marks sit just outside the selection.
  if (selected && before.endsWith(open) && after.startsWith(close)) {
    const nextValue = before.slice(0, -open.length) + selected + after.slice(close.length);
    return { value: nextValue, start: start - open.length, end: end - open.length };
  }

  // Unwrap when the selection already includes the marks.
  if (selected.length > open.length + close.length && selected.startsWith(open) && selected.endsWith(close)) {
    const inner = selected.slice(open.length, selected.length - close.length);
    return { value: before + inner + after, start, end: start + inner.length };
  }

  const nextValue = `${before}${open}${selected}${close}${after}`;
  const caret = start + open.length;
  return { value: nextValue, start: caret, end: caret + selected.length };
}

/** Prefix every line touched by the selection (bullets, numbering, quotes). */
export function applyLineFormat(
  value: string,
  start: number,
  end: number,
  kind: "bullet" | "ordered" | "quote",
): EditResult {
  const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const lineEndRaw = value.indexOf("\n", end);
  const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw;
  const block = value.slice(lineStart, lineEnd);
  const rows = block.split("\n");

  const bulletRe = /^\s*[-*•]\s+/;
  const orderedRe = /^\s*\d+[.)]\s+/;
  const quoteRe = /^\s*>\s?/;

  const already = kind === "bullet"
    ? rows.every((r) => !r.trim() || bulletRe.test(r))
    : kind === "ordered"
      ? rows.every((r) => !r.trim() || orderedRe.test(r))
      : rows.every((r) => !r.trim() || quoteRe.test(r));

  const nextRows = rows.map((row, index) => {
    if (!row.trim()) return row;
    if (already) {
      if (kind === "bullet") return row.replace(bulletRe, "");
      if (kind === "ordered") return row.replace(orderedRe, "");
      return row.replace(quoteRe, "");
    }
    // Clear a competing prefix before adding the requested one.
    const bare = row.replace(bulletRe, "").replace(orderedRe, "").replace(quoteRe, "");
    if (kind === "bullet") return `- ${bare}`;
    if (kind === "ordered") return `${index + 1}. ${bare}`;
    return `> ${bare}`;
  });

  const nextBlock = nextRows.join("\n");
  const nextValue = value.slice(0, lineStart) + nextBlock + value.slice(lineEnd);
  return { value: nextValue, start: lineStart, end: lineStart + nextBlock.length };
}

/** Strip rich-text markers for plain-text contexts (copy, TTS, file names). */
export function stripMarkup(value: string): string {
  const pattern = new RegExp(INLINE_PATTERN.source, "g");
  return value
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?/g, ""))
    .replace(/^\s{0,3}#{1,4}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "")
    .replace(pattern, (token) => {
      if (/^https?:\/\//.test(token)) return token;
      const [open] = token.startsWith("**") || token.startsWith("__") || token.startsWith("==") || token.startsWith("~~")
        ? [token.slice(0, 2)]
        : [token.slice(0, 1)];
      const close = open;
      if (token.length <= open.length + close.length) return token;
      return token.slice(open.length, token.length - close.length);
    });
}

/** Keep the marker grammar predictable for the Word exporter. */
export function inlineSegments(value: string): Array<{ text: string; bold?: boolean; italic?: boolean; underline?: boolean; highlight?: boolean; strike?: boolean; code?: boolean }> {
  const pattern = new RegExp(INLINE_PATTERN.source, "g");
  const segments: Array<{ text: string; bold?: boolean; italic?: boolean; underline?: boolean; highlight?: boolean; strike?: boolean; code?: boolean }> = [];
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(value))) {
    if (match.index > last) segments.push({ text: value.slice(last, match.index) });
    const token = match[0];
    if (/^\*\*[^*\n]+\*\*$/.test(token)) segments.push({ text: token.slice(2, -2), bold: true });
    else if (/^__[^_\n]+__$/.test(token)) segments.push({ text: token.slice(2, -2), underline: true });
    else if (/^~~[^~\n]+~~$/.test(token)) segments.push({ text: token.slice(2, -2), strike: true });
    else if (/^==[^=\n]+==$/.test(token)) segments.push({ text: token.slice(2, -2), highlight: true });
    else if (/^\*[^*\n]+\*$/.test(token)) segments.push({ text: token.slice(1, -1), italic: true });
    else if (/^_[^_\n]+_$/.test(token)) segments.push({ text: token.slice(1, -1), italic: true });
    else if (/^`[^`\n]+`$/.test(token)) segments.push({ text: token.slice(1, -1), code: true });
    else segments.push({ text: token });
    last = match.index + token.length;
  }

  if (last < value.length) segments.push({ text: value.slice(last) });
  return segments.length ? segments : [{ text: value }];
}

export { escapeRegExp };
