import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { useHistoryStore } from '../../stores/historyStore';
import { useUiStore } from '../../stores/uiStore';
import { useRestoreHistoryEntry } from '../../hooks/useRestoreHistoryEntry';
import { HistoryEntryRow } from './HistoryEntryRow';
import { parseResponseFamily } from '../../utils/http';
import type { ResponseFamily } from '../../types';

type FamilyFilter = 'all' | ResponseFamily | 'error';

const FAMILY_OPTIONS: Array<{ value: FamilyFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: '2xx', label: '2xx' },
  { value: '3xx', label: '3xx' },
  { value: '4xx', label: '4xx' },
  { value: '5xx', label: '5xx' },
  { value: 'error', label: 'Errors' },
];

export function HistoryPanel() {
  const entries = useHistoryStore((state) => state.entries);
  const openModal = useUiStore((state) => state.openModal);
  const restoreEntry = useRestoreHistoryEntry();
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<FamilyFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (q && !entry.interpolatedUrl.toLowerCase().includes(q)) return false;
      if (family === 'all') return true;
      if (family === 'error') return entry.status === null;
      return entry.status !== null && parseResponseFamily(entry.status) === family;
    });
  }, [entries, query, family]);

  return (
    <div className="history-panel">
      <div className="sidebar-search">
        <Search size={13} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by URL..."
          aria-label="Filter history by URL"
        />
      </div>

      <div className="history-filter-row">
        <select value={family} onChange={(event) => setFamily(event.target.value as FamilyFilter)} aria-label="Filter by status">
          {FAMILY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          aria-label="Clear history"
          onClick={() => openModal({ type: 'confirmClearHistory' })}
          disabled={entries.length === 0}
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="history-list">
        {entries.length === 0 ? (
          <div className="sidebar-empty">
            <p>No requests sent yet.</p>
            <p className="muted">Every request you send will show up here.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="sidebar-empty">
            <p>No history entries match your filters.</p>
          </div>
        ) : (
          filtered.map((entry) => <HistoryEntryRow key={entry.id} entry={entry} onRestore={() => restoreEntry(entry)} />)
        )}
      </div>
    </div>
  );
}
