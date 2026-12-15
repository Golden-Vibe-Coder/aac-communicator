# Research and design decisions

This document records what we learned about clinical AAC practice, accessibility standards and
platform constraints, and how each finding shaped the app. When a decision here conflicts with
a feature request, the research wins unless new evidence is added to this file.

> **AAC** (augmentative and alternative communication) means any way of communicating that
> supplements or replaces speech. This app is a *speech-generating* AAC system: the person
> selects words, and the device speaks them aloud.

---

## 1. Who this is for

The brief is a person who *has lost* the ability to speak, which points mainly to **acquired**
communication disability in adults: ALS/MND, brainstem stroke, aphasia after stroke, head and
neck cancer (laryngectomy, glossectomy), Parkinson's and MSA, traumatic brain injury, and
temporary loss in ICU or after intubation. Many of these people are literate, and many also have
**motor impairments** such as tremor, weakness, fatigue or spasticity that get worse over time.

What this means for the design:

| Need | Design response |
| --- | --- |
| Speed: typical AAC rates are about 8–20 words per minute, against roughly 150–190 for speech, and slowness is a known reason people abandon AAC | Pre-stored phrases, word prediction, a personal language model, and core words that stay in fixed places |
| Literacy is often intact | A full keyboard with completion, and text-first buttons with optional pictures |
| Motor access gets worse over time | Adjustable activation, hold time, ignore-repeat, larger grids, large hit areas |
| Fatigue | Fewer selections per message (phrases and prediction), no gestures, no precise dragging |
| Hospital and medical contexts | Needs, Medical and conversation-repair phrases, a pain scale, and "Show" mode for noisy wards |
| Dignity and privacy | No accounts, no cloud, nothing sent anywhere, and phrases written in adult language |

The app should also work for children and people with developmental disability, through core
vocabulary, Fitzgerald colours and symbols, but it is **tuned first for adults with acquired
loss of speech**.

## 2. Clinical AAC principles applied

### 2.1 Core vocabulary
A small set of words (a few hundred) makes up most of what people say in every context. Most of
them are pronouns, verbs, describing words and short function words, not nouns. Sources include
Banajee, Dicarlo & Stricklin (2003), Beukelman's adult conversation studies and Van Tatenhove's
core lists. Core words let a person say new things ("I want *more*", "*not* that", "*stop* it")
instead of being limited to a phrase list.

- `src/data/coreVocabulary.ts` holds 4 hand-authored layouts (16, 30, 48 and 70 words).
- **Caveat recorded:** a 2023 systematic review found that the evidence specifically favouring
  core-vocabulary *interventions* is not strong, and a 2020 review found that common core lists
  leave out many early words. We therefore pair core words with fringe topics, phrases and a full
  keyboard, and we do not rely on core alone.

### 2.2 Motor planning and consistent locations (*the most important rule*)
Clinicians strongly recommend that a word **always lives in the same place**. Over time,
selection becomes an automatic motor pattern, much like touch typing, and it needs little visual
search. Approaches such as LAMP and the guidance from the University of Kentucky and the
University of Minnesota both stress this.

Indirect research evidence supports it. Hansen et al. (2003), as cited in a review of AAC text entry (PMC4617344), found that a static
keyboard produced more words per minute than a predictive grid that reorganised itself, because
of the visual-scanning cost when layouts change.

**Decision:** the learning system **never moves buttons**.
- Core and topic buttons have fixed cells per grid size. Empty cells are kept so that positions
  don't shift.
- Overflow uses a "More" button in a fixed cell (paging), not scrolling.
- Adaptive content goes only in places that are *designed* to change: the **suggestion strip**,
  which has a fixed location and a fixed number of slots, and the **Frequent** and **Recent**
  phrase lists.
- The grid size is chosen once from the device on first run, and the settings screen warns that
  changing it moves words.

This is our answer to the "learn and surface common words" idea. The user still gets the speed
benefit of personalisation without losing motor automaticity.

