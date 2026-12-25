import * as vscode from "vscode";
import { z } from "zod";
import {
  QuizQuestion,
  QuizQuestionSchema,
  TutorResponse,
  TutorResponseSchema,
} from "../shared/contracts";
import { parseAiJson } from "./parse";
import { buildNextQuestionPrompt, buildTutorPrompt } from "./prompts";
import { withRetry } from "./retry";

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

export function explainCode(
  apiKey: string,
  params: Parameters<typeof buildTutorPrompt>[0]
): Promise<TutorResponse> {
  return generate(apiKey, buildTutorPrompt(params), TutorResponseSchema);
}

export function generateNextQuestion(
  apiKey: string,
  params: Parameters<typeof buildNextQuestionPrompt>[0]
): Promise<QuizQuestion> {
  return generate(apiKey, buildNextQuestionPrompt(params), QuizQuestionSchema);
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
