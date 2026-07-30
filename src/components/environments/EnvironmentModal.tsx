import { useState } from 'react';
import { Copy, Eye, EyeOff, Lock, Plus, Trash2, Unlock } from 'lucide-react';
import { Modal } from '../modals/Modal';
import { useEnvironmentsStore } from '../../stores/environmentsStore';
import { useUiStore } from '../../stores/uiStore';
import { NO_ENVIRONMENT_ID } from '../../utils/interpolation';

export function EnvironmentModal() {
  const closeModal = useUiStore((state) => state.closeModal);
  const openModal = useUiStore((state) => state.openModal);
  const showToast = useUiStore((state) => state.showToast);
  const environments = useEnvironmentsStore((state) => state.environments);
  const createEnvironment = useEnvironmentsStore((state) => state.createEnvironment);
  const renameEnvironment = useEnvironmentsStore((state) => state.renameEnvironment);
  const duplicateEnvironment = useEnvironmentsStore((state) => state.duplicateEnvironment);
  const addVariable = useEnvironmentsStore((state) => state.addVariable);
  const updateVariable = useEnvironmentsStore((state) => state.updateVariable);
  const removeVariable = useEnvironmentsStore((state) => state.removeVariable);

  const editable = environments.filter((e) => e.id !== NO_ENVIRONMENT_ID);
  const [selectedId, setSelectedId] = useState(editable[0]?.id ?? '');
  const selected = editable.find((e) => e.id === selectedId) ?? editable[0];
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  function handleCreate() {
    const id = createEnvironment('New Environment');
    setSelectedId(id);
  }

  function toggleReveal(variableId: string) {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(variableId)) next.delete(variableId);
      else next.add(variableId);
      return next;
    });
  }

  return (
    <Modal title="Manage Environments" onClose={closeModal} width="lg">
      <div className="env-modal-layout">
        <div className="env-list">
          {editable.map((env) => (
            <button
              key={env.id}
              type="button"
              className={`env-list-item ${selected?.id === env.id ? 'active' : ''}`}
              onClick={() => setSelectedId(env.id)}
            >
              {env.name}
            </button>
          ))}
          <button type="button" className="ghost-button env-add-btn" onClick={handleCreate}>
            <Plus size={13} /> New Environment
          </button>
        </div>

        <div className="env-detail">
          {!selected ? (
            <p className="muted">Create an environment to define variables like base URLs or tokens.</p>
          ) : (
            <>
              <div className="env-detail-head">
                <input
                  className="env-name-input"
                  value={selected.name}
                  onChange={(event) => renameEnvironment(selected.id, event.target.value)}
                  aria-label="Environment name"
                />
                <div className="env-detail-actions">
                  <button
                    type="button"
                    className="icon-btn icon-btn-ghost"
                    aria-label="Duplicate environment"
                    onClick={() => {
                      duplicateEnvironment(selected.id);
                      showToast(`Duplicated "${selected.name}"`, 'success');
                    }}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    aria-label="Delete environment"
                    onClick={() => openModal({ type: 'confirmDeleteEnvironment', environmentId: selected.id })}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="env-var-table">
                <div className="env-var-row env-var-head">
                  <span>Key</span>
                  <span>Value</span>
                  <span>Secret</span>
                  <span />
                </div>
                {selected.variables.map((variable) => (
                  <div key={variable.id} className="env-var-row">
                    <input
                      className="mono"
                      value={variable.key}
                      onChange={(event) => updateVariable(selected.id, variable.id, { key: event.target.value })}
                      placeholder="variableName"
                      spellCheck={false}
                    />
                    <div className="env-var-value">
                      <input
                        className="mono"
                        type={variable.secret && !revealed.has(variable.id) ? 'password' : 'text'}
                        value={variable.value}
                        onChange={(event) => updateVariable(selected.id, variable.id, { value: event.target.value })}
                        placeholder="value"
                        spellCheck={false}
                      />
                      {variable.secret && (
                        <button
                          type="button"
                          className="icon-btn icon-btn-ghost"
                          aria-label={revealed.has(variable.id) ? 'Hide value' : 'Reveal value'}
                          onClick={() => toggleReveal(variable.id)}
                        >
                          {revealed.has(variable.id) ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      className="icon-btn icon-btn-ghost"
                      aria-label={variable.secret ? 'Marked secret — click to unmark' : 'Mark as secret'}
                      aria-pressed={variable.secret}
                      onClick={() => updateVariable(selected.id, variable.id, { secret: !variable.secret })}
                    >
                      {variable.secret ? <Lock size={14} /> : <Unlock size={14} />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      aria-label="Remove variable"
                      onClick={() => removeVariable(selected.id, variable.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                <button type="button" className="ghost-button" onClick={() => addVariable(selected.id)}>
                  <Plus size={13} /> Add Variable
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
