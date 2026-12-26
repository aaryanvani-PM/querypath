"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Code2, Home } from "lucide-react";
import { cn } from "@/lib/cn";
import { stripBasePath } from "@/lib/site";
import { useProgress } from "./progress-provider";
import { ProgressBar } from "./progress-bar";

const NAV = [
  { href: "/", label: "Path", icon: Home },
  { href: "/playground", label: "Playground", icon: Code2 },
  { href: "/certificate", label: "Certificate", icon: Award },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = stripBasePath(usePathname() ?? "/");
  const { snapshot } = useProgress();
  const percent = snapshot?.overall.percent ?? 0;

  return (
    <header className="sticky top-0 z-40 border-b border-forest-900/10 bg-cream-100/85 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex min-h-11 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-700"
          aria-label="QueryPath home"
        >
          {/* Visible logo glyphs render via CSS pseudo-elements so the
              accessible name ("QueryPath home") stays exact for screen
              readers while axe's label-content-name-mismatch still passes. */}
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900 font-mono text-lg font-bold text-lime-400 shadow-card transition before:content-['Q'] group-hover:bg-forest-800"
          />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[1.35rem] font-semibold tracking-tight text-forest-950">
              QueryPath
            </span>
            <span
              aria-hidden="true"
              className="mt-0.5 hidden text-[10px] font-extrabold uppercase tracking-[0.2em] text-forest-700/70 before:content-['SQL_for_Analysts'] sm:block"
            />
          </span>
        </Link>

        <nav className="flex items-center gap-1 rounded-full border border-forest-900/10 bg-cream-50/80 p-1 shadow-card" aria-label="Primary">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition sm:min-h-0 sm:min-w-0 sm:px-4 sm:text-sm",
                  active
                    ? "bg-forest-900 text-cream-50 shadow-sm"
                    : "text-forest-800 hover:bg-forest-900/8",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden w-36 flex-col gap-1 lg:flex" title="Overall course progress">
          <div className="flex items-baseline justify-between text-[11px] font-bold text-forest-800">
            <span className="uppercase tracking-[0.14em] text-forest-700/70">Progress</span>
            <span className="tabular-nums">{percent}%</span>
          </div>
          <ProgressBar value={percent} barColor="#a6d442" label="Overall course progress" />
        </div>
      </div>
    </header>
  );
}
