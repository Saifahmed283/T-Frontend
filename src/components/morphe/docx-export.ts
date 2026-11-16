/**
 * TerraMorph Word export
 *
 * Turns a Morphe conversation into a formal, branded .docx record:
 * cover block, structured message bodies, preserved emphasis, sources,
 * and the TerraMorph signature. Uses the `docx` package (no server round-trip).
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  PageNumber,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import type { IRunOptions } from "docx";
import { inlineSegments } from "./richText";
import type { ExportMessage, ExportOptions } from "./transcript";

const NAVY = "0F1C2E";
const GOLD = "C9A227";
const INK = "2B3440";
const MUTED = "6B7280";
const PAPER = "FBF9F0";
const RULE = "D8D4C4";
const HEADING_FONT = "Garamond";
const BODY_FONT = "Calibri";

const rule = (color = RULE, size = 4) => ({
  bottom: { color, style: BorderStyle.SINGLE, size, space: 6 },
});

const run = (text: string, options: Partial<Omit<IRunOptions, "text">> = {}) =>
  new TextRun({ text, font: BODY_FONT, size: 21, color: INK, ...options });

const segments = (text: string, base: Partial<Omit<IRunOptions, "text">> = {}) =>
  inlineSegments(text).map((segment) =>
    run(segment.text, {
      ...base,
      bold: segment.bold || base.bold,
      italics: segment.italic || base.italics,
      underline: segment.underline ? {} : base.underline,
      strike: segment.strike || base.strike,
      highlight: segment.highlight ? "yellow" : base.highlight,
      font: segment.code ? "Consolas" : base.font,
    }),
  );

/** Convert one message body into Word paragraphs, keeping the mark grammar. */
function bodyParagraphs(content: string): Paragraph[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const out: Paragraph[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }

    // Fenced code
    if (/^\s*```/.test(line)) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) { body.push(lines[i]); i += 1; }
      i += 1;
      out.push(new Paragraph({
        spacing: { before: 90, after: 140, line: 260 },
        shading: { fill: PAPER },
        indent: { left: 180, right: 180 },
        children: body.map((row) => run(row, { font: "Consolas", size: 18 })),
      }));
      continue;
    }

    // Heading
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = Math.min(heading[1].length, 3);
      out.push(new Paragraph({
        spacing: { before: level === 1 ? 260 : 200, after: 90, line: 260 },
        border: level === 1 ? rule(GOLD, 6) : undefined,
        children: segments(heading[2], {
          bold: true,
          font: HEADING_FONT,
          size: level === 1 ? 32 : level === 2 ? 26 : 23,
          color: NAVY,
        }),
      }));
      i += 1;
      continue;
    }

    // Rule
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(line)) {
      out.push(new Paragraph({ spacing: { before: 80, after: 140 }, border: rule(), children: [] }));
      i += 1;
      continue;
    }

    // Quote
    if (/^\s*>\s?/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        body.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      out.push(new Paragraph({
        spacing: { before: 90, after: 140, line: 300 },
        indent: { left: 260 },
        border: { left: { color: GOLD, style: BorderStyle.SINGLE, size: 12, space: 10 } },
        children: body.flatMap((row, index) => [
          ...(index > 0 ? [run("", { break: 1 })] : []),
          ...segments(row, { italics: true, color: MUTED }),
        ]),
      }));
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ""));
        i += 1;
      }
      items.forEach((item, index) => {
        out.push(new Paragraph({
          spacing: { before: 40, after: 60, line: 290 },
          indent: { left: 360, hanging: 220 },
          children: [
            run(`${index + 1}.  `, { bold: true, color: GOLD }),
            ...segments(item),
          ],
        }));
      });
      continue;
    }

    // Bullet list
    if (/^\s*[-*â€¢]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*â€¢]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*â€¢]\s+/, ""));
        i += 1;
      }
      items.forEach((item) => {
        out.push(new Paragraph({
          spacing: { before: 40, after: 60, line: 290 },
          indent: { left: 360, hanging: 220 },
          children: [run("â€¢  ", { bold: true, color: GOLD }), ...segments(item)],
        }));
      });
      continue;
    }

    // Paragraph
    const paragraph: string[] = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s+|^\s*(?:[-*â€¢]|\d+[.)])\s+|^\s*>\s?|^\s*```/.test(lines[i])) {
      paragraph.push(lines[i]);
      i += 1;
    }
    out.push(new Paragraph({
      spacing: { before: 40, after: 120, line: 300 },
      children: paragraph.flatMap((row, index) => [
        ...(index > 0 ? [run("", { break: 1 })] : []),
        ...segments(row),
      ]),
    }));
  }

  return out;
}

const signature = () => new Paragraph({
  spacing: { before: 180, after: 120 },
  border: { top: { color: GOLD, style: BorderStyle.SINGLE, size: 6, space: 8 } },
  children: [
    run("Morphe", { bold: true, font: HEADING_FONT, size: 22, color: NAVY }),
    run("   Â·   TerraMorph   Â·   Leverage for Good", {
      size: 15,
      color: GOLD,
      allCaps: true,
      characterSpacing: 24,
    }),
  ],
});

function sourcesParagraphs(message: ExportMessage): Paragraph[] {
  const items = message.citations?.length
    ? message.citations.map((c) => ({ label: c.title, url: c.url }))
    : (message.links ?? []).map((l) => ({ label: l.label, url: l.url }));

  if (!items.length) return [];

  return [
    new Paragraph({
      spacing: { before: 160, after: 60 },
      children: [run("SOURCES", { bold: true, size: 15, color: MUTED, characterSpacing: 30 })],
    }),
    ...items.map((item) => new Paragraph({
      spacing: { after: 40, line: 260 },
      indent: { left: 240, hanging: 180 },
      children: [
        run("Â·  ", { color: GOLD, bold: true }),
        run(item.label, { bold: true, size: 19 }),
        ...(item.url ? [run(`  â€”  ${item.url}`, { size: 17, color: MUTED })] : []),
      ],
    })),
  ];
}

