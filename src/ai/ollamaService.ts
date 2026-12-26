import * as vscode from "vscode";
import { z } from "zod";
import { parseAiJson, TutorError } from "./parse";

export const DEFAULT_LOCAL_MODEL = "qwen3.5:4b";
// An IP address, because "localhost" can mean IPv6, where Ollama does not listen.
const OLLAMA_URL = "http://127.0.0.1:11434/api/chat";
// Long enough for a slow laptop that must load the model first.
const REQUEST_TIMEOUT_MS = 180_000;

/** Asks the model running in Ollama on this computer. */
export async function generateLocally<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
  const model =
    vscode.workspace.getConfiguration("vybeTutor").get<string>("localModel")?.trim() ||
    DEFAULT_LOCAL_MODEL;

  let response: Response;
  let body: { message?: { content?: string } };
  try {
    response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        format: z.toJSONSchema(schema),
        think: false,
        stream: false,
        options: { temperature: 0, num_ctx: 8192 },
      }),
    });
    body = (await response.json()) as typeof body;
  } catch (error) {
    if ((error as Error).name === "TimeoutError") {
      throw new TutorError("The local model took too long. Try a smaller block of code or a smaller model.");
    }
    throw new TutorError("Could not reach Ollama. Open the Ollama app, then try again.");
  }

  if (response.status === 404) {
    throw new TutorError(`The model "${model}" is not installed. Run "ollama pull ${model}" in a terminal, then try again.`);
  }
  if (!response.ok) {
    throw new TutorError(`Ollama could not answer (error ${response.status}). Restart the Ollama app, then try again.`);
  }
  return parseAiJson(body.message?.content, schema);
}
