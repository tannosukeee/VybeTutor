import { afterEach, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("vscode", () => ({
  workspace: { getConfiguration: () => ({ get: () => "qwen3.5:4b" }) },
}));

import { generateLocally } from "../../src/ai/ollamaService";

const schema = z.object({ steps: z.string(), answer: z.string() });
const reply = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

afterEach(() => vi.unstubAllGlobals());

it("asks this computer only, without thinking, in the wanted format", async () => {
  reply(200, { message: { content: '{"steps": "s", "answer": "8"}' } });
  await expect(generateLocally("Hi", schema)).resolves.toEqual({ steps: "s", answer: "8" });

  const [url, init] = vi.mocked(fetch).mock.calls[0];
  expect(url).toBe("http://127.0.0.1:11434/api/chat");
  const body = JSON.parse(init!.body as string);
  expect(body).toMatchObject({ model: "qwen3.5:4b", think: false, stream: false });
  expect(Object.keys(body.format.properties)).toEqual(["steps", "answer"]);
});

it("says how to install a missing model", async () => {
  reply(404, { error: "model not found" });
  await expect(generateLocally("Hi", schema)).rejects.toThrow("ollama pull qwen3.5:4b");
});

it("says to open Ollama when it is closed", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
  await expect(generateLocally("Hi", schema)).rejects.toThrow("Open the Ollama app");
});
