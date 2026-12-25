export type CalloutTone = "tip" | "note" | "warning";

export type Callout = {
  tone: CalloutTone;
  title: string;
  body: string;
};

export type ReadStep = {
  kind: "read";
  id: string;
  title: string;
  body: string;
  callout?: Callout;
  example?: {
    title?: string;
    sql: string;
    caption?: string;
    /**
     * Set to false for illustrative snippets (prompts, shell sessions, other
     * schemas) that cannot run on the lesson's practice dataset. Runnable
     * examples seed the practice playground automatically.
     */
    practice?: boolean;
  };
};

export type SqlStep = {
  kind: "sql";
  id: string;
  title: string;
  instructions: string;
  setupSql: string;
  starterSql: string;
  solutionSql: string;
  checkSql?: string;
  orderMatters?: boolean;
  compareColumns?: boolean;
  numericTolerance?: number;
  hints: string[];
  explanation: string;
};

export type ChoiceStep = {
  kind: "choice";
  id: string;
  title: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint?: string;
};

export type Step = ReadStep | SqlStep | ChoiceStep;

export type Lesson = {
  id: string;
  unitId: string;
  slug: string;
  number: string;
  title: string;
  summary: string;
  minutes: number;
  objectives: string[];
  steps: Step[];
};

export type Project = {
  id: string;
  unitId: string;
  slug: string;
  title: string;
  summary: string;
  overview: string;
  minutes: number;
  difficulty: "Guided" | "Challenge";
  skills: string[];
  tasks: SqlStep[];
  isCapstone?: boolean;
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type Quiz = {
  id: string;
  unitId?: string;
  slug: string;
  title: string;
  description: string;
  minutes: number;
  passPercent: number;
  questions: QuizQuestion[];
};

export type PublicQuizQuestion = Omit<QuizQuestion, "correctIndex" | "explanation">;

export type PublicQuiz = Omit<Quiz, "questions"> & {
  questions: PublicQuizQuestion[];
};

export type UnitIcon =
  | "database"
  | "search"
  | "sigma"
  | "merge"
  | "sparkles"
  | "terminal"
  | "chart"
  | "trophy"
  | "flag";

export type UnitAccent = "lime" | "coral" | "sky" | "gold" | "violet" | "mint";

export type Unit = {
  id: string;
  number: number;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  icon: UnitIcon;
  accent: UnitAccent;
  lessonIds: string[];
  projectId: string;
  quizId?: string;
};

export type OutlineLesson = {
  id: string;
  slug: string;
  number: string;
  title: string;
  summary: string;
  minutes: number;
  stepCount: number;
};

export type OutlineProject = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  taskCount: number;
  isCapstone: boolean;
  unitId: string;
};

export type OutlineQuiz = {
  id: string;
  slug: string;
  title: string;
  questionCount: number;
  minutes: number;
  passPercent: number;
  unitId?: string;
};

export type OutlineUnit = {
  id: string;
  number: number;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  icon: UnitIcon;
  accent: UnitAccent;
  lessons: OutlineLesson[];
  project: OutlineProject;
  quiz?: OutlineQuiz;
};

export type CourseOutline = {
  units: OutlineUnit[];
  totals: {
    units: number;
    lessons: number;
    projects: number;
    guidedProjects: number;
    quizzes: number;
    capstone: number;
  };
};