### 2.3 Colour coding: Modified Fitzgerald Key
Colour coding by part of speech is widely used to support sentence building and visual search.
The Modified Fitzgerald Key and the Goossens', Crain & Elder scheme are the two common
conventions, with colours that vary somewhat between implementations. We use the most common
Modified Fitzgerald mapping:

| Colour | Words |
| --- | --- |
| Yellow | people and pronouns |
| Green | verbs |
| Blue | describing words |
| Orange | nouns |
| Pink | prepositions and social words |
| Purple | questions |
| Brown | adverbs |
| Red | negation and "stop" |
| White | conjunctions |
| Grey | determiners |

Columns follow left-to-right sentence order (who → doing → describing → little words → social).
Colour is **supplementary only** (WCAG 1.4.1), and it can be turned off. Each button is shown as
a pale tint with a saturated top stripe, which keeps text contrast at AAA.

### 2.4 Fringe vocabulary and topics
Nouns and context words are grouped into topic folders: People, Feelings, Body, Food & drink,
Places, Time, Actions, Things and Describe. Word order inside a topic is fixed. A Back button sits
in the same place on every topic board.

### 2.5 Pre-stored messages ("quickfires")
For adults with ALS and similar conditions, research and clinical guidance emphasise pre-stored
messages for needs, social closeness and **conversation repair**. Examples are "Please give me
time to answer", "That's not what I meant" and "Please talk to me, not about me". Phrases speak
immediately by default; a setting changes this.

### 2.6 Message window
Most AAC systems offer either "speak on select" (each button speaks) or sentence building in a
message bar that is spoken as a whole. We do both: every word speaks as it is tapped (this can be
switched off), and tapping the message or **Speak** says the full sentence. **Show** displays the
message in very large text, with **Flip** for a listener sitting opposite. This helps in noisy
rooms, with hard-of-hearing partners, or when TTS volume is too low.

### 2.7 Interoperability: Open Board Format
The **Open Board Format (OBF)**, format string `open-board-0.1`, is the open interchange format
for AAC boards. An `.obf` file is JSON; an `.obz` file is a ZIP with `manifest.json`. Converters
exist to and from TouchChat, Snap, Grid 3 and others (for example `obf-node`). We export every
board as `.obz` and import `.obf` and `.obz` as custom topic boards (`src/lib/obf.ts`), which
lets clinicians move vocabulary between systems.

### 2.8 Partner modelling
Aided language modelling, where the partner points to words while speaking, is a core clinical
technique. The fixed layout and colour coding make modelling easier for partners to learn. The
clinician guide explains how to model.

## 3. Motor access ("forgiving" touch)

Dedicated AAC devices and Apple's Touch Accommodations provide a standard set of access options,
and we implement them in `src/hooks/useActivation.ts`:

| Option | AAC / iOS equivalent | Default |
| --- | --- | --- |
| **Select on release** | "touch exit" / tap on release | ✅ default. The user can land, check and then lift. |
| Select on press | plain touch | off. The fastest option, for accurate users. |
| **Hold to select** (0.1–2.5 s, with a visible progress bar) | "touch enter" / Apple Hold Duration | off |
| **Selection point**: first touch, or lift-off | Apple Tap Assistance "initial / final touch location" | first touch (best for tremor) |
| **Ignore repeat** (0–2 s) | Apple Ignore Repeat, switch acceptance/debounce | 150 ms |
| One finger at a time | palm and second-finger rejection | always on |
| Hit-area extension into gaps | none on most systems | always on |
| No gestures: no swipe, no double-tap, no long-press menus, no drag | WCAG 2.5.1 / 2.5.7 | always |

Implementation notes:
- `touch-action: none` on buttons stops a slightly moving finger from turning into a scroll,
  which would cancel the tap. That is one of the most common causes of "missed" taps on web
  AAC.
- Pointer capture keeps the selection with the first-touched button however far the finger
  slides.
- Clicks from the keyboard, switch access, VoiceOver and Voice Control bypass hold times.
- A **Practice area** in Settings lets the user and clinician tune these options live.

