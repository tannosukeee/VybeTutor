import * as vscode from "vscode";
import { registerExplainSelectionCommand } from "./commands/explainSelection";
import { registerOpenTutorViewCommand } from "./commands/openTutorView";
import { registerShowMoreFromInlineCommand } from "./commands/showMoreFromInline";
import { registerExplainAutoDetectedCommand } from "./commands/explainAutoDetected";
import { registerSetApiKeyCommand } from "./commands/setApiKey";
import { getStoredGameState, saveGameState } from "./services/gameStateStore";
import { TutorSession } from "./services/tutorSession";
import { TutorViewProvider } from "./views/TutorViewProvider";
import { InlineExplainService } from "./services/inlineExplain";
import { InlineExplainHoverProvider } from "./providers/InlineExplainHoverProvider";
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

  // --- Inline Explain (Stage 4) ---
  const inlineService = new InlineExplainService();
  const hoverProvider = new InlineExplainHoverProvider(inlineService);

  // Register hover provider for all file-scheme documents
  context.subscriptions.push(
    vscode.languages.registerHoverProvider({ scheme: 'file' }, hoverProvider)
  );

  // Listen for selection changes, debounce, and trigger hover
  context.subscriptions.push(
    vscode.window.onDidChangeTextEditorSelection((event) => {
      inlineService.handleSelectionChange(event, () => {
        vscode.commands.executeCommand('editor.action.showHover');
      });
    })
  );

  // Clean up inline service on deactivate
  context.subscriptions.push({ dispose: () => inlineService.dispose() });

  // Register Show More from Inline command
  registerShowMoreFromInlineCommand(context, inlineService, provider);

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
