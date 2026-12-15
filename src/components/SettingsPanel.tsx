import { Download, Trash2, Upload, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GRID_SIZES, type GridSize } from '../data/coreVocabulary';
import { PHRASE_CATEGORIES } from '../data/phrases';
import { TOPICS } from '../data/topics';
import { buildObz, importBoardFile } from '../lib/obf';
import { parseLearning } from '../lib/predictor';
import { speech, type VoiceInfo } from '../lib/speech';
import { downloadFile, requestPersistence, storageAvailable } from '../lib/storage';
import {
  addCustomBoards,
  clearLearning,
  removeCustomBoard,
  say,
  setSettingsOpen,
  showToast,
  updateSettings,
  updateVoice,
} from '../state/actions';
import { parseSettings, type ActivationMode, type KeyboardLayout, type SelectionPoint, type Theme } from '../state/settings';
import { store, useAppState } from '../state/store';
import { AacButton } from './AacButton';
import { Dialog } from './Dialog';
import { RadioCards, Section, Stepper, Toggle } from './controls';

const WORD_CLASS_LEGEND: Array<[string, string]> = [
  ['pronoun', 'People & pronouns'],
  ['verb', 'Actions'],
  ['adjective', 'Describing'],
  ['noun', 'Things & places'],
  ['preposition', 'Little words & social'],
  ['question', 'Questions'],
  ['negation', 'No / not / stop'],
  ['determiner', 'the, that, this'],
];

export function SettingsPanel() {
  const open = useAppState((s) => s.settingsOpen);
  return (
    <Dialog open={open} onClose={() => setSettingsOpen(false)} title="Settings" className="dialog--sheet" closeLabel="Done">
      <SettingsContent />
    </Dialog>
  );
}

