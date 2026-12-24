import * as vscode from 'vscode';

const EXPLAIN_COMMAND = 'vybeTutor.explainSelection';

/**
 * When the mouse rests on the code the learner selected, offers a single
 * "Explain this code" link. It shows no explanation of its own and calls
 * no AI: Gemini runs only when the learner clicks the link.
 */
export class ExplainHoverProvider implements vscode.HoverProvider {
  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
    _token: vscode.CancellationToken
  ): vscode.Hover | null {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.uri.toString() !== document.uri.toString()) {
      return null;
    }

    const selection = editor.selection;
    if (selection.isEmpty || !selection.contains(position)) {
      return null;
    }
    if (document.getText(selection).trim().length === 0) {
      return null;
    }

    const md = new vscode.MarkdownString();
    md.isTrusted = { enabledCommands: [EXPLAIN_COMMAND] };
    md.supportHtml = false;
    md.appendMarkdown(`[Explain this code](command:${EXPLAIN_COMMAND})`);

    return new vscode.Hover(md, selection);
  }
}
