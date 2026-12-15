import { useEffect } from 'react';
import { CoreBoard } from './boards/CoreBoard';
import { KeyboardBoard, NumbersBoard } from './boards/KeyboardBoard';
import { PhrasesBoard } from './boards/PhrasesBoard';
import { TopicsBoard } from './boards/TopicsBoard';
import { MessageBar } from './components/MessageBar';
import { SettingsPanel } from './components/SettingsPanel';
import { ShowOverlay } from './components/ShowOverlay';
import { SuggestionStrip } from './components/SuggestionStrip';
import { TabBar } from './components/TabBar';
import { Toast } from './components/Toast';
import { useAppState, type TabId } from './state/store';

const BOARD_NAMES: Record<TabId, string> = {
  words: 'Core words',
  topics: 'Topics',
  phrases: 'Phrases',
  keyboard: 'Keyboard',
  numbers: 'Numbers',
};

export function App() {
  const tab = useAppState((s) => s.tab);
  const settings = useAppState((s) => s.settings);

  // Apply display preferences to the root element so CSS can react.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.reduceMotion = String(settings.reduceMotion);
    root.dataset.colorCoding = String(settings.colorCoding);
    root.style.setProperty('--text-scale', String(settings.textScale));
    root.style.setProperty('--hold-ms', `${settings.holdMs}ms`);
    const dark = settings.theme === 'dark' || settings.theme === 'contrast';
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute('content', dark ? '#000000' : '#f4f1ec');
  }, [settings.theme, settings.reduceMotion, settings.colorCoding, settings.textScale, settings.holdMs]);

  return (
    <div className="app" data-tab={tab}>
      <a className="skip-link" href="#board">
        Skip to board
      </a>
      <MessageBar />
      <SuggestionStrip />
      <main id="board" className="board" aria-label={BOARD_NAMES[tab]} tabIndex={-1}>
        {tab === 'words' && <CoreBoard />}
        {tab === 'topics' && <TopicsBoard />}
        {tab === 'phrases' && <PhrasesBoard />}
        {tab === 'keyboard' && <KeyboardBoard />}
        {tab === 'numbers' && <NumbersBoard />}
      </main>
      <TabBar />
      <Toast />
      <SettingsPanel />
      <ShowOverlay />
    </div>
  );
}
