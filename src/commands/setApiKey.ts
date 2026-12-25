import * as vscode from 'vscode';
import { getGeminiApiKey, storeGeminiApiKey } from '../ai/geminiService';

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

/** Returns the saved key, or walks a first-time user through adding one. */
export async function ensureApiKey(
  context: vscode.ExtensionContext
): Promise<string | undefined> {
  const existing = await getGeminiApiKey(context);
  if (existing) {
    return existing;
  }

  const choice = await vscode.window.showInformationMessage(
    'Vybe Tutor needs a Gemini API key. The code you select is sent to Google, which may review and use it if your key is on the unpaid tier. You must be 18 or older.',
    'Enter Key',
    'Get a Key'
  );
  if (!choice) {
    return undefined;
  }
  if (choice === 'Get a Key') {
    await vscode.env.openExternal(vscode.Uri.parse(GET_KEY_URL));
  }
  return promptForApiKey(context);
}

export function registerSetApiKeyCommand(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('vybeTutor.setApiKey', () => promptForApiKey(context))
  );
}
