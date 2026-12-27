import { describe, expect, it } from "vitest";
import initSqlJs from "sql.js";
import { interviewSprints } from "../content/interview/sprints";
import { ALL_DATASETS } from "../content/datasets";
import { gradeExercise } from "../lib/sql/grade-core";
import { scoreInterviewSprint } from "../lib/interview/sprint-score";

describe("Interview Sprints", () => {
  it("scores Strong Hire, Hire, and Keep Practicing rubrics accurately", () => {
    expect(
      scoreInterviewSprint({
        clarifyCorrect: true,
        sqlPassed: true,
        usedHint: false,
        takeawayCorrect: true,
      }),
    ).toMatchObject({ totalScore: 100, grade: "Strong Hire" });

    expect(
      scoreInterviewSprint({
        clarifyCorrect: false,
        sqlPassed: true,
        usedHint: true,
        takeawayCorrect: true,
      }).grade,
    ).toBe("Hire");

    expect(
      scoreInterviewSprint({
        clarifyCorrect: false,
        sqlPassed: false,
        usedHint: true,
        takeawayCorrect: false,
      }).grade,
    ).toBe("Keep Practicing");
  });

  it("ensures every sprint starter fails and reference solution passes in SQLite", async () => {
    const SQL = await initSqlJs();
    for (const sprint of interviewSprints) {
      const setupSql = ALL_DATASETS[sprint.datasetId].sql;
      const starter = gradeExercise(SQL, {
        setupSql,
        learnerSql: sprint.starterSql,
        solutionSql: sprint.solutionSql,
        orderMatters: sprint.orderMatters,
        compareColumns: sprint.compareColumns,
        numericTolerance: sprint.numericTolerance,
      });
      const sol = gradeExercise(SQL, {
        setupSql,
        learnerSql: sprint.solutionSql,
        solutionSql: sprint.solutionSql,
        orderMatters: sprint.orderMatters,
        compareColumns: sprint.compareColumns,
        numericTolerance: sprint.numericTolerance,
      });
      expect(starter.passed, `${sprint.id} starter`).toBe(false);
      expect(sol.passed, `${sprint.id} solution`).toBe(true);
      expect(sprint.clarifyOptions.some((o) => o.correct), `${sprint.id} clarify`).toBe(true);
      expect(sprint.takeawayOptions.some((o) => o.correct), `${sprint.id} takeaway`).toBe(true);
    }
  });
});
