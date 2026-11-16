/**
 * Transcript formatting shared by the Word and Markdown exports.
 * Kept free of heavy dependencies so the chat bundle stays lean.
 */

export interface ExportMessage {
  role: "morphe" | "user";
  content: string;
  timestamp?: string;
  links?: Array<{ label: string; url: string }>;
  citations?: Array<{ title: string; url?: string }>;
  searchUsed?: boolean;
}

export interface ExportOptions {
  messages: ExportMessage[];
  lang: "en" | "ar";
  formatTime: (iso?: string) => string;
}

export function signatureLine(lang: "en" | "ar"): string {
  return lang === "ar"
    ? "— مورفي · تيرامورف · الرافعة للخير"
    : "— Morphe · TerraMorph · Leverage for Good";
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** A formal, portable Markdown transcript with the TerraMorph cover and signature. */
export function buildConversationMarkdown({ messages, lang, formatTime }: ExportOptions): string {
  const arabic = lang === "ar";
  const now = new Intl.DateTimeFormat(arabic ? "ar" : "en", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());
  const lines: string[] = [
    arabic ? "# محادثة مورفي" : "# Morphe Conversation",
    "",
    arabic ? "*تيرامورف · سجل استقبال*" : "*TERRAMORPH · INTAKE RECORD*",
    "",
    arabic
      ? `أُعدّ في ${now} بواسطة مورفي، رفيق الاستقبال في تيرامورف.`
      : `Prepared ${now} by Morphe, your TerraMorph intake companion.`,
    "",
    "---",
    "",
  ];

  messages.forEach((message) => {
    const isMorphe = message.role === "morphe";
    const who = isMorphe ? "Morphe" : arabic ? "الزائر" : "Prospect";
    const when = message.timestamp ? ` · ${formatTime(message.timestamp)}` : "";
    const badge = isMorphe && message.searchUsed ? (arabic ? " · معرفة موثّقة" : " · Knowledge") : "";
    // Keep the TerraMorph marks legible in standard Markdown viewers.
    const body = (message.content || "")
      .replace(/==([^=\n]+)==/g, "<mark>$1</mark>")
      .replace(/__([^_\n]+)__/g, "<u>$1</u>");
    lines.push(`## ${who}${when}${badge}`, "", body, "");
    const sources = message.citations?.length
      ? message.citations.map((c) => ({ label: c.title, url: c.url }))
      : (message.links ?? []).map((l) => ({ label: l.label, url: l.url }));
    if (isMorphe && sources.length) {
      lines.push(arabic ? "**المصادر**" : "**Sources**");
      sources.forEach((source) => {
        lines.push(source.url ? `- [${source.label}](${source.url})` : `- ${source.label}`);
      });
      lines.push("");
    }
    if (isMorphe) lines.push("---", "");
  });

  lines.push(signatureLine(lang), "");
  return lines.join("\n");
}
