"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  emptyProgress,
  mergeProgress,
  parseProgressBackup,
  PROGRESS_KEY,
  type ProgressData,
} from "@/lib/progress";

interface ProgressContextValue {
  mastered: number[];
  hydrated: boolean;
  storageError: string | null;
  markMastered: (rank: number) => void;
  unmarkMastered: (rank: number) => void;
  importProgress: (text: string) => number;
  exportProgress: () => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ProgressData>(emptyProgress);
  const current = useRef(data);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    function read() {
      try {
        const raw = window.localStorage.getItem(PROGRESS_KEY);
        const next = raw ? parseProgressBackup(raw) : emptyProgress();
        current.current = next;
        setData(next);
        setStorageError(null);
      } catch {
        setStorageError(
          "Saved progress could not be read. Your current practice still works; export a backup before leaving.",
        );
      }
      setHydrated(true);
    }
    read();
    function onStorage(event: StorageEvent) {
      if (event.key === PROGRESS_KEY || event.key === null) read();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: ProgressData) => {
    current.current = next;
    setData(next);
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      setStorageError(null);
    } catch {
      setStorageError(
        "This browser could not save progress. Export a backup to keep this session.",
      );
    }
  }, []);

  const markMastered = useCallback(
    (rank: number) => {
      if (
        !Number.isInteger(rank) ||
        rank < 1 ||
        rank > 1000 ||
        current.current.mastered.includes(rank)
      )
        return;
      commit({
        ...current.current,
        mastered: [...current.current.mastered, rank].sort((a, b) => a - b),
        updatedAt: new Date().toISOString(),
      });
    },
    [commit],
  );

  const unmarkMastered = useCallback(
    (rank: number) => {
      commit({
        ...current.current,
        mastered: current.current.mastered.filter((value) => value !== rank),
        updatedAt: new Date().toISOString(),
      });
    },
    [commit],
  );

  const importProgress = useCallback(
    (text: string) => {
      const imported = parseProgressBackup(text);
      const merged = mergeProgress(current.current, imported);
      const added = merged.mastered.length - current.current.mastered.length;
      commit(merged);
      return added;
    },
    [commit],
  );

  const exportProgress = useCallback(() => {
    const blob = new Blob([JSON.stringify(current.current, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bogglebuild-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const resetProgress = useCallback(
    () => commit({ ...emptyProgress(), updatedAt: new Date().toISOString() }),
    [commit],
  );

  return (
    <ProgressContext.Provider
      value={{
        mastered: data.mastered,
        hydrated,
        storageError,
        markMastered,
        unmarkMastered,
        importProgress,
        exportProgress,
        resetProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context)
    throw new Error("useProgress must be used inside ProgressProvider.");
  return context;
}
