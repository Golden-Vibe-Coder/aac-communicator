import { test as base, expect, type Page } from '@playwright/test';

/**
 * Every test gets:
 *  - a fake speechSynthesis that records what would be spoken (window.__spoken),
 *  - optional starting settings (merged over the app's defaults).
 */
export const test = base.extend<{ settings: Record<string, unknown> }>({
  settings: [{ ignoreRepeatMs: 0 }, { option: true }],
  page: async ({ page, settings }, use) => {
    await page.addInitScript((s) => {
      const w = window as unknown as { __spoken: string[] };
      w.__spoken = [];
      class U {
        text: string;
        voice = null;
        lang = '';
        rate = 1;
        pitch = 1;
        volume = 1;
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(t: string) {
          this.text = t;
        }
      }
      const voices = [{ voiceURI: 'test', name: 'Test Voice (Enhanced)', lang: 'en-US', localService: true, default: true }];
      const synth = {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => voices,
        speak: (u: U) => {
          w.__spoken.push(u.text);
          setTimeout(() => u.onend?.(), 10);
        },
        cancel: () => {},
        resume: () => {},
        pause: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      };
      Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true });
      if (!localStorage.getItem('aac-communicator:v1:settings') && s) {
        localStorage.setItem('aac-communicator:v1:settings', JSON.stringify(s));
      }
    }, settings);
    await use(page);
  },
});

export { expect };

export const spoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);

/** Board buttons by exact accessible name, scoped to the main board. */
export const boardButton = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true });

export const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Boards' }).getByRole('button', { name, exact: true });