export async function buildConversationDocx({ messages, lang, formatTime }: ExportOptions): Promise<Blob> {
  const arabic = lang === "ar";
  const now = new Intl.DateTimeFormat(arabic ? "ar" : "en", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());

  const titleLabel = arabic ? "Ù…Ø­Ø§Ø¯Ø«Ø© Ù…ÙˆØ±ÙÙŠ" : "Morphe Conversation";
  const kicker = arabic ? "ØªÙŠØ±Ø§Ù…ÙˆØ±Ù Â· Ø³Ø¬Ù„ Ø§Ø³ØªÙ‚Ø¨Ø§Ù„" : "TERRAMORPH Â· INTAKE RECORD";
  const subtitle = arabic
    ? "Ø³Ø¬Ù„ Ø±Ø³Ù…ÙŠ Ø£Ø¹Ø¯Ù‘Ù‡ Ù…ÙˆØ±ÙÙŠØŒ Ø±ÙÙŠÙ‚ Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ ÙÙŠ ØªÙŠØ±Ø§Ù…ÙˆØ±Ù."
    : "A formal record prepared by Morphe, your TerraMorph intake companion.";
  const prospect = arabic ? "Ø§Ù„Ø²Ø§Ø¦Ø±" : "PROSPECT";
  const morphe = arabic ? "Ù…ÙˆØ±ÙÙŠ" : "MORPHE";

  const cover: Paragraph[] = [
    new Paragraph({
      spacing: { before: 260, after: 80 },
      children: [run(kicker, { bold: true, size: 16, color: GOLD, characterSpacing: 45 })],
    }),
    new Paragraph({
      spacing: { after: 90, line: 300 },
      children: [run(titleLabel, { bold: true, font: HEADING_FONT, size: 56, color: NAVY })],
    }),
    new Paragraph({
      spacing: { after: 120, line: 300 },
      children: [run(subtitle, { size: 22, color: MUTED, italics: true })],
    }),
    new Paragraph({
      spacing: { after: 260 },
      border: rule(GOLD, 8),
      children: [run(now, { size: 18, color: MUTED })],
    }),
  ];

  const body: Paragraph[] = [];

  messages.forEach((message, index) => {
    const isMorphe = message.role === "morphe";
    const label = isMorphe ? morphe : prospect;
    const time = message.timestamp ? formatTime(message.timestamp) : "";

    body.push(new Paragraph({
      spacing: { before: index === 0 ? 40 : 260, after: 40 },
      children: [
        run(label, {
          bold: true,
          size: 17,
          color: isMorphe ? GOLD : MUTED,
          characterSpacing: 35,
        }),
        ...(time ? [run(`   ${time}`, { size: 16, color: MUTED })] : []),
        ...(isMorphe && message.searchUsed
          ? [run(`   Â·   ${arabic ? "Ù…Ø¹Ø±ÙØ© Ù…ÙˆØ«Ù‘Ù‚Ø©" : "KNOWLEDGE"}` , { size: 14, color: GOLD, bold: true, characterSpacing: 20 })]
          : []),
      ],
    }));

    body.push(...bodyParagraphs(message.content || ""));

    if (isMorphe) {
      body.push(...sourcesParagraphs(message));
      body.push(signature());
    }
  });

  const header = new Header({
    children: [
      new Paragraph({
        spacing: { after: 60 },
        border: rule(RULE, 4),
        children: [
          run(arabic ? "Ù…ÙˆØ±ÙÙŠ Â· Ø³Ø¬Ù„ Ø§Ø³ØªÙ‚Ø¨Ø§Ù„" : "MORPHE Â· INTAKE RECORD", {
            bold: true,
            size: 14,
            color: MUTED,
            characterSpacing: 35,
          }),
          run("                                        ", { size: 14 }),
          run("TERRAMORPH", { bold: true, size: 14, color: NAVY, characterSpacing: 45 }),
        ],
      }),
    ],
  });

  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          run(arabic ? "ØªÙŠØ±Ø§Ù…ÙˆØ±Ù Ù„Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª Â· Ø§Ù„Ù‚Ø§Ù‡Ø±Ø© Â· Ø§Ù„Ø±Ø§ÙØ¹Ø© Ù„Ù„Ø®ÙŠØ±" : "TerraMorph Advisory LLC Â· Cairo Â· Leverage for Good", {
            size: 14,
            color: MUTED,
            characterSpacing: 20,
          }),
          run("   Â·   ", { size: 14, color: GOLD }),
          new TextRun({ children: [PageNumber.CURRENT], font: BODY_FONT, size: 14, color: MUTED }),
        ],
      }),
    ],
  });

  const doc = new Document({
    creator: "Morphe Â· TerraMorph",
    title: titleLabel,
    description: subtitle,
    styles: {
      default: {
        document: {
          run: { font: BODY_FONT, size: 21, color: INK },
          paragraph: { spacing: { line: 300, after: 120 } },
        },
        heading1: { run: { font: HEADING_FONT, size: 32, bold: true, color: NAVY } },
        heading2: { run: { font: HEADING_FONT, size: 26, bold: true, color: NAVY } },
        heading3: { run: { font: HEADING_FONT, size: 23, bold: true, color: NAVY } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 },
          },
        },
        headers: { default: header },
        footers: { default: footer },
        children: [...cover, ...body],
      },
    ],
  });

  return Packer.toBlob(doc);
}

