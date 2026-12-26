import type { QuizView } from "../shared/contracts";

export interface CodeRequest {
  code: string;
  languageId: string;
  difficulty: number;
}

export interface Lesson {
  title: string;
  explanation: string;
  keyConcepts: string[];
  /** Missing when the tutor writes the first question in a separate step. */
  quiz?: QuizView;
}

/** Writes explanations and questions. Gemini and local models both fit this. */
export interface Tutor {
  explain(request: CodeRequest): Promise<Lesson>;
  nextQuestion(request: CodeRequest & { previousQuestions: string[] }): Promise<QuizView>;
}
