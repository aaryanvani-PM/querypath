import type { ComponentPropsWithoutRef } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/cn";
import { rehypeSafeHtml } from "@/lib/markdown-sanitize";
import { ScrollableTable } from "./scrollable-table";

type MarkdownProps = {
  children: string;
  className?: string;
  compact?: boolean;
};

/** Renders lesson markdown (GFM tables, inline HTML such as <code> and <b>, and links). */
export function Markdown({ children, className, compact = false }: MarkdownProps) {
  return (
    <div className={cn("prose-querypath", compact && "prose-compact", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSafeHtml]}
        components={{
          a: ({ href, children: linkChildren, ...props }: ComponentPropsWithoutRef<"a">) => {
            const external = Boolean(href && /^https?:\/\//.test(href));
            return (
              <a
                href={href}
                {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                {...props}
              >
                {linkChildren}
              </a>
            );
          },
          table: ({ children: tableChildren, ...props }: ComponentPropsWithoutRef<"table">) => (
            <ScrollableTable {...props}>{tableChildren}</ScrollableTable>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

type InlineMarkdownProps = {
  children: string;
  className?: string;
};

/**
 * Renders a short inline string (a choice option, a hint) that may contain
 * inline HTML such as `<code>` or entities such as `&lt;&gt;`. Unlike
 * `Markdown`, paragraphs are unwrapped so the output can live inside buttons
 * and spans.
 */
export function InlineMarkdown({ children, className }: InlineMarkdownProps) {
  return (
    <span className={cn("qp-inline", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSafeHtml]}
        components={{
          p: ({ children: inlineChildren }) => <>{inlineChildren}</>,
        }}
      >
        {children}
      </ReactMarkdown>
    </span>
  );
}