Published clinical guidance does not give universal numbers for hold or debounce times. Values
are individual and are set during an access assessment, so we expose them as settings with safe
defaults.

## 4. Accessibility standard: WCAG 2.2 AA, with AAA where it matters

| Criterion | How it's met |
| --- | --- |
| 1.4.1 Use of Color | Colour is never the only cue. Labels are always present. |
| 1.4.3 / **1.4.6 Contrast (AAA 7:1)** | Every label/background pair in all three themes. Checked by axe in e2e tests. |
| 1.4.4 Resize text | In-app text size from 80% to 160%. Browser zoom is not disabled. |
| 1.4.11 Non-text contrast | Focus rings, switch tracks and input borders are ≥ 3:1. |
| 1.4.13 / 2.2.1 Timing | Toasts are dismissible, and no action has a time limit. Undo works for 6 s, and the action can be redone any time. |
| 2.1.1 Keyboard | Everything is operable by keyboard. Arrow keys move within grids, and a skip link is provided. |
| **2.4.13 Focus appearance (AAA)** | A 4 px outline plus an inner ring. |
| 2.5.1 Pointer gestures / 2.5.7 Dragging | Single taps only. Steppers replace sliders. |
| 2.5.3 Label in name | The accessible name of each button contains its visible label. |
| **2.5.5 Target size (AAA 44×44)** | Every communication target is ≥ 44×44 CSS px on iPhone, iPad, desktop and phone landscape (tested). Most are far larger. |
| 3.3.4 Error prevention | Destructive actions offer Undo. Erasing learning data asks for confirmation. |
| 4.1.2 Name, role, value | Native `<button>`, `role="switch"`, `aria-pressed`, native radios and `<dialog>`. |
| 4.1.3 Status messages | Toasts are announced through `role="status"`. |

Also: `prefers-reduced-motion` and an in-app Reduce motion switch, `forced-colors` (Windows High
Contrast), a high-contrast theme for low vision and CVI, and **Atkinson Hyperlegible** (Braille
Institute), a typeface designed to tell similar letters apart.

## 5. Platform constraints (iPhone and iPad first)

| Constraint | Handling |
| --- | --- |
| iOS speaks only when `speechSynthesis.speak()` is called inside a user gesture | Speaking is always synchronous in the tap handler, never after `await` or `setTimeout` (`src/lib/speech.ts`). |
| `getVoices()` may be empty at first, and `voiceschanged` is unreliable in Safari | Voices are re-queried on every speak and when Settings opens. |
| Utterances can be garbage-collected so that `onend` never fires | Strong references are kept until each utterance ends. |
| Chrome stops long utterances after about 15 s | Text is split into sentence chunks. |
| iOS silent switch or mute can silence web speech | Explained in Settings → Voice, alongside Show mode as a fallback. |
| Safari may delete storage after 7 days without a visit (non-installed sites) | We ask for persistent storage, recommend Add to Home Screen, and offer one-tap backup and restore. |
| iOS can kill background tabs | The message and state persist; writes flush on `pagehide` and `visibilitychange`. |
| Double-tap zoom, rubber-band bounce, long-press callouts | `touch-action`, `overscroll-behavior: none`, `-webkit-touch-callout: none`. |
| Notches and the home indicator | `viewport-fit=cover` with `env(safe-area-inset-*)` padding. |
| iPhone landscape is only about 340 px tall | A side-rail layout gives the board the full height (tested at ≥ 44 px targets). |
| Higher-quality voices | We prefer "Premium", "Enhanced" and "Neural" voices and hide novelty voices. Personal Voice requires a native iOS app to request authorization; this web app cannot request access. |

We chose a **web app (PWA)** over native because it installs from Safari with no App Store, works
offline, runs on iPad, iPhone, Android, Chromebook, Windows and Mac from one codebase, and is easy
for clinicians to share. A native iOS wrapper could request Personal Voice authorization through
AVFAudio and provide better Switch Control integration. See the roadmap in the README.

## 6. Personal language model ("learning")

