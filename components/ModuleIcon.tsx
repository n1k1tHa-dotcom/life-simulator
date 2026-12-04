import {
  Clock3,
  GitBranch,
  Layers3,
  Route,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ModuleKey } from "@/lib/types";

const ICONS: Record<ModuleKey, LucideIcon> = {
  alternate: Layers3,
  financial: Wallet,
  career: Route,
  timeMachine: Clock3,
  goals: Target,
  butterfly: GitBranch,
};

export function moduleIcon(key: ModuleKey): LucideIcon {
  return ICONS[key];
}
