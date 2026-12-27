import type { Metadata } from "next";
import { ALL_DATASETS } from "@/content/datasets";
import { interviewSprints } from "@/content/interview/sprints";
import { SprintSimulator, type RunnableSprint } from "@/components/interview/sprint-simulator";

export const metadata: Metadata = {
  title: "Stakeholder Interview Sprints",
  description:
    "Timed stakeholder SQL interview simulations: hear the brief, ask clarifying questions, query live SQLite, give an executive takeaway, and get a hiring rubric scorecard.",
};

function buildRunnableSprints(): RunnableSprint[] {
  return interviewSprints.map((sprint) => ({
    ...sprint,
    setupSql: ALL_DATASETS[sprint.datasetId].sql,
  }));
}

export default function InterviewSprintsPage() {
  return <SprintSimulator sprints={buildRunnableSprints()} />;
}
