# Architecture

This is a single-page **React 18 + TypeScript** app built with **Vite** and shipped as an
installable, offline **PWA** (vite-plugin-pwa / Workbox). It has no backend and makes no network
requests at runtime.

```
src/
  main.tsx                 entry: fonts, CSS, render, persistent-storage request
  App.tsx                  layout: MessageBar · SuggestionStrip · <main> board · TabBar · dialogs
  data/                    vocabulary (pure data, no React)
    types.ts               VocabItem, TopicBoard, PhraseCategory, WordClass
    coreVocabulary.ts      core words + 4 hand-authored fixed layouts (GRID_SIZES)
    topics.ts              fringe topic boards
    phrases.ts             pre-stored message categories
    wordList.ts            base word list for prediction (frequency-ordered)
  lib/                     framework-free logic (unit tested)
    speech.ts              Web Speech API wrapper: voice choice, chunking, iOS quirks
    predictor.ts           personal language model (decayed uni/bigrams, phrases)
    storage.ts             localStorage persistence, downloads, persist() request
    obf.ts / zip.ts        Open Board Format export (.obz) and import (.obf/.obz)
  state/
    store.ts               tiny external store + useAppState(selector) (useSyncExternalStore)
    settings.ts            Settings type, device-aware defaults, safe parsing
    message.ts             pure message editing (words + draft)
    actions.ts             user intents: selectWord, typeKey, speakMessage, clear/undo…
  hooks/
    useActivation.ts       forgiving touch: release/press/hold, first/last point, ignore-repeat
    useElementSize.ts      ResizeObserver helper
  components/              AacButton (the only communication button), Grid, MessageBar,
                           SuggestionStrip, TabBar, Toast, Dialog, SettingsPanel, ShowOverlay, controls
  boards/                  CoreBoard, TopicsBoard, PhrasesBoard, KeyboardBoard (+ NumbersBoard)
  styles/
    tokens.css             themes (light / dark / system / high-contrast), Fitzgerald colours
    app.css                layout and components
tests/e2e/                 Playwright: user flows + axe accessibility on iPhone / iPad / desktop
```

## Data flow

```
tap ─► useActivation (touch rules) ─► actions.selectWord()
                                        ├─ store.set({ message })   ─► React re-render (selectors)
                                        └─ speech.speak(word)       (synchronous: iOS gesture rule)
Speak ─► actions.speakMessage() ─► speech.speak(text) ─► recordSpoken(): history + learnMessage()
store.set ─► debounced (250 ms) localStorage write of persisted keys; flushed on pagehide/hidden
```

### State
`state/store.ts` is a ~60-line external store. Components subscribe through
`useAppState(selector)`. **Selectors must return existing references** (state slices or
primitives), never new objects or arrays, or `useSyncExternalStore` will loop. Persisted keys are
`settings`, `message`, `tab`, `phraseCategory`, `learning`, `myPhrases`, `history` and
`customBoards`, stored under the `aac-communicator:v1:` prefix.

### Buttons
Every communication button is an `AacButton`, which uses `useActivation`. Plain `onClick`
buttons are used only inside Settings and dialogs, where caregivers are the main users and
standard semantics fit. The visual face is an inner `<span>` so that the outer `<button>` can
extend its hit area into the grid gap through `::before`.

### Layout
- Grids use CSS Grid with fixed `--cols` and `--rows`. Each `.grid-cell` is a size container, so
  label sizes use `cqh`/`cqw` units and scale from iPhone SE to desktop.
- `--len` (the longest word length) shrinks long labels so they never break mid-word.
- Phones in portrait put the message on its own line with the controls below it. Phones in
  landscape (`max-height: 520px`) use a side rail. Tablets and desktop use a single top row.

### Speech
`lib/speech.ts` exports a singleton `speech`. Call `speak()` **synchronously** from a gesture
handler: no `await` before it. Interrupting is the default (the newest tap wins).

### Learning
`lib/predictor.ts` is pure and immutable. `learnMessage(data, text, now)` returns new data, and
`predict(data, baseWords, ctx, n)` ranks candidates. It is used only by `SuggestionStrip` and the
Frequent phrases list. **It must never influence button positions.**

### Interoperability
`lib/obf.ts` builds a Home board that links to Core, each topic and each phrase category, then
packages them as `.obz` with a stored-only ZIP writer (`lib/zip.ts`). Import supports stored and
deflate ZIP entries through `DecompressionStream`.

## Adding vocabulary
- **Core word:** add it to `words` in `coreVocabulary.ts`, then place it in each layout in
  `LAYOUT_SOURCE`. Each layout must fill the grid exactly (a unit test enforces this). Think
  hard before moving existing words, because users' motor memory depends on their positions.
- **Topic:** add a `topic(...)` entry in `topics.ts`. Ids are derived from labels, so don't
  rename labels casually.
- **Phrase category:** add it in `phrases.ts`. It appears automatically in Phrases.

## Testing
- `npm test`: Vitest (jsdom) for lib, state and hooks.
- `npm run test:e2e`: Playwright builds the app, serves `vite preview` on :4173 and runs flows
  plus axe (WCAG 2.2 AA + best practice) on iPhone 14, iPad landscape and desktop, in the
  light, dark and contrast themes. `speechSynthesis` is faked, and spoken text is recorded in
  `window.__spoken`.
- `npm run check` runs everything.
