import * as vscode from "vscode";
import { z } from "zod";
import { QuizQuestionSchema, TutorResponseSchema } from "../shared/contracts";
import { parseAiJson, toQuizView } from "./parse";
import { buildNextQuestionPrompt, buildTutorPrompt } from "./prompts";
import { withRetry } from "./retry";
import type { Tutor } from "./tutor";

const GEMINI_API_KEY_SECRET = "vybeTutor.apiKey";
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 45_000;

export async function storeGeminiApiKey(
  context: vscode.ExtensionContext,
  apiKey: string
): Promise<void> {
  await context.secrets.store(GEMINI_API_KEY_SECRET, apiKey);
}

export async function getGeminiApiKey(
  context: vscode.ExtensionContext
): Promise<string | undefined> {
  return context.secrets.get(GEMINI_API_KEY_SECRET);
}

export function createGeminiTutor(apiKey: string): Tutor {
  return {
    async explain(request) {
      const lesson = await generate(apiKey, buildTutorPrompt(request), TutorResponseSchema);
      return { ...lesson, quiz: toQuizView(lesson.quiz) };
    },
    async nextQuestion(request) {
      return toQuizView(
        await generate(apiKey, buildNextQuestionPrompt(request), QuizQuestionSchema)
      );
    },
  };
}

async function generate<T>(
  apiKey: string,
  prompt: string,
  schema: z.ZodType<T>
): Promise<T> {
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey });
  const model =
    vscode.workspace.getConfiguration("vybeTutor").get<string>("model")?.trim() ||
    DEFAULT_MODEL;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        httpOptions: { timeout: REQUEST_TIMEOUT_MS },
      },
    })
  );

  return parseAiJson(response.text, schema);
}
