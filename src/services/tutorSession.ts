import * as vscode from "vscode";
import { describeAiError } from "../ai/parse";
import type { Tutor } from "../ai/tutor";
import { chooseTutor } from "../commands/chooseTutor";
import { getStoredGameState } from "./gameStateStore";
import { getDocLinks } from "./docEnricher";
import type { TutorViewProvider } from "../views/TutorViewProvider";

interface ActiveExplanation {
  id: string;
  code: string;
  languageId: string;
  askedQuestions: string[];
}

const DEFAULT_DIFFICULTY = 3;

/** Remembers the code being studied, so follow-up questions are about it. */
export class TutorSession {
  private active?: ActiveExplanation;
  private latestId = 0;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly view: TutorViewProvider
  ) {}

  async explain(params: {
    tutor: Tutor;
    code: string;
    languageId: string;
    lineReference: string;
  }): Promise<void> {
    const { tutor, code, languageId, lineReference } = params;
    this.latestId += 1;
    const id = String(this.latestId);
    this.view.postMessage({ type: "loading" });

    try {
      const difficulty =
        getStoredGameState(this.context)?.difficulty ?? DEFAULT_DIFFICULTY;
      const lesson = await tutor.explain({ code, languageId, difficulty });

      if (id !== String(this.latestId)) {
        return; // The learner already asked about something else.
      }

      this.active = {
        id,
        code,
        languageId,
        askedQuestions: lesson.quiz ? [lesson.quiz.question] : [],
      };
      this.view.postMessage({
        type: "explanation",
        payload: {
          id,
          concept: lesson.title,
          lineReference,
          explanation: lesson.explanation,
          keyConcepts: lesson.keyConcepts,
          docLinks: getDocLinks(
            [lesson.title, ...lesson.keyConcepts],
            languageId
          ),
          quiz: lesson.quiz ?? null,
        },
      });
      if (!lesson.quiz) {
        await this.nextQuestion(id, difficulty);
      }
    } catch (error) {
      if (id === String(this.latestId)) {
        this.view.postMessage({
          type: "error",
          payload: { message: describeAiError(error) },
        });
      }
    }
  }

  async nextQuestion(explanationId: string, difficulty: number): Promise<void> {
    const active = this.active;
    const fail = (message: string) =>
      this.view.postMessage({
        type: "nextQuestionError",
        payload: { explanationId, message },
      });

    if (!active || active.id !== explanationId) {
      fail("Select the code again to keep practicing.");
      return;
    }

    const tutor = await chooseTutor(this.context, { canAsk: false });
    if (!tutor) {
      fail('Run "Vybe Tutor: Set Gemini API Key" first.');
      return;
    }

    try {
      const quiz = await tutor.nextQuestion({
        code: active.code,
        languageId: active.languageId,
        difficulty,
        previousQuestions: active.askedQuestions,
      });
      active.askedQuestions.push(quiz.question);
      this.view.postMessage({
        type: "nextQuestion",
        payload: { explanationId, quiz },
      });
    } catch (error) {
      fail(describeAiError(error));
    }
  }
}
