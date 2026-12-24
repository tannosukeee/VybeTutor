import { updateMasteryState } from '../../../src/services/adaptiveEngine';
import {
  awardQuizXp,
  LEVEL_XP_STEP,
  updateDailyStreak,
} from '../../../src/services/gamification';
import type { Difficulty } from '../../../src/schemas/mastery';
import type { GameState } from '../../../src/shared/contracts';

export type { GameState };

export function createInitialGameState(concept: string): GameState {
  return {
    totalXp: 0,
    level: 1,
    xpInLevel: 0,
    streak: 0,
    combo: 0,
    difficulty: 3,
    isRecovering: false,
    lastMissedDifficulty: null,
    concept,
    recentCorrect: [],
    lastQuizDate: null,
  };
}

/** YYYY-MM-DD in the learner's own timezone, which streaks are based on. */
export function toLocalDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Applies one answer. The rules live in the shared, unit-tested services; this
 * only translates between them and the flat state the UI renders.
 */
export function processAnswer(
  state: GameState,
  isCorrect: boolean,
  today: Date = new Date()
): GameState {
  const difficulty = state.difficulty as Difficulty;
  const mastery = updateMasteryState({
    isCorrect,
    state: {
      concept: state.concept || 'general',
      mastery: 0,
      currentDifficulty: difficulty,
      lastDifficulty: difficulty,
      lastMissedDifficulty: (state.lastMissedDifficulty ?? undefined) as
        | Difficulty
        | undefined,
      recentCorrect: state.recentCorrect,
      recoveryState: state.isRecovering ? 'recovering' : 'stable',
      needsReview: state.isRecovering,
      updatedAt: today.toISOString(),
    },
  });

  const rewards = updateDailyStreak({
    todayDate: toLocalDate(today),
    state: awardQuizXp({
      isCorrect,
      isRecovery: state.isRecovering,
      state: {
        totalXp: state.totalXp,
        level: state.level,
        currentStreak: state.streak,
        lastQuizDate: state.lastQuizDate ?? undefined,
        completedQuizDates: [],
      },
    }),
  });

  const isRecovering = mastery.recoveryState === 'recovering';

  return {
    ...state,
    totalXp: rewards.totalXp,
    level: rewards.level,
    xpInLevel: rewards.totalXp % LEVEL_XP_STEP,
    streak: rewards.currentStreak,
    lastQuizDate: rewards.lastQuizDate ?? null,
    combo: isCorrect ? state.combo + 1 : 0,
    difficulty: mastery.currentDifficulty,
    isRecovering,
    lastMissedDifficulty: isRecovering
      ? mastery.lastMissedDifficulty ?? null
      : null,
    recentCorrect: mastery.recentCorrect,
  };
}

/** A streak is only alive if the last quiz was today or yesterday. */
export function activeStreak(state: GameState, today: Date = new Date()): number {
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const alive =
    state.lastQuizDate === toLocalDate(today) ||
    state.lastQuizDate === toLocalDate(yesterday);
  return alive ? state.streak : 0;
}

export function getDifficultyLabel(difficulty: number): string {
  const labels: Record<number, string> = {
    1: 'Very Easy',
    2: 'Easy',
    3: 'Medium',
    4: 'Hard',
    5: 'Challenge',
  };
  return labels[difficulty] || 'Medium';
}
