import type { HistoryEntry } from '../../types';
import { MethodBadge } from '../ui/Badge';
import { formatRelativeTime } from '../../utils/formatting';

export function HistoryEntryRow({ entry, onRestore }: { entry: HistoryEntry; onRestore: () => void }) {
  const isPass = entry.status !== null && entry.status < 400;
  const statusLabel =
    entry.status !== null ? `${entry.status} ${entry.statusText}`.trim() : (entry.errorType ?? 'Error');

  return (
    <div className="history-row" onClick={onRestore}>
      <span
        className={`history-status-dot ${isPass ? 'pass' : 'fail'}`}
        title={statusLabel}
        aria-label={isPass ? `Passed: ${statusLabel}` : `Failed: ${statusLabel}`}
      />
      <MethodBadge method={entry.method} />
      <span className="history-url mono" title={entry.interpolatedUrl}>
        {entry.interpolatedUrl}
      </span>
      <span className="history-meta-text">{formatRelativeTime(entry.timestamp, Date.now())}</span>
    </div>
  );
}
