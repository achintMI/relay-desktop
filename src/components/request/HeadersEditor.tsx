import { Plus, X } from 'lucide-react';
import type { Environment, HeaderRow } from '../../types';
import { VariableAwareInput } from './VariableAwareInput';

interface HeadersEditorProps {
  headers: HeaderRow[];
  onUpdate: (id: string, field: keyof HeaderRow, value: string | boolean) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  environment: Environment;
}

export function HeadersEditor({ headers, onUpdate, onAdd, onRemove, environment }: HeadersEditorProps) {
  return (
    <>
      <div className="editor-header">
        <h2>Headers</h2>
        <button type="button" className="ghost-button" onClick={onAdd}>
          <Plus size={13} />
          Add Header
        </button>
      </div>
      <div className="header-list">
        {headers.map((row) => (
          <div key={row.id} className="header-row">
            <input
              type="checkbox"
              checked={row.enabled}
              onChange={(event) => onUpdate(row.id, 'enabled', event.target.checked)}
              aria-label="Toggle header"
            />
            <VariableAwareInput
              className="header-input"
              value={row.key}
              onChange={(value) => onUpdate(row.id, 'key', value)}
              environment={environment}
              placeholder="Header"
              ariaLabel="Header key"
            />
            <VariableAwareInput
              className="header-input"
              value={row.value}
              onChange={(value) => onUpdate(row.id, 'value', value)}
              environment={environment}
              placeholder="Value"
              ariaLabel="Header value"
            />
            <button type="button" className="icon-btn icon-btn-danger" aria-label="Remove header" onClick={() => onRemove(row.id)}>
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
