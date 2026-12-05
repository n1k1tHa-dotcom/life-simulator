import type { Decision, Path, Profile, SavedFuture } from "./types";
import { metricsOf, projectPath } from "./engine";
import { newId } from "./store";
import { findTemplate } from "./templates";

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

interface SeedContent {
  decisions: Decision[];
  paths: Path[];
  savedFutures: SavedFuture[];
}

/**
 * Demo data shown on Home and Futures until the person builds their own:
 * the two example simulations from the brief, with real paths so they open.
 */
export function seedStoreContent(profile: Profile): SeedContent {
  const decision = (
    module: Decision["module"],
    title: string,
    question: string,
    horizonMonths: number,
    pathCount: number,
    ageDays: number
  ): Decision => ({
    id: newId("dec_"),
    profileId: profile.id,
    module,
    title,
    question,
    horizonMonths,
    pathCount,
    status: "complete",
    isDemo: true,
    createdAt: daysAgo(ageDays),
  });

  const business = decision(
    "alternate",
    "Starting a business",
    "What if I quit my internship and focus on my startup?",
    12,
    2,
    4
  );
  const investing = decision(
    "financial",
    "Saving vs investing",
    "What happens if I save ₹8,000 a month instead of investing it?",
    60,
    3,
    11
  );

  const baseline = profile.freeHoursPerDay * 7;
  const colors = ["#6b7a2e", "#b5532b", "#c9962b"];

  function seededPath(
    decisionId: string,
    templateKey: "startup" | "invest",
    index: number,
    ageDays: number
  ): Path {
    const seed = findTemplate(templateKey).paths(profile)[index];
    return {
      id: newId("pth_"),
      decisionId,
      name: seed.name,
      description: seed.description,
      color: colors[index] ?? colors[0],
      assumptions: seed.assumptions,
      isDemo: true,
      createdAt: daysAgo(ageDays),
    };
  }

  const businessPaths = [
    seededPath(business.id, "startup", 0, 4),
    seededPath(business.id, "startup", 1, 4),
  ];
  const investingPaths = [
    seededPath(investing.id, "invest", 0, 11),
    seededPath(investing.id, "invest", 1, 11),
    seededPath(investing.id, "invest", 2, 11),
  ];

  const pinned = (
    parent: Decision,
    path: Path,
    horizonMonths: number,
    ageDays: number
  ): SavedFuture => ({
    id: newId("fut_"),
    profileId: profile.id,
    decisionId: parent.id,
    pathId: path.id,
    name: path.name,
    metrics: metricsOf(projectPath(path.assumptions, horizonMonths, baseline)),
    horizonMonths,
    createdAt: daysAgo(ageDays),
  });

  return {
    decisions: [business, investing],
    paths: [...businessPaths, ...investingPaths],
    savedFutures: [pinned(business, businessPaths[0], 12, 3), pinned(investing, investingPaths[1], 60, 10)],
  };
}
