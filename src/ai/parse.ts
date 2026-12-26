import { z } from "zod";
import type { QuizQuestion, QuizView } from "../shared/contracts";

export class TutorError extends Error {}

const BAD_REPLY =
  "The AI reply was not usable. Try again, or select a smaller block of code.";

/** Parses and validates a model reply. Throws TutorError with a readable message. */
export function parseAiJson<T>(raw: string | undefined, schema: z.ZodType<T>): T {
  if (!raw) {
    throw new TutorError(BAD_REPLY);
  }

  const body = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    throw new TutorError(BAD_REPLY);
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    throw new TutorError(BAD_REPLY);
  }
  return result.data;
}

/**
 * Shuffles the options before display. Models tend to put the right answer in
 * the same slot, which would let a learner score without reading.
 */
export function toQuizView(
  quiz: QuizQuestion,
  random: () => number = Math.random
): QuizView {
  const options = [...quiz.options];
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  return {
    question: quiz.question,
    choices: options.map((o) => o.text),
    correctAnswerIndex: options.findIndex((o) => o.id === quiz.correctOptionId),
    hint: quiz.hint,
    explanation: quiz.explanation,
    verified: false,
  };
}

/** Turns an API failure into something the learner can act on. */
export function describeAiError(error: unknown): string {
  if (error instanceof TutorError) {
    return error.message;
  }

  const status = (error as { status?: unknown } | null)?.status;
  const text = error instanceof Error ? error.message : "";

  if (status === 401 || status === 403 || /api key/i.test(text)) {
    return 'Gemini rejected the API key. Run "Vybe Tutor: Set Gemini API Key" and try again.';
  }
  if (status === 404) {
    return 'This Gemini model is not available to your key. Change "vybeTutor.model" in Settings.';
  }
  if (status === 429) {
    return "Gemini usage limit reached. Wait a little, then try again.";
  }
  if (typeof status === "number" && status >= 500) {
    return "Gemini is having trouble right now. Try again in a moment.";
  }
  return "Could not reach Gemini. Check your connection and try again.";
}
