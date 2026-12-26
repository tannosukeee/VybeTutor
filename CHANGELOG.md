# Change Log

All notable changes to the "Vybe Tutor" extension will be documented in this file.

## [0.4.0] - Unreleased

### Added
- Use a model on your own computer instead of Gemini. Set `vybeTutor.provider` to `ollama`. No API key is needed, and your code stays on your computer.
- With a local model, Vybe Tutor runs your Python code to get the right answer when it can. The code runs in a separate, limited copy of Python with no access to your files or the internet.
- Each question says whether its answer was checked by running the code or written by the AI.

## [0.3.1] - 2026-12-25

### Fixed
- Quiz questions are less likely to have a wrong or missing correct answer. Gemini now works through the code before it writes the options.
- Vybe Tutor tries again by itself when Gemini is briefly overloaded.
- Difficulty no longer jumps after every correct answer. Each step up takes two correct answers.
- Colors in the feedback panel, such as the red border after a wrong answer, show correctly.

### Changed
- The API key prompt and README explain how Google may use code sent with an unpaid key, and that Gemini API users must be 18 or older.

## [0.3.0] - 2026-12-24

### Fixed
- Follow-up questions are now about the code you selected. Before, they came from a small fixed list on unrelated topics.
- The daily streak now counts days. Before, it always showed 1.
- XP shown after an answer now matches the XP added.
- Paste detection works as soon as VS Code starts, without opening the sidebar first.
- Explanations no longer get lost when the sidebar is still loading.

### Added
- Loading and error messages in the sidebar, and a guided first-time API key setup.
- Links to the official Python docs.
- `vybeTutor.model` setting. The default model is now `gemini-3.5-flash-lite`.

### Changed
- A missing API key asks for one instead of showing a made-up explanation.
- Hovering over selected code shows only an "Explain this code" link. Gemini is called only when you click it.

### Removed
- The popup that opened by itself after every selection, and its sample explanations, which did not describe your code.
- The "Vybe Tutor: Show More from Inline" command. Use the hover link or "Vybe Tutor: Explain Selection".

## [0.2.0] - 2026-07-26

- Offer to explain pasted code, real Gemini calls, and saved XP.

## [0.1.0]

- Initial release.
