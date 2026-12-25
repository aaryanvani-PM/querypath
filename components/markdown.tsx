import type { ComponentPropsWithoutRef } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/cn";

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
        rehypePlugins={[rehypeRaw]}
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
            <div className="table-scroll scroll-slim">
              <table {...props}>{tableChildren}</table>
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
