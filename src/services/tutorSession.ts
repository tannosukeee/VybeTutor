import * as vscode from "vscode";
import {
  explainCode,
  generateNextQuestion,
  getGeminiApiKey,
} from "../ai/geminiService";
import { describeAiError, toQuizView } from "../ai/parse";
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
    apiKey: string;
    code: string;
    languageId: string;
    lineReference: string;
  }): Promise<void> {
    const { apiKey, code, languageId, lineReference } = params;
    this.latestId += 1;
    const id = String(this.latestId);
    this.view.postMessage({ type: "loading" });

    try {
      const response = await explainCode(apiKey, {
        code,
        languageId,
        difficulty:
          getStoredGameState(this.context)?.difficulty ?? DEFAULT_DIFFICULTY,
      });

      if (id !== String(this.latestId)) {
        return; // The learner already asked about something else.
      }

      this.active = {
        id,
        code,
        languageId,
        askedQuestions: [response.quiz.question],
      };
      this.view.postMessage({
        type: "explanation",
        payload: {
          id,
          concept: response.title,
          lineReference,
          explanation: response.explanation,
          keyConcepts: response.keyConcepts,
          docLinks: getDocLinks(
            [response.title, ...response.keyConcepts],
            languageId
          ),
          quiz: toQuizView(response.quiz),
        },
      });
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

    const apiKey = await getGeminiApiKey(this.context);
    if (!apiKey) {
      fail('Run "Vybe Tutor: Set Gemini API Key" first.');
      return;
    }

    try {
      const quiz = await generateNextQuestion(apiKey, {
        code: active.code,
        languageId: active.languageId,
        difficulty,
        previousQuestions: active.askedQuestions,
      });
      active.askedQuestions.push(quiz.question);
      this.view.postMessage({
        type: "nextQuestion",
        payload: { explanationId, quiz: toQuizView(quiz) },
      });
    } catch (error) {
      fail(describeAiError(error));
    }
  }
}
