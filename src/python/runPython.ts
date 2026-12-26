import * as path from "path";
import { Worker } from "worker_threads";

export type RunResult = { ok: true; output: string } | { ok: false; reason: string };

const START_TIMEOUT_MS = 30_000;
const RUN_TIMEOUT_MS = 3_000;

/**
 * Runs Python in its own worker and returns what it printed. Each run starts
 * fresh, and one that takes too long is stopped. See guard.ts for the limits.
 */
export async function runPython(
  code: string,
  workerPath = path.join(__dirname, "pythonWorker.js")
): Promise<RunResult> {
  const first = await runOnce(code, "1", workerPath);
  if (!first.ok || !first.usesSets) {
    return first;
  }
  // Set order can change between runs. Such output has no single right answer.
  const second = await runOnce(code, "2", workerPath);
  return second.ok && second.output === first.output
    ? first
    : { ok: false, reason: "The output changes between runs" };
}

type OnceResult = { ok: true; output: string; usesSets: boolean } | { ok: false; reason: string };

function runOnce(code: string, hashSeed: string, workerPath: string): Promise<OnceResult> {
  return new Promise((resolve) => {
    const worker = new Worker(workerPath, {
      workerData: { code, hashSeed },
      env: {},
      stdout: true,
      stderr: true,
    });
    const finish = (result: OnceResult) => {
      clearTimeout(timer);
      resolve(result);
      void worker.terminate();
    };
    const stop = () => finish({ ok: false, reason: "Took too long" });
    let timer = setTimeout(stop, START_TIMEOUT_MS);

    worker.on("message", (message: "ready" | [boolean, string, boolean]) => {
      if (message === "ready") {
        clearTimeout(timer);
        timer = setTimeout(stop, RUN_TIMEOUT_MS);
        return;
      }
      const [ok, text, usesSets] = message;
      finish(ok ? { ok, output: text, usesSets } : { ok, reason: text });
    });
    worker.on("error", (error) => finish({ ok: false, reason: String(error) }));
    worker.on("exit", () => finish({ ok: false, reason: "Python stopped early" }));
  });
}
