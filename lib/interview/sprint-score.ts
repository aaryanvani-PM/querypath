export type SprintRubric = {
  clarifyScore: number;
  sqlScore: number;
  edgeCaseScore: number;
  communicationScore: number;
  totalScore: number;
  grade: "Strong Hire" | "Hire" | "Keep Practicing";
};

export function scoreInterviewSprint(input: {
  clarifyCorrect: boolean;
  sqlPassed: boolean;
  usedHint: boolean;
  takeawayCorrect: boolean;
}): SprintRubric {
  const clarifyScore = input.clarifyCorrect ? 25 : 8;
  const sqlScore = input.sqlPassed ? (input.usedHint ? 32 : 40) : 10;
  const edgeCaseScore = input.sqlPassed && input.clarifyCorrect ? 15 : input.sqlPassed ? 10 : 5;
  const communicationScore = input.takeawayCorrect ? 20 : 6;
  const totalScore = clarifyScore + sqlScore + edgeCaseScore + communicationScore;
  const grade: SprintRubric["grade"] =
    totalScore >= 85 ? "Strong Hire" : totalScore >= 65 ? "Hire" : "Keep Practicing";
  return {
    clarifyScore,
    sqlScore,
    edgeCaseScore,
    communicationScore,
    totalScore,
    grade,
  };
}
