import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";

interface MarkdownMessageProps {
  content: string;
}

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<Fragment key={key++}>{text.slice(lastIndex, match.index)}</Fragment>);
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code key={key++} className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-[0.88em]">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const isInternal = href.startsWith("/");
        parts.push(
          isInternal ? (
            <Link key={key++} to={href} className="font-medium text-primary underline underline-offset-2 hover:text-accent">
              {label}
            </Link>
          ) : (
            <a
              key={key++}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-2 hover:text-accent"
            >
              {label}
            </a>
          )
        );
      } else {
        parts.push(<Fragment key={key++}>{token}</Fragment>);
      }
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }

  return parts;
}

/**
 * Lightweight Markdown renderer for NACOS AI chat bubbles (headings, lists, bold, code, links).
 */
export const MarkdownMessage = ({ content }: MarkdownMessageProps) => {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={key++} className="list-disc pl-4 space-y-1 my-1.5">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(line) || /^\d+\.\s+(.+)$/.exec(line);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      continue;
    }

    flushList();

    const headingMatch = /^#{1,4}\s+(.+)$/.exec(line);
    if (headingMatch) {
      blocks.push(
        <p key={key++} className="font-display font-semibold text-foreground mt-2 first:mt-0">
          {renderInline(headingMatch[1])}
        </p>
      );
      continue;
    }

    const quoteMatch = /^>\s+(.+)$/.exec(line);
    if (quoteMatch) {
      blocks.push(
        <blockquote
          key={key++}
          className="border-l-2 border-accent pl-3 py-0.5 text-muted-foreground italic my-1.5"
        >
          {renderInline(quoteMatch[1])}
        </blockquote>
      );
      continue;
    }

    blocks.push(
      <p key={key++} className="my-1 first:mt-0 last:mb-0">
        {renderInline(line)}
      </p>
    );
  }

  flushList();

  return <div className="space-y-1 leading-relaxed">{blocks}</div>;
};
