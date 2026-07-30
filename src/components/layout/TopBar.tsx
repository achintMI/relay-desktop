import { Search, Settings } from 'lucide-react';
import { useEnvironmentsStore } from '../../stores/environmentsStore';
import { useUiStore } from '../../stores/uiStore';
import { IS_MAC } from '../../utils/platform';

export function TopBar() {
  const environments = useEnvironmentsStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentsStore((state) => state.activeEnvironmentId);
  const setActiveEnvironment = useEnvironmentsStore((state) => state.setActiveEnvironment);
  const openModal = useUiStore((state) => state.openModal);
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);

  return (
    <header className="topbar">
      <div className="brand-wrap">
        <div className="brand">Relay</div>
        <span className="brand-subtitle">Precision API Client</span>
      </div>
      <div className="topbar-controls">
        <button type="button" className="command-trigger" onClick={() => setCommandPaletteOpen(true)}>
          <Search size={13} />
          Search or run a command
          <kbd>{IS_MAC ? '⌘K' : 'Ctrl+K'}</kbd>
        </button>
        <label className="env-switcher">
          Environment
          <select
            value={activeEnvironmentId}
            onChange={(event) => setActiveEnvironment(event.target.value)}
            aria-label="Active environment"
          >
            {environments.map((env) => (
              <option key={env.id} value={env.id}>
                {env.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="icon-btn icon-btn-ghost"
          aria-label="Manage environments"
          onClick={() => openModal({ type: 'manageEnvironments' })}
        >
          <Settings size={16} />
        </button>
      </div>
    </header>
  );
}
