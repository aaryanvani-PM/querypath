import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-forest-900/10 bg-cream-50/60 print:hidden">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-forest-800/80 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-forest-900 font-mono text-sm font-bold text-lime-400">
            Q
          </span>
          <span>
            <strong className="font-bold text-forest-900">QueryPath</strong> · a personal SQL
            learning workspace.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-forest-800/70">
          <span>Progress is stored locally on this machine.</span>
          <Link href="/playground" className="inline-flex min-h-11 items-center underline decoration-forest-900/25 underline-offset-4 hover:text-forest-900 sm:min-h-0">
            Playground
          </Link>
          <Link href="/certificate" className="inline-flex min-h-11 items-center underline decoration-forest-900/25 underline-offset-4 hover:text-forest-900 sm:min-h-0">
            Certificate
          </Link>
          <Link href="/interview/check" className="inline-flex min-h-11 items-center underline decoration-forest-900/25 underline-offset-4 hover:text-forest-900 sm:min-h-0">
            Free SQL check
          </Link>
          <Link href="/start" className="inline-flex min-h-11 items-center underline decoration-forest-900/25 underline-offset-4 hover:text-forest-900 sm:min-h-0">
            Free vs Pro
          </Link>
        </div>
      </div>
    </footer>
  );
}
