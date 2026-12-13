# Contributing

This is a personal site, but the code is open. Fixes and improvements to the engine are welcome; the writing is mine.

1. Fork and clone, then `npm ci`.
2. Make the change. Keep pages static and JavaScript minimal; add a test for any new logic in `tests/unit/` and for any new interaction in `tests/e2e/`.
3. Run `npm run check && npm run test:all`. Every check must pass, including accessibility.
4. Open a pull request that says what changed and why.

Please don't send changes to files in `src/content/`, other than typo fixes.
