import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Code2, FileText, FolderPlus, Globe, Plus, Send, Settings, Terminal, Trash2 } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { useTabsStore } from '../../stores/tabsStore';
import { useEnvironmentsStore } from '../../stores/environmentsStore';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useOpenSavedRequest } from '../../hooks/useOpenSavedRequest';

interface Command {
  id: string;
  label: string;
  section: string;
  icon: ReactNode;
  run: () => void;
}

export function CommandPalette({ onSend }: { onSend: () => void }) {
  const open = useUiStore((state) => state.commandPaletteOpen);
  const setOpen = useUiStore((state) => state.setCommandPaletteOpen);
  const openModal = useUiStore((state) => state.openModal);
  const setCodeSnippetPanelOpen = useUiStore((state) => state.setCodeSnippetPanelOpen);

  const tabs = useTabsStore((state) => state.tabs);
  const setActiveTab = useTabsStore((state) => state.setActiveTab);
  const openTab = useTabsStore((state) => state.openTab);

  const environments = useEnvironmentsStore((state) => state.environments);
  const setActiveEnvironment = useEnvironmentsStore((state) => state.setActiveEnvironment);

  const collections = useCollectionsStore((state) => state.collections);
  const openSavedRequest = useOpenSavedRequest();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Command[]>(() => {
    const list: Command[] = [
      { id: 'send', label: 'Send request', section: 'Actions', icon: <Send size={14} />, run: onSend },
      { id: 'new-tab', label: 'New tab', section: 'Actions', icon: <Plus size={14} />, run: () => openTab() },
      {
        id: 'import-curl',
        label: 'Import cURL',
        section: 'Actions',
        icon: <Terminal size={14} />,
        run: () => openModal({ type: 'importCurl' }),
      },
      {
        id: 'export-code',
        label: 'View code snippet',
        section: 'Actions',
        icon: <Code2 size={14} />,
        run: () => setCodeSnippetPanelOpen(true),
      },
      {
        id: 'new-collection',
        label: 'New collection',
        section: 'Actions',
        icon: <FolderPlus size={14} />,
        run: () => openModal({ type: 'createCollection' }),
      },
      {
        id: 'manage-envs',
        label: 'Manage environments',
        section: 'Actions',
        icon: <Settings size={14} />,
        run: () => openModal({ type: 'manageEnvironments' }),
      },
      {
        id: 'clear-history',
        label: 'Clear history',
        section: 'Actions',
        icon: <Trash2 size={14} />,
        run: () => openModal({ type: 'confirmClearHistory' }),
      },
    ];

    for (const tab of tabs) {
      list.push({
        id: `tab-${tab.id}`,
        label: `Switch to tab: ${tab.title}`,
        section: 'Tabs',
        icon: <FileText size={14} />,
        run: () => setActiveTab(tab.id),
      });
    }

    for (const env of environments) {
      list.push({
        id: `env-${env.id}`,
        label: `Switch environment: ${env.name}`,
        section: 'Environments',
        icon: <Globe size={14} />,
        run: () => setActiveEnvironment(env.id),
      });
    }

    for (const collection of collections) {
      for (const request of collection.requests) {
        list.push({
          id: `req-${request.id}`,
          label: `${request.name} — ${collection.name}`,
          section: 'Saved Requests',
          icon: <FileText size={14} />,
          run: () => openSavedRequest(collection.id, request),
        });
      }
    }

    return list;
  }, [
    tabs,
    environments,
    collections,
    onSend,
    openTab,
    openModal,
    setActiveTab,
    setActiveEnvironment,
    openSavedRequest,
    setCodeSnippetPanelOpen,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => c.label.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => setSelectedIndex(0), [query]);

  useEffect(() => {
    function handler(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(!open);
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, setOpen]);

  if (!open) return null;

  function runCommand(command: Command) {
    command.run();
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const command = filtered[selectedIndex];
      if (command) runCommand(command);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  let lastSection = '';

  return (
    <div className="modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
      <div className="command-palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          ref={inputRef}
          className="command-palette-input mono"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a command or search..."
          aria-label="Command palette search"
        />
        <div className="command-palette-list">
          {filtered.length === 0 && <p className="command-palette-empty">No matching commands.</p>}
          {filtered.map((command, index) => {
            const showSectionHeader = command.section !== lastSection;
            lastSection = command.section;
            return (
              <div key={command.id}>
                {showSectionHeader && <div className="command-palette-section">{command.section}</div>}
                <button
                  type="button"
                  className={`command-palette-item ${index === selectedIndex ? 'active' : ''}`}
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={() => runCommand(command)}
                >
                  {command.icon}
                  <span>{command.label}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
