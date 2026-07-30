import { create } from 'zustand';
import { LocalRelayStorage } from '../storage';
import type { AuthConfig, Collection, DraftRequest, SavedRequest } from '../types';
import { generateId } from '../utils/id';

const storage = new LocalRelayStorage();

interface CollectionsState {
  collections: Collection[];
  createCollection: (name: string, description?: string) => string;
  renameCollection: (id: string, name: string) => void;
  updateDescription: (id: string, description: string) => void;
  deleteCollection: (id: string) => void;
  duplicateCollection: (id: string) => void;
  setCollectionAuth: (id: string, auth: AuthConfig) => void;

  saveRequest: (collectionId: string, name: string, draft: DraftRequest) => string;
  updateSavedRequest: (collectionId: string, requestId: string, name: string, draft: DraftRequest) => void;
  deleteSavedRequest: (collectionId: string, requestId: string) => void;
  duplicateSavedRequest: (collectionId: string, requestId: string) => void;
  reorderRequests: (collectionId: string, orderedRequestIds: string[]) => void;
}

function createSavedRequest(name: string, draft: DraftRequest, order: number): SavedRequest {
  const now = Date.now();
  return { id: generateId(), name, order, draft, createdAt: now, updatedAt: now };
}

function touchCollection(collection: Collection, patch: Partial<Collection>): Collection {
  return { ...collection, ...patch, updatedAt: Date.now() };
}

export const useCollectionsStore = create<CollectionsState>()((set, get) => ({
  collections: storage.loadCollections(),

  createCollection: (name, description = '') => {
    const now = Date.now();
    const collection: Collection = {
      id: generateId(),
      name,
      description,
      auth: { type: 'none' },
      requests: [],
      createdAt: now,
      updatedAt: now,
    };
    set((state) => ({ collections: [...state.collections, collection] }));
    return collection.id;
  },

  renameCollection: (id, name) => {
    set((state) => ({
      collections: state.collections.map((c) => (c.id === id ? touchCollection(c, { name }) : c)),
    }));
  },

  updateDescription: (id, description) => {
    set((state) => ({
      collections: state.collections.map((c) => (c.id === id ? touchCollection(c, { description }) : c)),
    }));
  },

  deleteCollection: (id) => {
    set((state) => ({ collections: state.collections.filter((c) => c.id !== id) }));
  },

  duplicateCollection: (id) => {
    const source = get().collections.find((c) => c.id === id);
    if (!source) return;
    const now = Date.now();
    const copy: Collection = {
      ...source,
      id: generateId(),
      name: `${source.name} Copy`,
      requests: source.requests.map((r) => ({ ...r, id: generateId(), createdAt: now, updatedAt: now })),
      createdAt: now,
      updatedAt: now,
    };
    set((state) => ({ collections: [...state.collections, copy] }));
  },

  setCollectionAuth: (id, auth) => {
    set((state) => ({
      collections: state.collections.map((c) => (c.id === id ? touchCollection(c, { auth }) : c)),
    }));
  },

  saveRequest: (collectionId, name, draft) => {
    const newId = generateId();
    set((state) => ({
      collections: state.collections.map((c) => {
        if (c.id !== collectionId) return c;
        const order = c.requests.length;
        const saved: SavedRequest = { id: newId, name, order, draft, createdAt: Date.now(), updatedAt: Date.now() };
        return touchCollection(c, { requests: [...c.requests, saved] });
      }),
    }));
    return newId;
  },

  updateSavedRequest: (collectionId, requestId, name, draft) => {
    set((state) => ({
      collections: state.collections.map((c) => {
        if (c.id !== collectionId) return c;
        return touchCollection(c, {
          requests: c.requests.map((r) =>
            r.id === requestId ? { ...r, name, draft, updatedAt: Date.now() } : r,
          ),
        });
      }),
    }));
  },

  deleteSavedRequest: (collectionId, requestId) => {
    set((state) => ({
      collections: state.collections.map((c) => {
        if (c.id !== collectionId) return c;
        return touchCollection(c, { requests: c.requests.filter((r) => r.id !== requestId) });
      }),
    }));
  },

  duplicateSavedRequest: (collectionId, requestId) => {
    set((state) => ({
      collections: state.collections.map((c) => {
        if (c.id !== collectionId) return c;
        const source = c.requests.find((r) => r.id === requestId);
        if (!source) return c;
        const copy = createSavedRequest(`${source.name} Copy`, source.draft, c.requests.length);
        return touchCollection(c, { requests: [...c.requests, copy] });
      }),
    }));
  },

  reorderRequests: (collectionId, orderedRequestIds) => {
    set((state) => ({
      collections: state.collections.map((c) => {
        if (c.id !== collectionId) return c;
        const byId = new Map(c.requests.map((r) => [r.id, r]));
        const reordered = orderedRequestIds
          .map((id, index) => {
            const request = byId.get(id);
            return request ? { ...request, order: index } : null;
          })
          .filter((r): r is SavedRequest => r !== null);
        return touchCollection(c, { requests: reordered });
      }),
    }));
  },
}));

useCollectionsStore.subscribe((state) => {
  storage.saveCollections(state.collections);
});
