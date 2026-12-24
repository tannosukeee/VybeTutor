# Change Log

All notable changes to the "Vybe Tutor" extension will be documented in this file.

## [0.3.0] - Unreleased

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
