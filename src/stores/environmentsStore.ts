import { create } from 'zustand';
import { LocalRelayStorage } from '../storage';
import type { Environment, EnvironmentVariable } from '../types';
import { DEFAULT_ENVIRONMENTS, NO_ENVIRONMENT_ID } from '../utils/interpolation';
import { generateId } from '../utils/id';

const storage = new LocalRelayStorage();

interface EnvironmentsState {
  environments: Environment[];
  activeEnvironmentId: string;

  createEnvironment: (name: string) => string;
  renameEnvironment: (id: string, name: string) => void;
  deleteEnvironment: (id: string) => void;
  duplicateEnvironment: (id: string) => void;
  setActiveEnvironment: (id: string) => void;

  addVariable: (environmentId: string) => void;
  updateVariable: (environmentId: string, variableId: string, patch: Partial<EnvironmentVariable>) => void;
  removeVariable: (environmentId: string, variableId: string) => void;
}

function loadInitialEnvironments(): Environment[] {
  const stored = storage.loadEnvironments();
  if (stored && stored.length > 0) return stored;
  return DEFAULT_ENVIRONMENTS;
}

export const useEnvironmentsStore = create<EnvironmentsState>()((set, get) => ({
  environments: loadInitialEnvironments(),
  activeEnvironmentId: storage.loadActiveEnvironmentId() ?? NO_ENVIRONMENT_ID,

  createEnvironment: (name) => {
    const environment: Environment = { id: generateId(), name, variables: [] };
    set((state) => ({ environments: [...state.environments, environment] }));
    return environment.id;
  },

  renameEnvironment: (id, name) => {
    set((state) => ({
      environments: state.environments.map((e) => (e.id === id ? { ...e, name } : e)),
    }));
  },

  deleteEnvironment: (id) => {
    if (id === NO_ENVIRONMENT_ID) return;
    set((state) => ({
      environments: state.environments.filter((e) => e.id !== id),
      activeEnvironmentId: state.activeEnvironmentId === id ? NO_ENVIRONMENT_ID : state.activeEnvironmentId,
    }));
  },

  duplicateEnvironment: (id) => {
    const source = get().environments.find((e) => e.id === id);
    if (!source) return;
    const copy: Environment = {
      id: generateId(),
      name: `${source.name} Copy`,
      variables: source.variables.map((v) => ({ ...v, id: generateId() })),
    };
    set((state) => ({ environments: [...state.environments, copy] }));
  },

  setActiveEnvironment: (id) => {
    set({ activeEnvironmentId: id });
  },

  addVariable: (environmentId) => {
    set((state) => ({
      environments: state.environments.map((e) =>
        e.id === environmentId
          ? { ...e, variables: [...e.variables, { id: generateId(), key: '', value: '', secret: false }] }
          : e,
      ),
    }));
  },

  updateVariable: (environmentId, variableId, patch) => {
    set((state) => ({
      environments: state.environments.map((e) =>
        e.id === environmentId
          ? { ...e, variables: e.variables.map((v) => (v.id === variableId ? { ...v, ...patch } : v)) }
          : e,
      ),
    }));
  },

  removeVariable: (environmentId, variableId) => {
    set((state) => ({
      environments: state.environments.map((e) =>
        e.id === environmentId ? { ...e, variables: e.variables.filter((v) => v.id !== variableId) } : e,
      ),
    }));
  },
}));

useEnvironmentsStore.subscribe((state) => {
  storage.saveEnvironments(state.environments);
  storage.saveActiveEnvironmentId(state.activeEnvironmentId);
});
