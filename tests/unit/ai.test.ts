import { describe, expect, it } from "vitest";
import { describeAiError, parseAiJson, toQuizView } from "../../src/ai/parse";
import { buildNextQuestionPrompt, buildTutorPrompt } from "../../src/ai/prompts";
import { withRetry } from "../../src/ai/retry";
import { getDocLinks } from "../../src/services/docEnricher";
import { GameStateSchema, QuizQuestionSchema } from "../../src/shared/contracts";

const quiz = {
  question: "What does total hold after the loop?",
  options: ["sum", "last item", "count", "zero"].map((text, i) => ({ id: "abcd"[i], text })),
  correctOptionId: "a",
  hint: "Trace it.",
  explanation: "It accumulates.",
};

describe("parseAiJson", () => {
  it("accepts fenced JSON and drops extra keys", () => {
    const raw = "```json\n" + JSON.stringify({ ...quiz, extra: 1 }) + "\n```";
    expect(parseAiJson(raw, QuizQuestionSchema)).toEqual(quiz);
  });

  it("rejects an answer id that matches no option", () => {
    const raw = JSON.stringify({ ...quiz, correctOptionId: "z" });
    expect(() => parseAiJson(raw, QuizQuestionSchema)).toThrow(/not usable/);
  });

  it.each([undefined, "", "sorry, no"])("rejects %j", (raw) => {
    expect(() => parseAiJson(raw, QuizQuestionSchema)).toThrow(/not usable/);
  });
});

it("toQuizView keeps the correct answer correct for any shuffle", () => {
  const slots = new Set<number>();
  for (let i = 0; i < 200; i += 1) {
    const view = toQuizView(quiz);
    expect(view.choices[view.correctAnswerIndex]).toBe("sum");
    expect([...view.choices].sort()).toEqual(["count", "last item", "sum", "zero"]);
    slots.add(view.correctAnswerIndex);
  }
  expect(slots.size).toBe(4);
});

it("next-question prompt carries the code, difficulty and past questions", () => {
  const prompt = buildNextQuestionPrompt({
    code: "total += n", languageId: "python", difficulty: 2, previousQuestions: ["Old one?"],
  });
  expect(prompt).toContain("total += n");
  expect(prompt).toContain("2/5");
  expect(prompt).toContain("- Old one?");
});

it.each([
  [{ status: 429 }, /limit/],
  [{ status: 404 }, /vybeTutor\.model/],
  [{ status: 403 }, /Set Gemini API Key/],
  [Object.assign(new Error("API key not valid"), { status: 400 }), /Set Gemini API Key/],
  [new Error("fetch failed"), /connection/],
])("describeAiError(%j)", (error, expected) => {
  expect(describeAiError(error)).toMatch(expected);
});

it("doc links match whole words, Python only", () => {
  expect(getDocLinks(["service registry"], "python")).toEqual([]);
  expect(getDocLinks(["for loop"], "typescript")).toEqual([]);
  expect(getDocLinks(["for loop", "iteration"], "python")).toHaveLength(1);
});

it("reads progress saved by 0.2.0", () => {
  const old = {
    totalXp: 40, level: 1, xpInLevel: 40, streak: 1, combo: 0, difficulty: 3,
    isRecovering: false, lastMissedDifficulty: null, concept: "loops",
  };
  expect(GameStateSchema.parse(old)).toMatchObject({ totalXp: 40, recentCorrect: [], lastQuizDate: null });
});

it("both prompts ask for the working before the options", () => {
  const params = { code: "x = 1", languageId: "python", difficulty: 3 };
  for (const prompt of [
    buildTutorPrompt(params),
    buildNextQuestionPrompt({ ...params, previousQuestions: ["Old?"] }),
  ]) {
    expect(prompt.indexOf('"steps": "string"')).toBeGreaterThan(-1);
    expect(prompt.indexOf('"steps": "string"')).toBeLessThan(prompt.indexOf('"options": ['));
  }
});

describe("withRetry", () => {
  const failing = (statuses: number[]) => {
    let calls = 0;
    const request = async () => {
      const status = statuses[calls];
      calls += 1;
      if (status) throw Object.assign(new Error("failed"), { status });
      return "ok";
    };
    return { request, calls: () => calls };
  };

  it("recovers from a short overload", async () => {
    const f = failing([503, 429]);
    await expect(withRetry(f.request, [0, 0])).resolves.toBe("ok");
    expect(f.calls()).toBe(3);
  });

  it("gives up after the last try", async () => {
    const f = failing([503, 503, 503, 503]);
    await expect(withRetry(f.request, [0, 0])).rejects.toMatchObject({ status: 503 });
    expect(f.calls()).toBe(3);
  });

  it("does not retry a rejected key", async () => {
    const f = failing([401]);
    await expect(withRetry(f.request, [0, 0])).rejects.toMatchObject({ status: 401 });
    expect(f.calls()).toBe(1);
  });
});