See `src/lib/predictor.ts`.

- **What's learned:** word frequencies (unigrams), which word follows which (bigrams, including
  the start of a message), and whole messages that are repeated.
- **Recency:** counts decay exponentially with a **30-day half-life**, so suggestions follow
  changes in a person's life.
- **Ranking:** next-word or completion score = 4 × bigram + 1 × unigram + a small base-list
  prior. Any word the user has used once outranks the generic list.
- **Base list:** about 800 conversational words in rough frequency order, hand-curated and not
  copied from a licensed corpus.
- **Evidence:** word prediction generally improves rate. Trnka et al. (2007, 2008) report gains of
  up to about 58% for advanced models, and users with motor impairments preferred predictive
  interfaces (JSLHR 2019). Older studies showed little or negative benefit when prediction
  demanded too much visual attention. That is why the strip has a fixed location and few slots.
- **Privacy:** everything stays on the device. Learning can be paused and erased, and backups are
  exported only by the user.

## 7. Things we deliberately did *not* do

- **Reordering buttons by frequency.** It breaks motor planning (see §2.2).
- **Swipe or gesture navigation.** It fails users with motor impairment and WCAG 2.5.1.
- **Bundling proprietary symbol sets** (PCS, SymbolStix). They are licensed. Emoji are used as
  optional pictures. Open sets such as ARASAAC (CC BY-NC-SA) and Mulberry (CC BY-SA) are on the
  roadmap; their licences need review.
- **Cloud accounts or analytics.** A person's AAC history is as private as their speech.
- **Disabling zoom.** That is a common anti-pattern and an accessibility failure.

## 8. Sources

- PrAACtical AAC — Modified Fitzgerald Key and Goossens' colour coding templates: https://praacticalaac.org/?wpfb_dl=47
- University of Kentucky HDI — Use core words: https://hdi.uky.edu/ky-speaks-aac/use-core-words
- University of Minnesota ICI — Connecting core words, aided language modeling and literacy: https://publications.ici.umn.edu/ties/communicative-competence-tips/connecting-core-words-aided-language-modeling-and-literacy
- Core vocabulary lists for young children (narrative review, 2020): https://pubmed.ncbi.nlm.nih.gov/32172598/
- Systematic review of core vocabulary interventions (2023): https://link.springer.com/article/10.1007/s40489-023-00399-x
- AAC app review (motor planning, consistent icon placement): https://global-uploads.webflow.com/62040a1e310eec433fdb8a03/62d97a573d69b33043a794a7_AAC%20App%20Review.pdf
- Open Board Format tooling (obf-node): https://willwade.github.io/obf-node
- Tobii Dynavox — Access methods for AAC (touch, touch enter, touch exit): https://www.tobiidynavox.com/pages/access-methods-for-aac
- Apple Touch Accommodations (Hold Duration, Ignore Repeat, Tap Assistance): https://m.imore.com/how-use-touch-accommodations-iphone-and-ipad
- Motor access options review: https://informahealthcare.com/doi/full/10.1080/10400435.2011.648712
- Prediction and layout in AAC typing: https://pmc.ncbi.nlm.nih.gov/articles/PMC4617344 · https://pubs.asha.org/doi/10.1044/2019_JSLHR-S-MSC18-18-0187 · https://www.eecis.udel.edu/~mccoy/publications/2008/trnka08at.pdf
- ALS and text-based AAC, speed and phrase banks: https://www.assistiveware.com/learn-aac/should-i-try-text-based-aac · https://pmc.ncbi.nlm.nih.gov/articles/PMC10473367 · https://pubs.asha.org/doi/10.1044/2024_JSLHR-24-00097
- WCAG 2.2 — What's new: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ · Dragging movements: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements
- WebKit speech synthesis bugs and forums (user-gesture requirement, voices): https://bugs.webkit.org/show_bug.cgi?id=159656 · https://bugs.webkit.org/show_bug.cgi?id=223473 · https://developer.apple.com/forums/thread/49875 · https://developer.apple.com/forums/thread/764438
