/** Small, versioned backups. No child names or account identifiers are stored. */
export const PROGRESS_KEY = "bogglebuild.progress.v1";
export const MAX_BACKUP_BYTES = 100_000;

export interface ProgressData {
  app: "bogglebuild";
  version: 1;
  mastered: number[];
  updatedAt: string;
}

export function emptyProgress(): ProgressData {
  return {
    app: "bogglebuild",
    version: 1,
    mastered: [],
    updatedAt: new Date(0).toISOString(),
  };
}

export function parseProgressBackup(text: string): ProgressData {
  if (text.length > MAX_BACKUP_BYTES)
    throw new Error("This file is too large for a Boggle Build backup.");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      "This file is not valid JSON. Choose a Boggle Build progress backup.",
    );
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw new Error("This is not a progress backup.");
  const record = data as Record<string, unknown>;
  if (record.app !== "bogglebuild" || record.version !== 1)
    throw new Error("This backup uses an unsupported format or version.");
  if (
    !Array.isArray(record.mastered) ||
    record.mastered.length > 1000 ||
    record.mastered.some(
      (rank) =>
        typeof rank !== "number" ||
        !Number.isInteger(rank) ||
        rank < 1 ||
        rank > 1000,
    )
  ) {
    throw new Error(
      "Every mastered word must have a Fry rank from 1 to 1,000.",
    );
  }
  if (
    typeof record.updatedAt !== "string" ||
    !Number.isFinite(Date.parse(record.updatedAt))
  )
    throw new Error("The backup is missing a valid save date.");
  return {
    app: "bogglebuild",
    version: 1,
    mastered: [...new Set(record.mastered as number[])].sort((a, b) => a - b),
    updatedAt: record.updatedAt,
  };
}

export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  return {
    app: "bogglebuild",
    version: 1,
    mastered: [...new Set([...a.mastered, ...b.mastered])].sort(
      (x, y) => x - y,
    ),
    updatedAt: new Date().toISOString(),
  };
}
