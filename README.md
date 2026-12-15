# Voice Board: AAC Communicator

A speech-generating **AAC** (augmentative and alternative communication) web app for people who
have lost, or can't rely on, their natural speech. Tap words, phrases, letters or numbers, and it
speaks them aloud. It is designed for iPhone and iPad first, and it works on Android, laptops and
desktops. It installs to the Home Screen, works **offline**, and keeps everything **on the
device**.

| Core words (iPhone) | Phrases | Keyboard + completion |
| --- | --- | --- |
| <img src="docs/images/iphone-words.png" width="240" alt="iPhone: message bar reading 'I want go', suggestion strip, and a 5 by 6 grid of colour-coded core words"> | <img src="docs/images/iphone-phrases.png" width="240" alt="iPhone: phrase categories with the Needs category open"> | <img src="docs/images/iphone-keyboard.png" width="240" alt="iPhone: large-key ABC keyboard with completions for 'wa'"> |

<img src="docs/images/ipad-words-dark.png" width="720" alt="iPad landscape, dark theme: 8 by 6 core word grid with message bar and prediction strip">

## Features
- **Core words** in a fixed, research-based layout with **Modified Fitzgerald Key** colours.
  There are 4 grid sizes (16 to 70 words), and words never move (motor planning).
- **Topics** (fringe vocabulary) with pictures: People, Feelings, Body, Food & drink, Places,
  Time, Actions, Things, Describe, and boards you import.
- **Phrases** that speak in one tap: Quick, Needs, Chat, conversation **Repair**, **Medical**
  (including a pain scale), **My phrases**, plus learned **Frequent** and **Recent** lists.
- **Keyboard** with QWERTY or large-key ABC layouts, spoken letter names, and **word
  completion**. Plus a **number pad**.
- **Personal prediction:** it learns your words and the phrases you repeat, on-device, with
  recency weighting. Suggestions appear in a fixed strip, and buttons are never reshuffled.
- **Forgiving touch:** select on release, press or hold (with a progress bar); first-touch or
  lift-off selection point; ignore-repeat for tremor; one finger at a time; hit areas that extend
  into the gaps between buttons; no gestures needed. A Practice area helps tune it.
- **Message bar:** Speak/Stop, delete word, Clear with **Undo**, Save as phrase, and **Show**
  (very large text, with Flip for a listener sitting opposite).
- **Voices:** picks the best installed voice (Premium/Enhanced), with speed, pitch and volume
  controls, and supports iOS Personal Voice.
- **Display:** light, dark, automatic and **high-contrast** themes; text size from 80% to 160%;
  pictures and colour on or off; Reduce motion; **Atkinson Hyperlegible** font.
- **Interoperable:** export and import boards as **Open Board Format** (`.obf` / `.obz`).
  One-tap **backup and restore**.
- **Accessible:** WCAG 2.2 AA, with AAA contrast, target size and focus appearance; full
  keyboard support; VoiceOver, Switch Control and Voice Control friendly. Automated axe tests run
  in 3 themes on 3 device sizes.
- **Private:** no accounts, servers or analytics. Data stays in the browser on this device.

## Quick start
```bash
npm install
npm run dev        # http://localhost:5173  (use --host to open it on an iPad on your network)
npm run check      # typecheck, lint, unit tests, build, e2e + accessibility tests
```
Requires Node 20+.

### Deploy
`npm run build` produces a static site in `dist/` (it uses relative paths). Host it on any
static host over **HTTPS**, such as GitHub Pages, Netlify, Cloudflare Pages or S3. HTTPS is
required for the service worker and installation. Then open it in Safari and choose **Share →
Add to Home Screen**.

GitHub Pages is deployed from `dist/` by the workflow in `.github/workflows/deploy.yml` whenever
`main` changes. Set the repository's Pages build source to **GitHub Actions**.

Do not commit, push, merge into `main`, or deploy to production without the repository owner's
explicit permission.

## Documentation
| Doc | For |
| --- | --- |
| [docs/CLINICIAN_GUIDE.md](docs/CLINICIAN_GUIDE.md) | SLPs, OTs, caregivers: setup, touch access, voices, modelling, backups |
| [docs/RESEARCH.md](docs/RESEARCH.md) | Clinical and accessibility research, design decisions, sources |
| [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) | Conformance target, automated and manual test plan, known limitations |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Code structure, data flow, how to add vocabulary |
| [CLAUDE.md](CLAUDE.md) | Rules and commands for AI coding agents (and a good summary for humans) |

## Tech
React 18, TypeScript (strict), Vite, vite-plugin-pwa (Workbox), the Web Speech API, Vitest and
Testing Library, Playwright with axe-core, lucide icons, and Atkinson Hyperlegible (bundled, with
no remote fonts).

## Roadmap
These were researched but not built yet:
- **Built-in switch scanning** (row/column, 1 and 2 switch) and an **eye-gaze dwell** mode.
- A **board editor**: add, hide and recolour words in place, with a caregiver lock.
- **Open symbol sets** (ARASAAC, Mulberry), after a licence review, and photo symbols from the
  camera.
- **Abbreviation expansion** (for example, "hru" → "How are you?") and sentence-level
  prediction.
- More languages (vocabulary, keyboard and voices), with right-to-left support.
- Optional end-to-end-encrypted sync between a user's own devices.
- A native wrapper (Capacitor) for better Personal Voice and Switch Control integration.

## Disclaimer
Voice Board is a communication aid, not a medical device. Always keep a backup way to
communicate and to call for help.

## License
No license has been chosen yet. Until the repository owner adds one, all rights are reserved.
