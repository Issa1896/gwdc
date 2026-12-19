import React from "react";

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renderizador seguro de conteúdo editorial (Markdown simples: ##, ###, -, > e **negrito**).
 */
export function ArticleBody({ content }: { content: string }) {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      {blocks.map((block, index) => {
        if (block.startsWith("## ")) {
          return (
            <h2 key={index} className="pt-2 font-display text-xl font-bold text-ink sm:text-2xl">
              {block.slice(3).trim()}
            </h2>
          );
        }
        if (block.startsWith("### ")) {
          return (
            <h3 key={index} className="pt-1 font-display text-lg font-bold text-ink">
              {block.slice(4).trim()}
            </h3>
          );
        }
        if (block.startsWith("> ")) {
          return (
            <blockquote
              key={index}
              className="rounded-r-xl border-l-4 border-brand-500 bg-surface-alt px-5 py-3.5 text-sm italic text-ink sm:text-base"
            >
              {renderInline(block.replace(/^>\s?/gm, ""))}
            </blockquote>
          );
        }

        const lines = block.split("\n").map((l) => l.trim());
        if (lines.every((l) => l.startsWith("- ") || l.startsWith("• "))) {
          return (
            <ul key={index} className="list-disc space-y-2 pl-6 text-base leading-relaxed text-ink-muted">
              {lines.map((item, i) => (
                <li key={i}>{renderInline(item.replace(/^[-•]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="text-base leading-relaxed text-ink-muted whitespace-pre-line">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}
