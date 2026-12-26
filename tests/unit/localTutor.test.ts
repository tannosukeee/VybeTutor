import { execFileSync } from "child_process";
import * as path from "path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createLocalTutor, sameOption } from "../../src/ai/localTutor";
import { runPython } from "../../src/python/runPython";

const root = path.resolve(__dirname, "../..");
const run = (code: string) => runPython(code, path.join(root, "dist/pythonWorker.js"));

beforeAll(() => {
  execFileSync("node", ["scripts/build.mjs"], { cwd: root, stdio: "ignore" });
});

describe("runPython", { timeout: 60_000 }, () => {
  it.each([
    ["shared default list", "def add(x, a=[]):\n    a.append(x)\n    return a\nadd(1)\nprint(add(2))", "[1, 2]\n"],
    ["indented selection", "    print(-7 // 2)", "-4\n"],
    ["safe import", "from collections import Counter\nprint(Counter('aab')['a'])", "2\n"],
    ["set size", "print(len(set('banana')))", "3\n"],
  ])("runs: %s", async (_name, code, output) => {
    expect(await run(code)).toMatchObject({ ok: true, output });
  });

  it.each([
    ["files", "print(open('/etc/hosts').read())"],
    ["system modules", "import os\nprint(os.getcwd())"],
    ["JavaScript bridge", "import pyodide_js\nprint(pyodide_js.FS)"],
    ["object internals", "print(().__class__.__bases__[0].__subclasses__())"],
    ["modules inside modules", "import dataclasses\nprint(dataclasses.sys.modules)"],
    ["generator frames", "g = (i for i in [1])\nprint(g.gi_frame.f_builtins)"],
    ["refusal hidden by except", "try:\n    import os\nexcept Exception:\n    pass\nprint('ok')"],
    ["missing builtin hidden by except", "try:\n    input()\nexcept Exception:\n    pass\nprint('ok')"],
    ["endless loop", "while True:\n    pass"],
    ["huge list", "a = []\nwhile True:\n    a.append([0] * 10**6)"],
    ["unstable set order", "print({'a', 'b', 'c', 'd', 'e', 'f'})"],
    ["memory address", "print(object())"],
    ["missing context", "print(total)"],
  ])("refuses: %s", async (_name, code) => {
    expect(await run(code)).toMatchObject({ ok: false });
  });
});

describe("local tutor", { timeout: 60_000 }, () => {
  const request = { code: "", languageId: "python", difficulty: 3, previousQuestions: [] as string[] };
  const around = { hint: "Trace it.", explanation: "Because." };
  const replies = (...values: unknown[]) => {
    const queue = [...values];
    return vi.fn(async (_prompt: string, schema: { parse(v: unknown): unknown }) =>
      schema.parse(queue.shift())
    );
  };
  const right = (quiz: { choices: string[]; correctAnswerIndex: number }) =>
    quiz.choices[quiz.correctAnswerIndex];

  it("takes the answer from Python, even when the model lists it as wrong", async () => {
    const generate = replies({ ...around, wrongOptions: ["6", "6 ", "5"] });
    const quiz = await createLocalTutor(generate as never, run).nextQuestion({
      ...request, code: "print(sum([1, 2, 3]))",
    });
    expect(quiz.verified).toBe(true);
    expect(right(quiz)).toBe("6");
    expect(quiz.choices.filter((c) => c.trim() === "6")).toHaveLength(1);
    expect(quiz.choices).toHaveLength(4);
  });

  it("runs an example for a function, and asks for another when it fails", async () => {
    const generate = replies(
      { example: "print(duble(4))" },
      { example: "```python\nprint(double(4))\n```" },
      { ...around, wrongOptions: ["4", "16", "44"] }
    );
    const quiz = await createLocalTutor(generate as never, run).nextQuestion({
      ...request, code: "    def double(x):\n        return x * 2",
    });
    expect(generate.mock.calls[1][0]).toContain("NameError");
    expect(quiz.question).toContain("print(double(4))");
    expect(right(quiz)).toBe("8");
  });

  it("does not ask for the program's own output twice", async () => {
    const generate = replies({ example: "print(x + 1)" }, { ...around, wrongOptions: ["1", "2", "3"] });
    const quiz = await createLocalTutor(generate as never, run).nextQuestion({
      ...request, code: "x = 5\nprint(x)", previousQuestions: ["What does this code print?"],
    });
    expect(right(quiz)).toBe("6");
  });

  it.each([
    ["python", "print(total)"],
    ["javascript", "console.log(1)"],
  ])("falls back to the model's answer, marked as unchecked (%s)", async (languageId, code) => {
    const generate = replies({
      ...around, steps: "s", question: "Q?", answer: "A", wrongOptions: ["B", "C", "D"],
    });
    const quiz = await createLocalTutor(generate as never, run).nextQuestion({
      ...request, languageId, code,
    });
    expect(quiz).toMatchObject({ question: "Q?", verified: false });
    expect(right(quiz)).toBe("A");
  });
});

it("sameOption ignores spacing and quotes but not digits", () => {
  expect(sameOption('["a", "b"]', "['a','b']")).toBe(true);
  expect(sameOption("12 2", "122")).toBe(false);
});
