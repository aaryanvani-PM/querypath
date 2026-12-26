import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Compass } from "lucide-react";
import { BTN_PRIMARY, EYEBROW } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-900 text-lime-400 shadow-card">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className={`${EYEBROW} mt-6`}>404 · Off the path</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-forest-950">
        This page isn&apos;t in the database.
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-forest-800/80">
        The link may be outdated or mistyped. Head back to the course path and pick up where you
        left off.
      </p>
      <Link href="/" className={`${BTN_PRIMARY} mt-7`}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to your path
      </Link>
    </div>
  );
}
