/** How a project's scores changed. Pure, so it can be tested. */
export type ScorePoint = { id: string; score: number; date: string };
export type ScoreHistory = { id: string; name: string; scores: ScorePoint[] };

/** How many of a project's scores are shown. */
export const MAX_SCORES = 8;

type Row = {
  id: string;
  score: number | null;
  date: string;
  project: { id: string; name: string };
};

/**
 * Groups critiques (newest first) by project, keeping the projects critiqued
 * most recently. Each project's scores run from oldest to newest.
 */
export function groupScores(
  rows: Row[],
  maxProjects = 4,
  maxScores = MAX_SCORES,
): ScoreHistory[] {
  const projects = new Map<string, ScoreHistory>();
  for (const { id, score, date, project } of rows) {
    if (score === null) continue;
    let history = projects.get(project.id);
    if (!history) {
      if (projects.size === maxProjects) continue;
      history = { ...project, scores: [] };
      projects.set(project.id, history);
    }
    if (history.scores.length < maxScores) {
      history.scores.unshift({ id, score, date });
    }
  }
  return [...projects.values()];
}

/** "Up 12", compared with the critique before. */
export function describeChange(scores: ScorePoint[]) {
  if (scores.length < 2) return "First score";
  const change =
    scores[scores.length - 1].score - scores[scores.length - 2].score;
  if (change === 0) return "No change";
  return change > 0 ? `Up ${change}` : `Down ${-change}`;
}
