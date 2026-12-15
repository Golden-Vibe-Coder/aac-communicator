import { Folder, Hash, Keyboard, LayoutGrid, MessageSquareText, Settings } from 'lucide-react';
import { setSettingsOpen, setTab } from '../state/actions';
import { useAppState, type TabId } from '../state/store';
import { AacButton } from './AacButton';

const TABS: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
  { id: 'words', label: 'Words', icon: <LayoutGrid /> },
  { id: 'topics', label: 'Topics', icon: <Folder /> },
  { id: 'phrases', label: 'Phrases', icon: <MessageSquareText /> },
  { id: 'keyboard', label: 'ABC', icon: <Keyboard /> },
  { id: 'numbers', label: '123', icon: <Hash /> },
];

/** Board switcher. Always at the bottom edge — reachable by thumbs on phones and tablets. */
export function TabBar() {
  const tab = useAppState((s) => s.tab);
  return (
    <nav className="tabbar" aria-label="Boards">
      {TABS.map((t) => (
        <AacButton
          key={t.id}
          variant="nav"
          className="tab"
          label={t.label}
          ariaLabel={t.id === 'keyboard' ? 'ABC keyboard' : t.id === 'numbers' ? '123 numbers' : undefined}
          glyph={t.icon}
          pressed={tab === t.id}
          onActivate={() => setTab(t.id)}
        />
      ))}
      <AacButton variant="nav" className="tab" label="Settings" glyph={<Settings />} onActivate={() => setSettingsOpen(true)} />
    </nav>
  );
}
