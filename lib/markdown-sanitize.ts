type HastNode = {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const ALLOWED_TAGS = new Set([
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "del",
  "div",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "i",
  "li",
  "ol",
  "p",
  "pre",
  "span",
  "strong",
  "sub",
  "sup",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "u",
  "ul",
]);

const ALLOWED_ATTRS = new Set([
  "align",
  "className",
  "colSpan",
  "href",
  "rel",
  "rowSpan",
  "scope",
  "start",
  "target",
  "title",
]);

function isSafeHref(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim().toLowerCase();
  if (trimmed.startsWith("/") || trimmed.startsWith("#") || trimmed.startsWith("./") || trimmed.startsWith("../")) {
    return true;
  }
  return trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("mailto:");
}

function sanitizeNode(node: HastNode): void {
  if (!Array.isArray(node.children)) return;
  const kept: HastNode[] = [];
  for (const child of node.children) {
    if (child.type === "element") {
      const tag = (child.tagName ?? "").toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        // Drop dangerous or unknown raw HTML elements (script, iframe, style, object, etc.).
        continue;
      }
      if (child.properties) {
        for (const key of Object.keys(child.properties)) {
          if (key.toLowerCase().startsWith("on") || !ALLOWED_ATTRS.has(key)) {
            delete child.properties[key];
            continue;
          }
          if (key === "href" && !isSafeHref(child.properties[key])) {
            delete child.properties[key];
          }
        }
      }
      sanitizeNode(child);
    }
    kept.push(child);
  }
  node.children = kept;
}

/**
 * Lightweight zero-dependency rehype allowlist sanitizer run after rehypeRaw
 * so inline lesson HTML (`<code>`, `<b>`, tables) renders safely while stripping
 * scripts, event handlers, and unsafe URLs.
 */
export function rehypeSafeHtml() {
  return (tree: HastNode) => {
    sanitizeNode(tree);
  };
}
