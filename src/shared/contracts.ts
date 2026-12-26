import { z } from "zod";

// ---------------------------------------------------------------------------
// AI output. Unknown extra keys are dropped rather than rejected, so a chatty
// model reply does not fail the whole explanation.
// ---------------------------------------------------------------------------

export const QuizOptionSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
});

export const QuizQuestionSchema = z
  .object({
    question: z.string().min(1),
    options: z.array(QuizOptionSchema).min(2).max(4),
    correctOptionId: z.string(),
    hint: z.string().min(1),
    explanation: z.string(),
  })
  .refine(
    (quiz) =>
      quiz.options.filter((o) => o.id === quiz.correctOptionId).length === 1,
    { message: "correctOptionId must match exactly one option" }
  );

export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const TutorResponseSchema = z.object({
  title: z.string().min(1),
  explanation: z.string().min(1),
  keyConcepts: z.array(z.string()),
  quiz: QuizQuestionSchema,
});

export type TutorResponse = z.infer<typeof TutorResponseSchema>;

// ---------------------------------------------------------------------------
// Data shown in the webview
// ---------------------------------------------------------------------------

/** A quiz ready to render: options are shuffled and the answer is an index. */
export const QuizViewSchema = z.object({
  question: z.string(),
  choices: z.array(z.string()).min(2),
  correctAnswerIndex: z.number().int().min(0),
  hint: z.string(),
  explanation: z.string(),
  /** True when the answer is what Python really printed. */
  verified: z.boolean(),
});

export type QuizView = z.infer<typeof QuizViewSchema>;

export const DocLinkSchema = z.object({
  label: z.string(),
  url: z.url(),
});

export type DocLink = z.infer<typeof DocLinkSchema>;

export const ExplanationSchema = z.object({
  /** Changes per explanation, so late replies for older code are ignored. */
  id: z.string(),
  concept: z.string(),
  lineReference: z.string(),
  explanation: z.string(),
  keyConcepts: z.array(z.string()),
  docLinks: z.array(DocLinkSchema),
  /** Null while the first question is still being written. */
  quiz: QuizViewSchema.nullable(),
});

export type Explanation = z.infer<typeof ExplanationSchema>;

export const GameStateSchema = z.object({
  totalXp: z.number(),
  level: z.number(),
  xpInLevel: z.number(),
  streak: z.number(),
  combo: z.number(),
  difficulty: z.number().int().min(1).max(5),
  isRecovering: z.boolean(),
  lastMissedDifficulty: z.number().nullable(),
  concept: z.string(),
  // Added in 0.3.0. Defaults keep progress saved by 0.2.0 readable.
  recentCorrect: z.array(z.boolean()).default([]),
  lastQuizDate: z.string().nullable().default(null),
});

export type GameState = z.infer<typeof GameStateSchema>;

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export const HostToWebviewMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("loading") }),
  z.object({ type: z.literal("explanation"), payload: ExplanationSchema }),
  z.object({
    type: z.literal("nextQuestion"),
    payload: z.object({ explanationId: z.string(), quiz: QuizViewSchema }),
  }),
  z.object({
    type: z.literal("nextQuestionError"),
    payload: z.object({ explanationId: z.string(), message: z.string() }),
  }),
  z.object({
    type: z.literal("error"),
    payload: z.object({ message: z.string() }),
  }),
  z.object({ type: z.literal("gameState"), payload: GameStateSchema }),
]);

export type HostToWebviewMessage = z.infer<typeof HostToWebviewMessageSchema>;

export const WebviewToHostMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  z.object({
    type: z.literal("requestNextQuestion"),
    payload: z.object({
      explanationId: z.string(),
      difficulty: z.number().int().min(1).max(5),
    }),
  }),
  z.object({ type: z.literal("gameStateUpdate"), payload: GameStateSchema }),
]);

export type WebviewToHostMessage = z.infer<typeof WebviewToHostMessageSchema>;
