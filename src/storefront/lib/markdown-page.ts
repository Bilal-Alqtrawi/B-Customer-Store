/**
 * Footer pages (Store → Pages) are stored as a small markdown subset:
 *
 *   Intro paragraph(s)
 *
 *   ## Section title
 *   Paragraph text.
 *   - bullet
 *
 * Text before the first "## " is the intro, each "## " starts a section. No HTML is ever
 * rendered from it (React escapes everything), so it is safe to show admin-written text.
 */

export interface PageSection {
  title: string;
  body: string;
}

export interface ParsedPage {
  intro: string;
  sections: PageSection[];
}

export function parsePageMarkdown(md: string): ParsedPage {
  const lines = (md ?? "").replace(/\r\n?/g, "\n").split("\n");
  const intro: string[] = [];
  const sections: { title: string; body: string[] }[] = [];

  for (const line of lines) {
    const heading = /^#{1,3}\s+(.+)$/.exec(line.trim());
    if (heading) {
      sections.push({ title: heading[1].trim(), body: [] });
    } else if (sections.length) {
      sections[sections.length - 1].body.push(line);
    } else {
      intro.push(line);
    }
  }

  return {
    intro: intro.join("\n").trim(),
    sections: sections.map((s) => ({ title: s.title, body: s.body.join("\n").trim() })),
  };
}

/** Built-in page text (store locale JSON) → markdown, to prefill the admin editor. */
export function pageToMarkdown(page: { intro?: string; sections?: PageSection[] }): string {
  const parts = [page.intro ?? ""];
  for (const s of page.sections ?? []) parts.push(`## ${s.title}\n${s.body}`);
  return parts.filter(Boolean).join("\n\n");
}

export type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };

/** Splits a body into paragraphs and "- " bullet lists. */
export function toBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of body.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      blocks.push({ type: "ul", items: lines.map((l) => l.replace(/^[-*•]\s+/, "")) });
    } else {
      blocks.push({ type: "p", text: lines.join(" ") });
    }
  }
  return blocks;
}
