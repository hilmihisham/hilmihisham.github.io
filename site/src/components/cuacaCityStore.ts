import { useSyncExternalStore } from "react";

// Shares the searched city between the header subtitle and the search form.
let city: string | null = null;
const listeners = new Set<() => void>();

export function setCuacaCity(next: string | null) {
  city = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCuacaCity(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => city,
    () => null,
  );
}
