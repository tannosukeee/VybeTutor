import { useEffect, useState } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { EmptyState } from './components/EmptyState';
import { ExplanationView } from './components/ExplanationView';
import { useVSCodeApi } from './hooks/useVSCodeApi';
import { GameState, createInitialGameState } from './state/gameState';
import type {
  Explanation,
  HostToWebviewMessage,
  QuizView,
} from '../../src/shared/contracts';

type View =
  | { status: 'empty' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      explanation: Explanation;
      quiz: QuizView | null;
      isLoadingNext: boolean;
      nextError?: string;
    };

export function App() {
  const vscodeApi = useVSCodeApi();
  const [view, setView] = useState<View>({ status: 'empty' });
  const [gameState, setGameState] = useState<GameState>(createInitialGameState(''));

  useEffect(() => {
    const handleMessage = (event: MessageEvent<HostToWebviewMessage>) => {
      const message = event.data;

      switch (message.type) {
        case 'loading':
          setView({ status: 'loading' });
          break;
        case 'error':
          setView({ status: 'error', message: message.payload.message });
          break;
        case 'explanation':
          setView({
            status: 'ready',
            explanation: message.payload,
            quiz: message.payload.quiz,
            isLoadingNext: message.payload.quiz === null,
          });
          setGameState((prev) => ({ ...prev, concept: message.payload.concept }));
          break;
        case 'nextQuestion':
          setView((prev) =>
            prev.status === 'ready' && prev.explanation.id === message.payload.explanationId
              ? { ...prev, quiz: message.payload.quiz, isLoadingNext: false, nextError: undefined }
              : prev
          );
          break;
        case 'nextQuestionError':
          setView((prev) =>
            prev.status === 'ready' && prev.explanation.id === message.payload.explanationId
              ? { ...prev, isLoadingNext: false, nextError: message.payload.message }
              : prev
          );
          break;
        case 'gameState':
          setGameState((prev) => ({ ...message.payload, concept: prev.concept }));
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleGameStateUpdate = (newState: GameState) => {
    setGameState(newState);
    vscodeApi.postMessage({ type: 'gameStateUpdate', payload: newState });
  };

  const handleRequestNext = (difficulty: number) => {
    if (view.status !== 'ready') return;
    setView({ ...view, isLoadingNext: true, nextError: undefined });
    vscodeApi.postMessage({
      type: 'requestNextQuestion',
      payload: { explanationId: view.explanation.id, difficulty },
    });
  };

  return (
    <div className="min-h-screen bg-vybe-bg text-vybe-text font-[var(--vybe-mono)]">
      <HeaderBar isLive={view.status === 'ready'} gameState={gameState} />
      <main className="p-4">
        {view.status === 'empty' && <EmptyState />}
        {view.status === 'loading' && (
          <p role="status" className="py-12 text-center text-sm text-vybe-muted animate-pulse">
            Reading your code…
          </p>
        )}
        {view.status === 'error' && (
          <p role="alert" className="py-12 text-center text-sm leading-relaxed text-vybe-error">
            {view.message}
          </p>
        )}
        {view.status === 'ready' && (
          <ExplanationView
            key={view.explanation.id}
            data={view.explanation}
            quiz={view.quiz}
            gameState={gameState}
            isLoadingNext={view.isLoadingNext}
            nextError={view.nextError}
            onGameStateUpdate={handleGameStateUpdate}
            onRequestNext={handleRequestNext}
          />
        )}
      </main>
    </div>
  );
}
