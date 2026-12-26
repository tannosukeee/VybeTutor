import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { activeStreak, createInitialGameState, processAnswer } from '../state/gameState';

const { postMessage } = vi.hoisted(() => {
  const postMessage = vi.fn();
  (globalThis as any).acquireVsCodeApi = () => ({ postMessage, getState() {}, setState() {} });
  return { postMessage };
});

import { App } from '../App';

const send = (data: unknown) =>
  act(() => void window.dispatchEvent(new MessageEvent('message', { data })));

const quiz = (question: string) => ({
  question, choices: ['right', 'wrong'], correctAnswerIndex: 0, hint: 'h', explanation: 'e', verified: false,
});

const explanation = {
  id: '1', concept: 'for loop', lineReference: 'Line 1 · a.py', explanation: 'Sums a list.',
  keyConcepts: ['loop'], quiz: quiz('Q1?'),
  docLinks: [{ label: 'Python docs: for statements', url: 'https://docs.python.org/3/' }],
};

describe('learning loop', () => {
  beforeEach(() => postMessage.mockClear());

  it('goes from loading to a second question about the same code', () => {
    render(<App />);
    send({ type: 'loading' });
    expect(screen.getByRole('status')).toBeInTheDocument();

    send({ type: 'explanation', payload: explanation });
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://docs.python.org/3/');

    fireEvent.click(screen.getByText('wrong'));
    expect(screen.getByText('+5 XP')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try Easier Question' }));
    expect(postMessage).toHaveBeenLastCalledWith({
      type: 'requestNextQuestion', payload: { explanationId: '1', difficulty: 2 },
    });

    send({ type: 'nextQuestion', payload: { explanationId: 'old', quiz: quiz('Stale?') } });
    expect(screen.queryByText('Stale?')).toBeNull();

    send({ type: 'nextQuestion', payload: { explanationId: '1', quiz: quiz('Q2?') } });
    expect(screen.getByText('Q2?')).toBeInTheDocument();
    fireEvent.click(screen.getByText('right'));
    expect(screen.getByText('+20 XP')).toBeInTheDocument();
  });

  it('shows a failed follow-up and lets the learner retry', () => {
    render(<App />);
    send({ type: 'explanation', payload: explanation });
    fireEvent.click(screen.getByText('right'));
    fireEvent.click(screen.getByRole('button', { name: 'Next Challenge' }));
    expect(screen.getByRole('button', { name: /Writing/ })).toBeDisabled();
    send({ type: 'nextQuestionError', payload: { explanationId: '1', message: 'limit' } });
    expect(screen.getByRole('alert')).toHaveTextContent('limit');
    expect(screen.getByRole('button', { name: 'Next Challenge' })).toBeEnabled();
  });
});

it('shows the explanation first, then a question checked by Python', () => {
  render(<App />);
  send({ type: 'explanation', payload: { ...explanation, quiz: null } });
  expect(screen.getByText('Sums a list.')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Writing a question');

  send({ type: 'nextQuestionError', payload: { explanationId: '1', message: 'Open Ollama' } });
  expect(screen.getByRole('alert')).toHaveTextContent('Open Ollama');
  fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
  expect(screen.getByRole('status')).toBeInTheDocument();

  send({ type: 'nextQuestion', payload: { explanationId: '1', quiz: { ...quiz('Q1?'), verified: true } } });
  expect(screen.getByText('Answer checked by running the code.')).toBeInTheDocument();
});

describe('streak', () => {
  it('grows on consecutive days and lapses after a gap', () => {
    const day = (d: number) => new Date(2026, 11, d, 12);
    let s = processAnswer(createInitialGameState('x'), true, day(1));
    s = processAnswer(s, true, day(1));
    expect(s.streak).toBe(1);
    s = processAnswer(s, false, day(2));
    expect(s.streak).toBe(2);
    expect(activeStreak(s, day(3))).toBe(2);
    expect(activeStreak(s, day(4))).toBe(0);
  });
});

it('raises difficulty once per two correct answers', () => {
  let s = createInitialGameState('x');
  const levels = [1, 2, 3, 4, 5].map(() => (s = processAnswer(s, true)).difficulty);
  expect(levels).toEqual([3, 4, 4, 5, 5]);
});
