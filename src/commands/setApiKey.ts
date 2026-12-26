import * as vscode from 'vscode';
import { storeGeminiApiKey } from '../ai/geminiService';

const GET_KEY_URL = 'https://aistudio.google.com/apikey';

async function promptForApiKey(
  context: vscode.ExtensionContext
): Promise<string | undefined> {
  const input = await vscode.window.showInputBox({
    title: 'Vybe Tutor: Gemini API Key',
    prompt: 'Stored in VS Code SecretStorage and sent only to Google with your requests.',
    password: true,
    ignoreFocusOut: true,
  });

  const apiKey = input?.trim();
  if (!apiKey) {
    return undefined;
  }

  await storeGeminiApiKey(context, apiKey);
  vscode.window.showInformationMessage('Vybe Tutor: Gemini API key saved.');
  return apiKey;
}

/** Walks a first-time user through adding a key or choosing a local model. */
export async function askForSetup(
  context: vscode.ExtensionContext
): Promise<{ apiKey: string } | 'local' | undefined> {
  const choice = await vscode.window.showInformationMessage(
    'Vybe Tutor needs a Gemini API key, or a local model in Ollama. With Gemini, the code you select is sent to Google, which may review and use it if your key is on the unpaid tier, and you must be 18 or older.',
    'Enter Key',
    'Get a Key',
    'Use Local Model'
  );
  if (!choice) {
    return undefined;
  }
  if (choice === 'Use Local Model') {
    await vscode.workspace
      .getConfiguration('vybeTutor')
      .update('provider', 'ollama', vscode.ConfigurationTarget.Global);
    return 'local';
  }
  if (choice === 'Get a Key') {
    await vscode.env.openExternal(vscode.Uri.parse(GET_KEY_URL));
  }
  const apiKey = await promptForApiKey(context);
  return apiKey ? { apiKey } : undefined;
}

export function registerSetApiKeyCommand(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('vybeTutor.setApiKey', () => promptForApiKey(context))
  );
}
