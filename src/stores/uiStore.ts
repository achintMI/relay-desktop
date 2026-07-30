import { create } from 'zustand';
import { generateId } from '../utils/id';
import type { HttpMethod } from '../types';

export type SidebarView = 'collections' | 'history';
export type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
}

export type ModalState =
  | { type: 'createCollection' }
  | { type: 'renameCollection'; collectionId: string }
  | { type: 'editCollectionAuth'; collectionId: string }
  | { type: 'confirmDeleteCollection'; collectionId: string }
  | { type: 'saveRequest'; collectionId?: string }
  | { type: 'confirmDeleteRequest'; collectionId: string; requestId: string }
  | { type: 'renameRequest'; collectionId: string; requestId: string }
  | { type: 'manageEnvironments' }
  | { type: 'confirmDeleteEnvironment'; environmentId: string }
  | { type: 'confirmClearHistory' }
  | { type: 'confirmCloseTab'; tabId: string }
  | { type: 'importCurl' }
  | null;

interface UiState {
  sidebarView: SidebarView;
  setSidebarView: (view: SidebarView) => void;

  modal: ModalState;
  openModal: (modal: ModalState) => void;
  closeModal: () => void;

  toasts: Toast[];
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  sidebarSearch: string;
  setSidebarSearch: (value: string) => void;

  sidebarMethodFilter: HttpMethod[];
  toggleSidebarMethodFilter: (method: HttpMethod) => void;
  clearSidebarMethodFilter: () => void;

  codeSnippetPanelOpen: boolean;
  setCodeSnippetPanelOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  sidebarView: 'collections',
  setSidebarView: (view) => set({ sidebarView: view }),

  modal: null,
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: null }),

  toasts: [],
  showToast: (message, tone = 'info') => {
    const toast: Toast = { id: generateId(), message, tone };
    set((state) => ({ toasts: [...state.toasts, toast] }));
  },
  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  sidebarSearch: '',
  setSidebarSearch: (value) => set({ sidebarSearch: value }),

  sidebarMethodFilter: [],
  toggleSidebarMethodFilter: (method) =>
    set((state) => ({
      sidebarMethodFilter: state.sidebarMethodFilter.includes(method)
        ? state.sidebarMethodFilter.filter((m) => m !== method)
        : [...state.sidebarMethodFilter, method],
    })),
  clearSidebarMethodFilter: () => set({ sidebarMethodFilter: [] }),

  codeSnippetPanelOpen: false,
  setCodeSnippetPanelOpen: (open) => set({ codeSnippetPanelOpen: open }),
}));
