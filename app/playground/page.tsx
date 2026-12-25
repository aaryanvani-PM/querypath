import type { Metadata } from "next";
import { ALL_DATASETS } from "@/content/datasets";
import { PlaygroundClient } from "@/components/playground-client";

export const metadata: Metadata = {
  title: "SQL Playground",
  description: "Run free-form SQL against any QueryPath dataset in your browser.",
};

export default function PlaygroundPage() {
  const datasets = Object.entries(ALL_DATASETS).map(([id, value]) => ({
    id,
    label: value.label,
    sql: value.sql,
  }));

  return <PlaygroundClient datasets={datasets} />;
}
