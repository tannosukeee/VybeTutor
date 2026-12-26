import { useEffect, useState } from 'react';
import { ChoiceButton } from './ChoiceButton';
import { FeedbackBanner } from './FeedbackBanner';
import { DifficultyIndicator } from './DifficultyIndicator';
import { GameState, getDifficultyLabel, processAnswer } from '../state/gameState';
import type { Explanation, QuizView } from '../../../src/shared/contracts';

interface ExplanationViewProps {
  data: Explanation;
  quiz: QuizView | null;
  gameState: GameState;
  isLoadingNext: boolean;
  nextError?: string;
  onGameStateUpdate: (newState: GameState) => void;
  onRequestNext: (difficulty: number) => void;
}

interface Answer {
  index: number;
  xpAwarded: number;
  previousDifficulty: number;
}

const CHOICE_LABELS = ['A', 'B', 'C', 'D'];

export function ExplanationView({
  data,
  quiz,
  gameState,
  isLoadingNext,
  nextError,
  onGameStateUpdate,
  onRequestNext,
}: ExplanationViewProps) {
  return (
    <div className="space-y-4">
      <div className="text-xs text-vybe-muted tracking-wide uppercase">
        {data.lineReference} · <span className="text-vybe-mustang-gold">{data.concept}</span>
      </div>

      <p className="text-sm leading-relaxed text-vybe-text whitespace-pre-line">
        {data.explanation}
      </p>

      <div className="flex flex-wrap gap-2">
        {data.keyConcepts.map((concept) => (
          <span
            key={concept}
            className="px-2 py-1 text-xs rounded bg-vybe-card text-vybe-mustang-gold border border-vybe-border"
          >
            {concept}
          </span>
        ))}
      </div>

      {data.docLinks.length > 0 && (
        <ul className="space-y-1">
          {data.docLinks.map((link) => (
            <li key={link.url}>
              <a className="text-xs text-vybe-stadium-gold underline" href={link.url}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-vybe-border my-2" />

      {quiz ? (
        <Quiz
          quiz={quiz}
          gameState={gameState}
          isLoadingNext={isLoadingNext}
          nextError={nextError}
          onGameStateUpdate={onGameStateUpdate}
          onRequestNext={onRequestNext}
        />
      ) : nextError ? (
        <div className="space-y-3">
          <p role="alert" className="text-xs text-vybe-error leading-relaxed">
            {nextError}
          </p>
          <button
            onClick={() => onRequestNext(gameState.difficulty)}
            className="w-full px-4 py-3 rounded border border-vybe-border bg-vybe-card-raised text-sm font-bold text-vybe-text hover:border-vybe-mustang-gold hover:text-vybe-mustang-gold transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : (
        <p role="status" className="text-sm text-vybe-muted animate-pulse">
          Writing a question…
        </p>
      )}
    </div>
  );
}

type QuizProps = Omit<ExplanationViewProps, 'data' | 'quiz'> & { quiz: QuizView };

function Quiz({
  quiz,
  gameState,
  isLoadingNext,
  nextError,
  onGameStateUpdate,
  onRequestNext,
}: QuizProps) {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => setAnswer(null), [quiz]);

  const isCorrect = answer?.index === quiz.correctAnswerIndex;

  const handleChoiceClick = (index: number) => {
    if (answer) return;
    const newState = processAnswer(gameState, index === quiz.correctAnswerIndex);
    setAnswer({
      index,
      xpAwarded: newState.totalXp - gameState.totalXp,
      previousDifficulty: gameState.difficulty,
    });
    onGameStateUpdate(newState);
  };

  const getChoiceState = (index: number) => {
    if (!answer) return 'default';
    if (index === quiz.correctAnswerIndex) return 'correct';
    return index === answer.index ? 'incorrect' : 'disabled';
  };

  const requestNext = () => onRequestNext(gameState.difficulty);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-vybe-muted">
          QUICK CHECK
        </div>
        <DifficultyIndicator
          difficulty={gameState.difficulty}
          previousDifficulty={answer?.previousDifficulty}
        />
      </div>

      <p className="text-sm text-vybe-text leading-relaxed whitespace-pre-wrap">{quiz.question}</p>

      <div className="space-y-2">
        {quiz.choices.map((choice, index) => (
          <ChoiceButton
            key={index}
            label={CHOICE_LABELS[index] || String(index + 1)}
            text={choice}
            state={getChoiceState(index)}
            onClick={() => handleChoiceClick(index)}
          />
        ))}
      </div>

      <p className="text-xs text-vybe-muted">
        {quiz.verified
          ? 'Answer checked by running the code.'
          : 'The AI wrote this answer, so it can be wrong.'}
      </p>

      {answer && (
        <FeedbackBanner
          isCorrect={isCorrect}
          hint={quiz.hint}
          xpAwarded={answer.xpAwarded}
          combo={gameState.combo}
          isRecovering={!isCorrect}
          difficultyChange={
            !isCorrect && answer.previousDifficulty !== gameState.difficulty
              ? `${getDifficultyLabel(answer.previousDifficulty)} → ${getDifficultyLabel(gameState.difficulty)}`
              : undefined
          }
          quizExplanation={quiz.explanation}
          onContinue={isCorrect ? requestNext : undefined}
          onTryEasier={!isCorrect ? requestNext : undefined}
          isLoadingNext={isLoadingNext}
          nextError={nextError}
        />
      )}
    </div>
  );
}