function SettingsContent() {
  const st = useAppState((s) => s.settings);
  const customBoards = useAppState((s) => s.customBoards);
  const [voices, setVoices] = useState<VoiceInfo[]>(() => speech.listVoices());
  const [practiceCount, setPracticeCount] = useState(0);
  const backupInput = useRef<HTMLInputElement>(null);
  const boardInput = useRef<HTMLInputElement>(null);
  const [confirmErase, setConfirmErase] = useState(false);

  useEffect(() => {
    speech.refreshVoices();
    setVoices(speech.listVoices());
    return speech.onVoicesChanged(() => setVoices(speech.listVoices()));
  }, []);

  const currentVoice = speech.resolveVoice(st.voice.voiceURI);

  const exportBackup = () => {
    const s = store.get();
    const data = {
      app: 'aac-communicator',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: s.settings,
      learning: s.learning,
      myPhrases: s.myPhrases,
      history: s.history,
      customBoards: s.customBoards,
    };
    downloadFile(`voice-board-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json');
    void requestPersistence();
  };

  const importBackup = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Record<string, unknown>;
      if (data.app !== 'aac-communicator') throw new Error('Not a Voice Board backup');
      store.set({
        settings: parseSettings(data.settings),
        learning: parseLearning(data.learning),
        myPhrases: Array.isArray(data.myPhrases) ? (data.myPhrases as never) : [],
        history: Array.isArray(data.history) ? (data.history as never) : [],
        customBoards: Array.isArray(data.customBoards) ? (data.customBoards as never) : [],
      });
      showToast({ message: 'Backup restored' });
    } catch (e) {
      showToast({ message: `Could not restore backup: ${(e as Error).message}` });
    }
  };

  const importBoards = async (file: File) => {
    try {
      const boards = await importBoardFile(file.name, new Uint8Array(await file.arrayBuffer()));
      addCustomBoards(boards);
      showToast({ message: `Imported ${boards.length} board${boards.length === 1 ? '' : 's'} into Topics` });
    } catch (e) {
      showToast({ message: `Could not import: ${(e as Error).message}` });
    }
  };

  const exportBoards = () => {
    const s = store.get();
    const bytes = buildObz({
      gridSize: s.settings.gridSize,
      topics: [...TOPICS, ...s.customBoards],
      phraseCategories: PHRASE_CATEGORIES,
      myPhrases: s.myPhrases,
    });
    downloadFile('voice-board.obz', bytes as BlobPart, 'application/zip');
  };

  return (
    <div className="settings">
      <Section title="Voice" id="set-voice">
        {!speech.supported ? (
          <p className="callout callout--warn">
            This browser can’t speak. Messages will still be shown in large text with the Show button. Try Safari on iPhone/iPad or
            Chrome/Edge on a computer.
          </p>
        ) : null}
        <label className="field">
          <span className="field__label">Voice</span>
          <select
            className="field__input"
            value={st.voice.voiceURI ?? ''}
            onChange={(e) => updateVoice({ voiceURI: e.target.value || null })}
            onFocus={() => speech.refreshVoices()}
          >
            <option value="">Automatic (best available{currentVoice ? `: ${currentVoice.name}` : ''})</option>
            {voices.map((v) => (
              <option key={v.uri} value={v.uri}>
                {v.name} — {v.lang}
                {v.quality !== 'standard' ? ` (${v.quality})` : ''}
              </option>
            ))}
          </select>
        </label>
        <Stepper label="Speed" value={st.voice.rate} min={0.5} max={2} step={0.1} format={(v) => `${v.toFixed(1)}×`} onChange={(rate) => updateVoice({ rate })} />
        <Stepper label="Pitch" value={st.voice.pitch} min={0.5} max={2} step={0.1} format={(v) => v.toFixed(1)} onChange={(pitch) => updateVoice({ pitch })} />
        <Stepper label="Volume" value={st.voice.volume} min={0.1} max={1} step={0.1} format={(v) => `${Math.round(v * 100)}%`} onChange={(volume) => updateVoice({ volume })} />
        <button type="button" className="secondary-btn" onClick={() => say('Hello. This is my voice.')}>
          <Volume2 aria-hidden="true" /> Test voice
        </button>
        <p className="hint">
          No sound on iPhone or iPad? Check the silent switch and volume. For a more natural voice, download an “Enhanced” or “Premium”
          voice in <strong>Settings → Accessibility → Spoken Content → Voices</strong>. Personal Voice isn’t supported by this browser
          version: the iOS “Allow Apps to Request to Use” setting doesn’t let this website request access. You can use it separately with
          iOS Live Speech.
        </p>
      </Section>

      <Section title="Speaking" id="set-speaking">
        <Toggle label="Speak each word as I tap it" checked={st.speakOnSelect} onChange={(v) => updateSettings({ speakOnSelect: v })} />
        <Toggle label="Say letters as I type" checked={st.speakLetters} onChange={(v) => updateSettings({ speakLetters: v })} />
        <Toggle label="Say each word after I press space" checked={st.speakWordOnSpace} onChange={(v) => updateSettings({ speakWordOnSpace: v })} />
        <Toggle
          label="Clear the message after speaking"
          description="An Undo is always available."
          checked={st.clearAfterSpeak}
          onChange={(v) => updateSettings({ clearAfterSpeak: v })}
        />
        <Toggle
          label="Add phrases to the message bar"
          description="Off: phrases are spoken straight away."
          checked={st.phrasesToMessage}
          onChange={(v) => updateSettings({ phrasesToMessage: v })}
        />
      </Section>

      <Section title="Touch" id="set-touch">
        <RadioCards<ActivationMode>
          legend="Select a button when…"
          name="activation"
          value={st.activation}
          onChange={(activation) => updateSettings({ activation })}
          columns={3}
          options={[
            { value: 'release', label: 'I lift my finger', description: 'Recommended. Time to check before letting go.' },
            { value: 'press', label: 'I touch it', description: 'Fastest. For steady, accurate hands.' },
            { value: 'hold', label: 'I hold it', description: 'Prevents accidental touches.' },
          ]}
        />
        {st.activation === 'hold' ? (
          <Stepper
            label="Hold time"
            value={st.holdMs}
            min={100}
            max={2500}
            step={100}
            format={(v) => `${(v / 1000).toFixed(1)} s`}
            onChange={(holdMs) => updateSettings({ holdMs })}
          />
        ) : null}
        {st.activation === 'release' ? (
          <RadioCards<SelectionPoint>
            legend="If my finger slides, use…"
            name="selectionPoint"
            value={st.selectionPoint}
            onChange={(selectionPoint) => updateSettings({ selectionPoint })}
            options={[
              { value: 'first', label: 'The button I touched first', description: 'Best for tremor.' },
              { value: 'last', label: 'The button I lift off from', description: 'Slide to correct a miss.' },
            ]}
          />
        ) : null}
        <Stepper
          label="Ignore repeated taps"
          description="Extra taps within this time are ignored (tremor, bouncing)."
          value={st.ignoreRepeatMs}
          min={0}
          max={2000}
          step={50}
          format={(v) => (v === 0 ? 'Off' : `${(v / 1000).toFixed(2)} s`)}
          onChange={(ignoreRepeatMs) => updateSettings({ ignoreRepeatMs })}
        />
        <Toggle label="Vibrate on selection" description="Android devices only." checked={st.haptics} onChange={(v) => updateSettings({ haptics: v })} />
        <div className="practice">
          <span className="setting-row__label" id="practice-label">
            Practice area
          </span>
          <span className="setting-row__desc">Try your touch settings here. Selections: {practiceCount}</span>
          <div className="practice__grid">
            {['Try', 'these', 'buttons'].map((w) => (
              <AacButton key={w} label={w} wordClass="verb" onActivate={() => setPracticeCount((c) => c + 1)} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Display" id="set-display">
        <RadioCards<GridSize>
          legend="Button size on the Words board"
          description="Pick one and keep it: changing size moves the words, and learning where words are is what makes you fast."
          name="gridSize"
          value={st.gridSize}
          onChange={(gridSize) => updateSettings({ gridSize })}
          columns={2}
          options={GRID_SIZES.map((g) => ({ value: g.id, label: g.label, description: g.description }))}
        />
        <RadioCards<KeyboardLayout>
          legend="Keyboard"
          name="keyboardLayout"
          value={st.keyboardLayout}
          onChange={(keyboardLayout) => updateSettings({ keyboardLayout })}
          options={[
            { value: 'qwerty', label: 'QWERTY', description: 'Familiar computer layout.' },
            { value: 'abc', label: 'ABC — bigger keys', description: 'Alphabetical, 6 keys per row.' },
          ]}
        />
        <RadioCards<Theme>
          legend="Appearance"
          name="theme"
          value={st.theme}
          onChange={(theme) => updateSettings({ theme })}
          columns={4}
          options={[
            { value: 'system', label: 'Automatic' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'contrast', label: 'High contrast' },
          ]}
        />
        <Stepper
          label="Text size"
          value={st.textScale}
          min={0.8}
          max={1.6}
          step={0.1}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(textScale) => updateSettings({ textScale })}
        />
        <Toggle label="Show pictures" checked={st.showSymbols} onChange={(v) => updateSettings({ showSymbols: v })} />
        <Toggle
          label="Colour-code words by type"
          description="Modified Fitzgerald Key colours."
          checked={st.colorCoding}
          onChange={(v) => updateSettings({ colorCoding: v })}
        />
        {st.colorCoding ? (
          <ul className="legend" aria-label="Colour key">
            {WORD_CLASS_LEGEND.map(([wc, label]) => (
              <li key={wc} className="legend__item" data-wc={wc}>
                <span className="legend__swatch" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        ) : null}
        <Toggle label="Reduce motion" description="Also follows your device setting." checked={st.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
      </Section>

      <Section title="Learning & privacy" id="set-learning">
        <p className="hint">
          Voice Board learns which words and messages you use so it can suggest them sooner. Everything stays on this device — nothing is
          ever uploaded. Learning only changes the suggestion bar and the Frequent phrases; your buttons never move.
        </p>
        <Toggle label="Learn from what I say" checked={st.learning} onChange={(v) => updateSettings({ learning: v })} />
        {confirmErase ? (
          <div className="callout callout--warn" role="alert">
            <p>Erase all learned words, Frequent phrases and Recent history? This can’t be undone.</p>
            <div className="button-row">
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  clearLearning();
                  setConfirmErase(false);
                }}
              >
                <Trash2 aria-hidden="true" /> Erase
              </button>
              <button type="button" className="secondary-btn" onClick={() => setConfirmErase(false)}>
                Keep
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="secondary-btn" onClick={() => setConfirmErase(true)}>
            <Trash2 aria-hidden="true" /> Erase learning & history…
          </button>
        )}
      </Section>

      <Section title="Backup & boards" id="set-backup">
        {!storageAvailable() ? (
          <p className="callout callout--warn">This browser is not saving data (private browsing?). Changes will be lost when you close it.</p>
        ) : null}
        <p className="hint">
          Keep a backup of your settings, phrases and learning. On iPhone and iPad, add Voice Board to your Home Screen (Share → Add to Home
          Screen) so Safari never clears your data.
        </p>
        <div className="button-row">
          <button type="button" className="secondary-btn" onClick={exportBackup}>
            <Download aria-hidden="true" /> Save backup
          </button>
          <button type="button" className="secondary-btn" onClick={() => backupInput.current?.click()}>
            <Upload aria-hidden="true" /> Restore backup
          </button>
        </div>
        <input
          ref={backupInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importBackup(f);
            e.target.value = '';
          }}
        />
        <p className="hint">
          Share boards with other AAC apps using the <strong>Open Board Format</strong> (.obf / .obz).
        </p>
        <div className="button-row">
          <button type="button" className="secondary-btn" onClick={exportBoards}>
            <Download aria-hidden="true" /> Export boards (.obz)
          </button>
          <button type="button" className="secondary-btn" onClick={() => boardInput.current?.click()}>
            <Upload aria-hidden="true" /> Import boards
          </button>
        </div>
        <input
          ref={boardInput}
          type="file"
          accept=".obf,.obz,application/json,application/zip"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importBoards(f);
            e.target.value = '';
          }}
        />
        {customBoards.length ? (
          <ul className="custom-boards" aria-label="Imported boards">
            {customBoards.map((b) => (
              <li key={b.id}>
                <span>
                  {b.label} <span className="muted">({b.items.length} words)</span>
                </span>
                <button type="button" className="text-btn" onClick={() => removeCustomBoard(b.id)} aria-label={`Remove ${b.label}`}>
                  <Trash2 aria-hidden="true" /> Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section title="About" id="set-about">
        <p className="hint">
          Voice Board is AAC (augmentative and alternative communication). It works offline and keeps everything on this device. It is a communication aid,
          not a medical device — always have a backup way to call for help, and work with a speech-language pathologist to set it up.
        </p>
      </Section>
    </div>
  );
}
