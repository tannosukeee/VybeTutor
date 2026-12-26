import * as vscode from 'vscode';
import { createGeminiTutor, getGeminiApiKey } from '../ai/geminiService';
import { createLocalTutor } from '../ai/localTutor';
import { generateLocally } from '../ai/ollamaService';
import type { Tutor } from '../ai/tutor';
import { runPython } from '../python/runPython';
import { askForSetup } from './setApiKey';

const usesLocalModel = () =>
  vscode.workspace.getConfiguration('vybeTutor').get<string>('provider') === 'ollama';

/** Returns the tutor chosen in Settings. Without a key, offers to set one up. */
export async function chooseTutor(
  context: vscode.ExtensionContext,
  { canAsk }: { canAsk: boolean }
): Promise<Tutor | undefined> {
  if (usesLocalModel()) {
    return createLocalTutor(generateLocally, runPython);
  }

  let apiKey = await getGeminiApiKey(context);
  if (!apiKey && canAsk) {
    const choice = await askForSetup(context);
    if (choice === 'local') {
      return createLocalTutor(generateLocally, runPython);
    }
    apiKey = choice?.apiKey;
  }
  return apiKey ? createGeminiTutor(apiKey) : undefined;
}
