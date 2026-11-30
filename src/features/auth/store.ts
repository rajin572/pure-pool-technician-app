import { useSyncExternalStore } from "react";

/**
 * Tiny module-level store. Replaces a permanent GetX controller (`Get.put(..., permanent: true)`)
 * that is shared by several screens.
 */
export function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  return {
    get: () => state,
    set: (patch: Partial<T>) => {
      state = { ...state, ...patch };
      listeners.forEach((l) => l());
    },
    use: () => useSyncExternalStore(subscribe, () => state, () => state),
  };
}
