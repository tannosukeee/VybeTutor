import * as vscode from 'vscode';
import { TutorSession } from '../services/tutorSession';
import { chooseTutor } from './chooseTutor';

const MAX_SELECTION_CHARS = 12_000;

export function registerExplainSelectionCommand(
  context: vscode.ExtensionContext,
  session: TutorSession
): void {
  const disposable = vscode.commands.registerCommand('vybeTutor.explainSelection', async () => {
    const editor = vscode.window.activeTextEditor;
    const code = editor?.document.getText(editor.selection) ?? '';

    if (!editor || code.trim().length === 0) {
      vscode.window.showInformationMessage('Vybe Tutor: Select some code first.');
      return;
    }
    if (code.length > MAX_SELECTION_CHARS) {
      vscode.window.showInformationMessage(
        'Vybe Tutor: That selection is too long. Pick one function or class at a time.'
      );
      return;
    }

    // Read the editor before any await, because focus may move away from it.
    const languageId = editor.document.languageId;
    const fileName = editor.document.fileName.split(/[\\/]/).pop() || 'unknown';
    const lineReference = `Line ${editor.selection.start.line + 1} · ${fileName}`;

    const tutor = await chooseTutor(context, { canAsk: true });
    if (!tutor) {
      return;
    }

    await vscode.commands.executeCommand('vybeTutor.tutorView.focus');
    await session.explain({ tutor, code, languageId, lineReference });
  });
  context.subscriptions.push(disposable);
}
