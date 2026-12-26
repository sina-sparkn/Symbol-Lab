import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { readStorage, removeStorage, writeStorage } from "@/lib/storage/safeStorage";

export const CONSENT_STORAGE_KEY = "symbol-lab-consent";

export type OptionalStorageKind = "preferences" | "cache";

export type ConsentState = {
  decided: boolean;
  reopened: boolean;
  preferences: boolean;
  cache: boolean;
  updatedAt: number | null;
  acceptAll: () => void;
  essentialOnly: () => void;
  saveChoices: (choices: { preferences: boolean; cache: boolean }) => void;
  openSettings: () => void;
  dismissSettings: () => void;
};

function clearIconCacheKeys() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith("sf-symbols-icon-cache:") ||
          key.startsWith("sf-symbols-categories:"))
      ) {
        toRemove.push(key);
      }
    }
    for (const key of toRemove) removeStorage(key);
  } catch {
    // Ignore storage errors
  }
}

function applyOptionalCleanup(choices: { preferences: boolean; cache: boolean }) {
  if (!choices.preferences) {
    removeStorage("sf-symbols-preferences");
    removeStorage("sf-symbols-search-history");
  }
  if (!choices.cache) {
    clearIconCacheKeys();
  }
}

/** Reads persisted consent directly so storage adapters can enforce choices without circular imports. */
export function isOptionalStorageAllowed(kind: OptionalStorageKind): boolean {
  try {
    const raw = readStorage(CONSENT_STORAGE_KEY);
    if (!raw) return true; // Keep standard local UX until user opts out
    const parsed = JSON.parse(raw) as { state?: Partial<ConsentState> };
    const state = parsed?.state;
    if (!state || typeof state !== "object") return true;
    if (typeof state[kind] === "boolean") return state[kind] as boolean;
    return true;
  } catch {
    return true;
  }
}

/** Zustand StateStorage wrapper that skips writes when the user disabled that optional storage category. */
export function createConsentAwareStorage(kind: OptionalStorageKind) {
  const adapter: StateStorage = {
    getItem: (name) => (isOptionalStorageAllowed(kind) ? readStorage(name) : null),
    setItem: (name, value) => {
      if (isOptionalStorageAllowed(kind)) {
        writeStorage(name, value);
      }
    },
    removeItem: (name) => removeStorage(name),
  };
  return createJSONStorage(() => adapter);
}

export const useConsentStore = create<ConsentState>()(
  persist(
    (set) => ({
      decided: false,
      reopened: false,
      preferences: true,
      cache: true,
      updatedAt: null,
      acceptAll: () =>
        set({
          decided: true,
          reopened: false,
          preferences: true,
          cache: true,
          updatedAt: Date.now(),
        }),
      essentialOnly: () => {
        applyOptionalCleanup({ preferences: false, cache: false });
        set({
          decided: true,
          reopened: false,
          preferences: false,
          cache: false,
          updatedAt: Date.now(),
        });
      },
      saveChoices: (choices) => {
        applyOptionalCleanup(choices);
        set({
          decided: true,
          reopened: false,
          preferences: choices.preferences,
          cache: choices.cache,
          updatedAt: Date.now(),
        });
      },
      openSettings: () => set({ reopened: true }),
      dismissSettings: () => set({ reopened: false }),
    }),
    {
      name: CONSENT_STORAGE_KEY,
      version: 1,
      partialize: (s) => ({
        decided: s.decided,
        preferences: s.preferences,
        cache: s.cache,
        updatedAt: s.updatedAt,
      }),
    }
  )
);
