import { create } from 'zustand';
import { HISTORY_CAP, LocalRelayStorage } from '../storage';
import type { ErrorType, HistoryEntry, HistoryRequestSnapshot, HttpMethod } from '../types';
import { generateId } from '../utils/id';
import { maskRequestSnapshot, maskResolvedText } from '../utils/masking';

const storage = new LocalRelayStorage();

export interface LogEntryInput {
  method: HttpMethod;
  interpolatedUrl: string;
  secretSubstrings: string[];
  request: HistoryRequestSnapshot;
  status: number | null;
  statusText: string;
  responseTimeMs: number | null;
  sizeBytes: number | null;
  errorType: ErrorType | null;
}

interface HistoryState {
  entries: HistoryEntry[];
  logEntry: (input: LogEntryInput) => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>()((set) => ({
  entries: storage.loadHistory(),

  logEntry: (input) => {
    const entry: HistoryEntry = {
      id: generateId(),
      method: input.method,
      interpolatedUrl: maskResolvedText(input.interpolatedUrl, input.secretSubstrings),
      status: input.status,
      statusText: input.statusText,
      responseTimeMs: input.responseTimeMs,
      sizeBytes: input.sizeBytes,
      timestamp: Date.now(),
      errorType: input.errorType,
      request: maskRequestSnapshot(input.request),
    };
    set((state) => ({ entries: [entry, ...state.entries].slice(0, HISTORY_CAP) }));
  },

  clear: () => set({ entries: [] }),
}));

useHistoryStore.subscribe((state) => {
  storage.saveHistory(state.entries);
});
