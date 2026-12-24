# Vybe Tutor

VS Code extension that explains selected code and quizzes the learner on it.
Published on the Marketplace as `vybe-team.vybe-tutor`.

## Commands

- `npm run typecheck`: types for the extension and the webview
- `npm test`: all tests
- `npm run build && npm run build:webview`: production build
- F5 in VS Code: try the extension in a development window

Install dependencies twice: `npm ci` in the root and in `webview/`.
If `npm install` fails with `edgesOut`, use `npx npm@11 install`.

## How it fits together

- `src/services/tutorSession.ts` remembers the code being studied and drives explanations and follow-up questions.
- `src/ai/` holds prompts, the Gemini call and reply validation.
- `src/shared/contracts.ts` defines every message between the extension and the webview. Change it first when adding a message.
- `src/services/adaptiveEngine.ts` and `gamification.ts` are the only place for difficulty, XP and streak rules. The webview imports them.
- `webview/` is the React sidebar. `marketing/` is a separate landing page.

## Rules

- Questions must be about the code the learner selected. Never fall back to canned questions or fake explanations.
- Validate every AI reply with Zod before using it.
- `GameStateSchema` must keep reading progress saved by older versions. Give new fields a default.
- Send code to Gemini only when the learner asks for an explanation.
- Never log or commit an API key.
- Do not push a `v*.*.*` tag without asking: it publishes to the Marketplace.
- Do not claim a feature in `README.md` or `marketing/` that the extension does not have.

## Remaining work

1. Hover preview (`src/services/inlineExplain.ts`) shows canned text. Remove it, or make it only offer the "Explain" action.
2. Red borders in the sidebar render white. Tailwind opacity classes such as `border-vybe-error/20` do not work with the hex CSS variables.
3. Check every claim on the landing page against the real features.
4. Remove unused files: the Python/Streamlit scaffold and the duplicates in `marketing/` with " 2" in the name.
