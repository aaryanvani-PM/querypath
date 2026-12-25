const rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Public base path (for example `/querypath` on GitHub Pages); empty when hosted at root. */
export const BASE_PATH = rawBasePath.replace(/\/+$/, "");

/** True for the static GitHub Pages export, which stores data in the browser. */
export const IS_STATIC_MODE = process.env.NEXT_PUBLIC_STATIC === "1";

/** Prefixes an absolute app path with the configured base path. */
export function withBasePath(path: string): string {
  if (!BASE_PATH) return path;
  if (!path.startsWith("/")) return `${BASE_PATH}/${path}`;
  return `${BASE_PATH}${path}`;
}

/** Removes the base path from a pathname (used by client navigation helpers). */
export function stripBasePath(pathname: string): string {
  const path = pathname || "/";
  if (!BASE_PATH) return path;
  if (path === BASE_PATH) return "/";
  if (path.startsWith(`${BASE_PATH}/`)) return path.slice(BASE_PATH.length) || "/";
  return path;
}
