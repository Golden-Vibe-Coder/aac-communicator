# Accessibility statement and test plan

**Target:** WCAG 2.2 Level AA, plus these AAA criteria that matter most for AAC users:
1.4.6 Contrast (Enhanced), 2.4.13 Focus Appearance and 2.5.5 Target Size (Enhanced).

The reasoning behind each requirement is in [RESEARCH.md §4](RESEARCH.md#4-accessibility-standard-wcag-22-aa-with-aaa-where-it-matters).

## Automated checks (run on every `npm run check`)

| Check | Where |
| --- | --- |
| axe-core (`wcag2a/aa`, `wcag21a/aa`, `wcag22aa`, `best-practice`) on every board and the Settings dialog, in the light, dark and high-contrast themes, on iPhone, iPad and desktop | `tests/e2e/a11y.spec.ts` |
| Every visible button is ≥ 44×44 CSS px, including iPhone landscape | `tests/e2e/a11y.spec.ts` |
| Visible focus indicator ≥ 3 px | `tests/e2e/a11y.spec.ts` |
| Keyboard-only use, with arrow-key grid navigation | `tests/e2e/communicate.spec.ts` |
| Touch rules (release, press, hold, first/last point, ignore-repeat, multi-touch, no double activation) | `src/hooks/useActivation.test.tsx` |
| Static analysis with `eslint-plugin-jsx-a11y` (strict) | `npm run lint` |

Automated tools find about a third of accessibility problems. The manual checks below are
required before a release.

## Manual test checklist

### iPhone and iPad (Safari, and installed to the Home Screen)
- [ ] Each word speaks on tap, and Speak says the whole message. Test with the silent switch on and off.
- [ ] A finger sliding slightly during a tap still selects the button.
- [ ] Resting a second finger or the palm doesn't select anything.
- [ ] **Hold** mode: the progress bar fills, and lifting early cancels.
- [ ] Rotate the device: the core board keeps the same word positions; phone landscape shows the side rail.
- [ ] **VoiceOver:** every button reads its label. Folders say "folder". The message reads "Speak message: …". Double-tap activates.
- [ ] **Switch Control** (Settings → Accessibility → Switch Control): item scanning reaches every button, and selection works.
- [ ] **Voice Control:** "Tap want" works, because visible labels match accessible names.
- [ ] **Larger Text / Bold Text** in the OS don't break layouts. The in-app Text size from 80% to 160% works.
- [ ] **Increase Contrast** and the **Reduce Motion** system settings are respected.
- [ ] **Guided Access** keeps the user in the app.

### Desktop
- [ ] Tab order: Skip link → message → controls → suggestions → board → tabs.
- [ ] Arrow keys, Home and End move within grids. Enter and Space activate.
- [ ] Escape closes dialogs, and focus returns sensibly.
- [ ] 200% and 400% browser zoom: content reflows with no loss of function.
- [ ] Windows High Contrast (forced colours): buttons keep visible borders.
- [ ] NVDA and JAWS with Chrome: names, roles and states (pressed tabs, switches, radios).

### Cognitive
- [ ] Every destructive action can be undone, or asks first (erase learning).
- [ ] No time limits; toasts can be dismissed.
- [ ] Wording is plain and in adult language.

## Known limitations
- There is no built-in **switch scanning** yet. Use the OS-level Switch Control on iOS or
  Android, which works because every target is a native button. Built-in scanning is on the
  roadmap.
- There is no eye-gaze dwell mode. OS-level eye tracking (iOS 18+ Eye Tracking, Windows Eye
  Control) works with the large targets. Note that **Hold** mode is not the same as gaze dwell.
- Emoji pictures depend on the platform's emoji font.
- When a screen reader is running, its speech and the app's TTS can overlap. This is expected:
  the TTS is the user's voice to other people.

## Reporting
Please open an issue describing the device, OS version, assistive technology and steps. Issues
that block someone from communicating are treated as critical.
