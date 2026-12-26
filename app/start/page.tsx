import type { Metadata } from "next";
import { outline } from "@/content";
import { ValidationLanding } from "@/components/validation/landing-page";

export const metadata: Metadata = {
  title: "Start free: SQL for analysts, in your browser",
  description:
    "Learn SQL for analysts entirely in your browser. All of Unit 1 (SQL Foundations) is free, plus a free three-question SQL interview readiness check. See the planned Interview Pro subscription and join the founding waitlist.",
};

export default function StartPage() {
  return <ValidationLanding outline={outline} />;
}
