import { BarChart3, Database, Flag, GitMerge, Search, Sigma, Sparkles, Terminal, Trophy, type LucideIcon } from "lucide-react";
import type { UnitIcon } from "@/lib/content/types";

const ICONS: Record<UnitIcon, LucideIcon> = {
  database: Database,
  search: Search,
  sigma: Sigma,
  merge: GitMerge,
  sparkles: Sparkles,
  terminal: Terminal,
  chart: BarChart3,
  trophy: Trophy,
  flag: Flag,
};

export function UnitIconView({ icon, className }: { icon: UnitIcon; className?: string }) {
  const Icon = ICONS[icon] ?? Database;
  return <Icon className={className} aria-hidden="true" />;
}
