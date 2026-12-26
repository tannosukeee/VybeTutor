# Vybe Tutor

> An IDE extension that helps students learn from vibe coding rather than exploit it.

## What it does

Vybe Tutor is a VS Code extension that turns passive vibe coding into active learning. When students accept AI-generated code, Vybe Tutor explains what the code does, identifies key concepts, quizzes them on comprehension, and links to official documentation — all without leaving the editor. It adapts to the student's skill level in real time and rewards learning through XP, levels, and daily streaks.

The full loop runs entirely in the IDE sidebar:

1. Student selects AI-generated code
2. Gemini generates a plain-language explanation and a comprehension quiz
3. Student answers the quiz — the extension grades it locally, no round-trip to AI
4. Adaptive engine adjusts difficulty based on the answer (two correct in a row → harder, wrong → easier + hint), and Gemini writes the next question about the same code at that level
5. XP, level, and streak update immediately in the header bar

## The problem we're solving

Vibe coding has been a great tool for students, faculty, and companies alike. Yet it can become a double-edged sword, especially for students. Students can blindly paste code without understanding what it does, why it works, or what security concerns it introduces. Vybe Tutor closes that gap by providing contextual explanations, comprehension checks, and official documentation references directly in the IDE sidebar — turning every AI-generated snippet into a learning opportunity.

## How we built it

Built as a VS Code extension with TypeScript, React, and the Gemini API. Developed entirely in Kiro IDE using spec-driven development, 18 steering documents, agent hooks for automated validation, and custom MCP integrations for documentation enrichment.

The adaptive engine and gamification layer are pure deterministic TypeScript functions — no AI involved in state transitions. Difficulty, XP, levels, and streaks are all computed locally from Zod-validated state, making the learning loop fast, testable, and privacy-safe.

## Track alignment

**Track**: Human-Centered Design

Vybe Tutor puts the learner at the center of the AI-assisted coding experience. Instead of optimizing for code output speed, it optimizes for understanding — adapting explanations to skill level, using encouraging feedback, and meeting students where they already work: inside their editor.

## Social good impact

Students across all skill levels increasingly rely on AI to write code, creating a comprehension gap where they ship code they don't understand. Vybe Tutor supports beginners learning syntax for the first time, bootcamp students building portfolio projects, and university learners navigating CS coursework — giving them accessible, confidence-building programming education without requiring a separate platform or paid tutoring.

## Tech stack

