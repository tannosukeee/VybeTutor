import * as vscode from "vscode";
import { registerExplainSelectionCommand } from "./commands/explainSelection";
import { registerOpenTutorViewCommand } from "./commands/openTutorView";
import { registerExplainAutoDetectedCommand } from "./commands/explainAutoDetected";
import { registerSetApiKeyCommand } from "./commands/setApiKey";
import { getStoredGameState, saveGameState } from "./services/gameStateStore";
import { TutorSession } from "./services/tutorSession";
import { TutorViewProvider } from "./views/TutorViewProvider";
import { ExplainHoverProvider } from "./providers/ExplainHoverProvider";
import { AutoInsertDetectionService } from "./services/autoInsertDetect";
import { AutoExplainCodeLensProvider } from "./providers/AutoExplainCodeLensProvider";

export function activate(context: vscode.ExtensionContext): void {
  const provider = new TutorViewProvider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      TutorViewProvider.viewType,
      provider,
      // Keeps the current explanation and quiz when the sidebar is hidden.
      { webviewOptions: { retainContextWhenHidden: true } }
    )
  );

  // Hovering over selected code offers an "Explain this code" link.
  // VS Code shows it only when the mouse rests on the selection.
  context.subscriptions.push(
    vscode.languages.registerHoverProvider({ scheme: 'file' }, new ExplainHoverProvider())
  );

  // --- Auto-detect pasted / AI-accepted code blocks ---
  const autoDetectService = new AutoInsertDetectionService();
  const autoExplainCodeLensProvider = new AutoExplainCodeLensProvider();

  context.subscriptions.push(
    vscode.languages.registerCodeLensProvider({ scheme: 'file' }, autoExplainCodeLensProvider)
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      autoDetectService.handleDocumentChange(event, (insertion) => {
        autoExplainCodeLensProvider.setPending(insertion.uri, insertion.range);
      });
    })
  );

  context.subscriptions.push({ dispose: () => autoExplainCodeLensProvider.dispose() });

  registerExplainAutoDetectedCommand(context, autoExplainCodeLensProvider);

  const session = new TutorSession(context, provider);

  provider.onDidReceiveMessage(async (message) => {
    if (message.type === "ready") {
      const storedGameState = getStoredGameState(context);
      if (storedGameState) {
        provider.postMessage({ type: "gameState", payload: storedGameState });
      }
    }

    if (message.type === "gameStateUpdate") {
      await saveGameState(context, message.payload);
    }

    if (message.type === "requestNextQuestion") {
      await session.nextQuestion(
        message.payload.explanationId,
        message.payload.difficulty
      );
    }
  });

  registerOpenTutorViewCommand(context);
  registerExplainSelectionCommand(context, session);
  registerSetApiKeyCommand(context);
}

export function deactivate(): void {}
