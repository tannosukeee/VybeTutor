import { z } from "zod";
import type { RunResult } from "../python/runPython";
import type { QuizView } from "../shared/contracts";
import {
  buildAnswerQuizPrompt,
  buildExamplePrompt,
  buildLessonPrompt,
  buildOutputQuizPrompt,
} from "./localPrompts";
import { TutorError } from "./parse";
import type { CodeRequest, Tutor } from "./tutor";

const LessonSchema = z.object({
  title: z.string().min(1),
  explanation: z.string().min(1),
  keyConcepts: z.array(z.string()).max(5),
});
const ExampleSchema = z.object({ example: z.string().min(1) });
const OutputQuizSchema = z.object({
  wrongOptions: z.array(z.string()).min(3),
  hint: z.string().min(1),
  explanation: z.string().min(1),
});
// "steps" comes first so that the model traces the code before it answers.
const AnswerQuizSchema = z.object({
  steps: z.string(),
  question: z.string().min(1),
  answer: z.string().min(1),
  wrongOptions: z.array(z.string()).min(3),
  hint: z.string().min(1),
  explanation: z.string().min(1),
});

type QuizRequest = CodeRequest & { previousQuestions: string[] };
type Generate = <T>(prompt: string, schema: z.ZodType<T>) => Promise<T>;
type Run = (code: string) => Promise<RunResult>;

const OWN_OUTPUT_QUESTION = "What does this code print?";
const EXAMPLE_TRIES = 2;
const MAX_OUTPUT_CHARS = 200;
const MAX_OUTPUT_LINES = 8;

/**
 * A tutor for small models. They misread code too often to be trusted with the
 * answer, so where possible Python runs the code and the model only writes the
 * wrong options and the explanation around the real output.
 */
export function createLocalTutor(generate: Generate, run: Run): Tutor {
  async function outputQuiz(request: QuizRequest): Promise<QuizView | undefined> {
    const own = await run(request.code);
    if (!own.ok) {
      return undefined;
    }
    if (isShowable(own.output) && !request.previousQuestions.includes(OWN_OUTPUT_QUESTION)) {
      return askAbout(request, OWN_OUTPUT_QUESTION, "", own.output);
    }

    let problem: string | undefined;
    for (let i = 0; i < EXAMPLE_TRIES; i += 1) {
      const { example: raw } = await generate(
        buildExamplePrompt({ ...request, problem }),
        ExampleSchema
      );
      const example = stripFence(raw);
      const question = `What does this print when it runs after the code?\n\n${example}`;
      if (request.previousQuestions.includes(question)) {
        problem = "That example was already used.";
        continue;
      }
      const result = await run(`${dedent(request.code)}\n\n${example}`);
      if (!result.ok) {
        problem = result.reason;
        continue;
      }
      const output = result.output.slice(own.output.length);
      if (!isShowable(output)) {
        problem = "It must print something short.";
        continue;
      }
      return askAbout(request, question, example, output);
    }
    return undefined;
  }

  async function askAbout(
    request: QuizRequest,
    question: string,
    example: string,
    output: string
  ): Promise<QuizView | undefined> {
    const answer = output.trimEnd();
    const reply = await generate(
      buildOutputQuizPrompt({ ...request, example, output: answer }),
      OutputQuizSchema
    );
    return toQuiz({ ...reply, question, answer, verified: true });
  }

  return {
    explain: (request) => generate(buildLessonPrompt(request), LessonSchema),

    async nextQuestion(request) {
      const checked = request.languageId === "python" ? await outputQuiz(request) : undefined;
      if (checked) {
        return checked;
      }
      const reply = await generate(buildAnswerQuizPrompt(request), AnswerQuizSchema);
      const quiz = toQuiz({ ...reply, verified: false });
      if (!quiz) {
        throw new TutorError("The local model did not write a usable question. Try again.");
      }
      return quiz;
    },
  };
}

function isShowable(output: string): boolean {
  const text = output.trim();
  return (
    text.length > 0 &&
    text.length <= MAX_OUTPUT_CHARS &&
    text.split("\n").length <= MAX_OUTPUT_LINES
  );
}

/** Spacing and quote style do not make two options different to a learner. */
export function sameOption(a: string, b: string): boolean {
  const plain = (text: string) =>
    text
      .trim()
      .replace(/^(['"`])([\s\S]*)\1$/, "$2")
      .replace(/"/g, "'")
      .replace(/\s+/g, " ")
      .replace(/ ?([[\](){},:]) ?/g, "$1");
  return plain(a) === plain(b);
}

/** Spare wrong options: the right output with one number changed. */
function* nearby(answer: string): Generator<string> {
  for (const match of answer.matchAll(/\d+/g)) {
    for (const change of [1, 2]) {
      yield answer.slice(0, match.index) +
        String(Number(match[0]) + change) +
        answer.slice(match.index + match[0].length);
    }
  }
}

function toQuiz(parts: {
  question: string;
  answer: string;
  wrongOptions: string[];
  hint: string;
  explanation: string;
  verified: boolean;
}): QuizView | undefined {
  const choices = [parts.answer];
  const spares = parts.verified ? nearby(parts.answer) : [];
  for (const option of [...parts.wrongOptions, ...spares]) {
    // Models often write a line break as the two characters \ and n.
    const text = (parts.answer.includes("\\n") ? option : option.replace(/\\n/g, "\n")).trimEnd();
    if (choices.length < 4 && text && !choices.some((choice) => sameOption(choice, text))) {
      choices.push(text);
    }
  }
  if (choices.length < 2) {
    return undefined;
  }

  const slot = Math.floor(Math.random() * choices.length);
  [choices[0], choices[slot]] = [choices[slot], choices[0]];
  return {
    question: parts.question,
    choices,
    correctAnswerIndex: slot,
    hint: parts.hint,
    explanation: parts.explanation,
    verified: parts.verified,
  };
}

function stripFence(text: string): string {
  return text.trim().replace(/^```\w*\n?/, "").replace(/\n?```$/, "").trim();
}

/** A selected method is indented, but the example that follows it is not. */
function dedent(code: string): string {
  const lines = code.split("\n");
  const indents = lines.filter((line) => line.trim()).map((line) => line.match(/^[ \t]*/)![0]);
  const shared = indents.reduce((a, b) => (b.startsWith(a) ? a : a.startsWith(b) ? b : ""));
  return lines.map((line) => line.slice(shared.length)).join("\n");
}
