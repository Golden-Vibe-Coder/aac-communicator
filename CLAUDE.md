# CLAUDE.md: guide for AI coding agents

Voice Board is a browser-based **speech-generating AAC (augmentative and alternative
communication) app**. People who cannot rely on their natural speech tap words, phrases and
letters, and the device speaks them. **This app is someone's voice.** Reliability, privacy and
accessibility come before features.

Read `docs/RESEARCH.md` before changing behaviour; it explains *why* things are the way they
are. `docs/ARCHITECTURE.md` maps the code.

## Commands
```bash
npm install
npm run dev          # Vite dev server (http://localhost:5173)
npm run typecheck    # tsc
npm run lint         # eslint incl. jsx-a11y strict
npm test             # Vitest unit tests (jsdom)
npm run build        # production build + PWA service worker → dist/
npm run test:e2e     # Playwright: builds, serves :4173, flows + axe on iPhone/iPad/desktop
npm run check        # everything above, in order. Run before every commit.
```
In this cloud container Chromium is preinstalled; do **not** run `playwright install`. If port
4173 already has a `vite preview` running, Playwright reuses it, so rebuild (`npm run build`)
first or you'll be testing stale files.

## Change control
Do not commit, push, merge into `main`, or deploy to production unless the user explicitly
authorizes that action. A request to implement or validate a change is not permission to publish it.

## Non-negotiable invariants
1. **Never move buttons based on usage.** Core and topic words have fixed cells for each grid
   size (`src/data/coreVocabulary.ts` `LAYOUT_SOURCE`). Learning may only change the
   *suggestion strip* and the *Frequent/Recent* phrase lists. Keep empty cells as placeholders.
   Use paging ("More" in a fixed cell), not scrolling, for overflow. (Motor planning: see
   RESEARCH §2.2.)
2. **Speak synchronously inside the gesture handler.** Never `await`, `setTimeout` or
   `requestAnimationFrame` before `speech.speak()`, or iOS Safari stays silent.
3. **Every communication button is an `AacButton`** (which uses `useActivation`). Don't add raw
   `onClick` buttons to boards, the message bar or the tab bar, because they would bypass the
   touch-access settings (hold, ignore-repeat, first/last touch, multi-touch rejection).
4. **No gestures** (swipe, double-tap, long-press, drag) and **no sliders**: use steppers.
5. **Accessibility gates:** WCAG 2.2 AA with AAA contrast (7:1 for labels), AAA target size
   (≥ 44×44 CSS px, tested in portrait and phone landscape) and AAA focus appearance. Colour is
   never the only cue. Don't disable zoom. Accessible names must contain the visible label.
6. **Privacy:** no network requests, analytics, remote fonts or third-party scripts at runtime.
   Data lives in `localStorage` only. Backups are user-initiated downloads.
7. **Destructive actions need Undo** (preferred) or an explicit confirmation.
8. **Don't rename shipped vocabulary ids or labels casually.** Learning data, layouts and exports
   refer to them.
9. Store selectors (`useAppState`) must return existing references, never freshly built
   objects or arrays.

## Conventions
- TypeScript strict with `noUncheckedIndexedAccess`. Pure logic goes in `src/lib` and
  `src/state/message.ts` and gets unit tests.
- New UI must pass the axe e2e scans in all three themes. Add an e2e flow for any new
  user-facing feature.
- CSS: use the tokens in `src/styles/tokens.css`. Any new colour pair needs ≥ 7:1 for text in
  light, dark and contrast themes. Grid label sizes use container query units (`cqh`/`cqw`).
- Copy: plain, adult, respectful language. Address the AAC user as "I/me" in phrases.
- Settings get device-aware defaults in `defaultSettings()`, and `parseSettings()` merges stored
  values over defaults, so adding a setting needs no migration.
- Persisted state lives under the `aac-communicator:v1:` localStorage prefix. Bump the version
  and add a migration if a stored shape changes incompatibly.

## Where things are
| Want to… | Edit |
| --- | --- |
| Change core words or layouts | `src/data/coreVocabulary.ts` (keep each layout exactly cols×rows) |
| Add topics, phrases or base words | `src/data/topics.ts`, `phrases.ts`, `wordList.ts` |
| Change touch behaviour | `src/hooks/useActivation.ts` + its tests |
| Change prediction | `src/lib/predictor.ts` + tests |
| Speech or voice issues | `src/lib/speech.ts` |
| Import/export (OBF) | `src/lib/obf.ts`, `src/lib/zip.ts` |
| Settings UI | `src/components/SettingsPanel.tsx`, `controls.tsx`; type and defaults in `src/state/settings.ts` |
| Themes and colours | `src/styles/tokens.css` |
