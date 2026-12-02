import { cn } from "@/storefront/lib/utils";

const BULLET = /^\s*[-*•]\s+/;

type Block = { kind: "p"; text: string } | { kind: "ul"; items: string[] };

/** Plain text -> blocks: blank line = new paragraph, "- " / "* " / "• " lines = bullet list. */
function parse(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    let para: string[] = [];
    const flush = () => {
      if (para.length) blocks.push({ kind: "p", text: para.join("\n") });
      para = [];
    };
    for (const line of chunk.split("\n")) {
      if (BULLET.test(line)) {
        flush();
        const last = blocks[blocks.length - 1];
        const item = line.replace(BULLET, "").trim();
        if (last?.kind === "ul") last.items.push(item);
        else blocks.push({ kind: "ul", items: [item] });
      } else if (line.trim()) {
        para.push(line.trim());
      }
    }
    flush();
  }
  return blocks;
}

/** Renders admin-written product text safely (no HTML), Amazon-style bullets included. */
export default function ProductDescription({
  text,
  className,
}: Readonly<{ text: string; className?: string }>) {
  return (
    <div className={cn("space-y-4 leading-relaxed", className)}>
      {parse(text).map((b, i) =>
        b.kind === "p" ? (
          <p key={i} className="whitespace-pre-line">
            {b.text}
          </p>
        ) : (
          <ul key={i} className="marker:text-gold list-disc space-y-2 ps-5">
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