- **Language**: TypeScript
- **Extension host**: VS Code Extension API
- **UI**: React sidebar webview with Tailwind CSS
- **Bundling**: esbuild (extension), Vite (webview)
- **AI**: Google Gemini (default `gemini-3.5-flash-lite`), or a local model in Ollama
- **Checked answers**: [Pyodide](https://github.com/pyodide/pyodide) (MPL-2.0) runs Python code for local-model quizzes
- **Validation**: Zod schemas for all AI outputs, messages, and local state
- **Adaptive engine**: Deterministic pure functions — no AI in state transitions
- **Storage**: VS Code SecretStorage (API key), `globalState` on your machine (XP, level, streak)
- **Testing**: Vitest, for the learning rules, AI reply handling and sidebar flow
- **MCP**: Python Docs server, run separately from the extension
- **IDE**: Kiro

## Project structure

```
src/
  extension.ts               Entry point: registers commands, providers and the sidebar
  ai/
    prompts.ts               Prompts for explanations and follow-up questions
    geminiService.ts         Gemini calls and API key storage
    ollamaService.ts         Calls to a local model in Ollama
    localTutor.ts            Quizzes for local models, with answers checked by Python
    parse.ts                 Validates replies, shuffles options, explains errors
  python/                    Runs Python code safely in a separate worker
  commands/                  Command palette and CodeLens handlers
  services/
    tutorSession.ts          Remembers the code being studied between questions
    adaptiveEngine.ts        Difficulty rules (pure functions)
    gamification.ts          XP, level and streak rules (pure functions)
    docEnricher.ts           Links Python concepts to the official docs
  shared/contracts.ts        Zod schemas for AI replies, messages and saved state
  mcp/                       Standalone MCP servers
webview/src/
  App.tsx                    Sidebar app: empty, loading, error and ready views
  components/                Explanation, quiz and feedback UI
  state/gameState.ts         Applies the shared rules to the UI state
marketing/                   Landing page
tests/unit/                  Tests for the rules and AI reply handling
```

## Core learning loop

```
Select code → explanation + docs links → question → local grading
      ↑                                                  ↓
      └── next question on the same code ← difficulty, XP, streak
```

Each attempt earns 5 XP, a correct answer adds 10, and recovering from a miss adds 5 more. Gemini writes explanations and questions. Grading, difficulty and XP are plain functions that run on your machine.

## Privacy

With Gemini, the code you select is sent to Google's Gemini API with your own API key. With a local model, it stays on your computer, unless you pick an Ollama cloud model. Nothing is sent until you ask for an explanation. Your key and progress stay on your machine, and there is no Vybe Tutor server.

On Gemini's unpaid tier, Google may use what you send to improve its products, and human reviewers may read it. Paid use, and use in the EEA, the UK and Switzerland, is treated differently. Do not select passwords, keys or private code. Google requires Gemini API users to be 18 or older. See the [Gemini API terms](https://ai.google.dev/gemini-api/terms).

## Setup and run

### Prerequisites
- Node.js 22+
- VS Code 1.85+
- Google Gemini API key (from [aistudio.google.com](https://aistudio.google.com/apikey)), or [Ollama](https://ollama.com) for a local model

### Installation
```bash
git clone https://github.com/tannosukeee/VybeTutor.git
cd VybeTutor
npm install
cd webview && npm install && cd ..
```

### Development
```bash
# Build the extension
npm run build

# Build the webview
npm run build:webview

# Check types and run all tests
npm run typecheck
npm test

# Or open in VS Code and press F5 to launch the Extension Development Host
```

### Setting your API key
1. Open the command palette (`Cmd+Shift+P`)
2. Run `Vybe Tutor: Set Gemini API Key`
3. Enter your Gemini API key

### Using a local model instead
1. Install [Ollama](https://ollama.com) and run `ollama pull qwen3.5:4b`
2. In VS Code Settings, set `vybeTutor.provider` to `ollama`

No API key is needed. For Python code that can run on its own, Vybe Tutor runs it to get the right answer. For other code the model writes the answer, and a model this small is wrong fairly often, so the question says so.

### Usage
1. Select code in the editor
2. Run `Vybe Tutor: Explain Selection` from the command palette
3. The sidebar shows: explanation → doc references → quiz → feedback → XP update

## Kiro Powers Writeup

### Spec-driven development

We used Kiro specs in `.kiro/specs/core-tutor-loop/` to define the full learning loop before writing code. The spec broke down requirements (Gemini integration, Zod validation, quiz flow, adaptive engine) into discrete tasks with clear acceptance criteria. This prevented scope creep during the hackathon and gave each team member a concrete implementation target.

### Agent hooks

We use 4 hooks in `.kiro/hooks/` to automate quality and consistency:

- **Course material context** — Before writing explanation code, checks if course materials are available to personalize tutoring to the student's coursework.
- **Codebase context lookup** — After writing tutor code, checks if referenced symbols have definitions elsewhere in the codebase that could enrich explanations.
- **Quiz progress sync** — Ensures quiz state stays consistent across the adaptive engine and gamification system.
- **Dataset schema validation** — Validates that AI output schemas match the Zod contracts, catching mismatches early.

### Steering documents

18 steering files in `.kiro/steering/` kept the entire team aligned:

- `tech.md` — Enforced TypeScript + VS Code Extension API stack, prevented drift toward web app architecture.
- `mvp-scope.md` — Defined must-have vs stretch features with explicit build order, keeping focus on the core loop.
- `product-principles.md` — "Teach before giving answers" principle prevented the tutor from becoming a code generator.
- `local-data-privacy.md` — No cloud accounts, no full file uploads, SecretStorage for keys — kept the product privacy-conscious.
- `adaptive-learning.md` — Defined all difficulty transition rules (incorrect → recover, correct while recovering → step up, 2 correct in a row → increase difficulty) so the engine matched the spec exactly.
- `gamification.md` — Defined XP scoring (+5 attempt, +10 correct, +5 recovery bonus), level formula, and streak rules deterministically.
- `gemini-prompts.md` — Standardized prompt structure across all AI calls.
- `ai-output-contracts.md` — Required Zod validation on every Gemini response.

### MCP integrations

- **Python Docs MCP Server** (`src/mcp/pythonDocsServer.ts`) — Custom MCP server that exposes a `getPythonDocs` tool. Given a topic (loops, functions, classes, etc.), it fetches the relevant section from docs.python.org, strips HTML, and returns structured sections with quotes.
- **Doc links** (`src/services/docEnricher.ts`) — Maps the concepts Gemini identifies in Python code to pages in the official tutorial.
- **Tutor MCP Server** (`src/mcp/tutorMcpServer.ts`) — Exposes tutor capabilities as MCP tools for integration with other IDE agents.

### Vibe coding moments

- Scaffolded the entire Zod contract system (TutorResponse, DocReference, quiz schemas, host/webview messages, quizFeedback) in one conversation — contracts that would have taken hours to design manually.
- Built the full adaptive engine and gamification layer (7 pure functions, 49 unit tests) through spec-driven conversation, with the steering documents acting as the spec the agent implemented against.
- Wired the complete answer submission bridge — webview click → host grading → state update → feedback message → UI render — by inspecting the existing message flow and filling only the missing pieces.
- Iterated on Gemini prompt engineering across multiple rounds, testing structured JSON output with guardrails against solution-like responses.
- Built the doc enricher pipeline (concept mapping → parallel fetch → quote extraction → response attachment) end-to-end through conversational coding in under 20 minutes.

## Demo

[[Link to YouTube/Vimeo demo video - 3 minutes]](https://drive.google.com/file/d/1ULOTPL4I1GCHzBw3qd7yint6ztMYo9kz/view?usp=sharing)

## Team

- Tan Nguyen
- Valerie Truong
- Naomi Liu
- Brian Li

## License

MIT — see [LICENSE](LICENSE) file for details.

## Acknowledgments

Built at KiroHacks 2026, hosted by Cal Poly's CS+AI Club. Special thanks to AWS for sponsoring and providing on-site mentorship.
