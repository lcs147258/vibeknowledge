import type { AwardId } from "./awards";

const REVEALED = "vibe-knowledge-revealed";
const CABINET = "vibe-knowledge-cabinet";
const SOUND = "vibe-knowledge-sound";
export const ENTERED = "vibe-knowledge-entered";
export const INDEX = "vibe-knowledge-index";

function readIds(key: string, allowed: ReadonlySet<string>): AwardId[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const ids: AwardId[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && allowed.has(item) && !seen.has(item)) {
        seen.add(item);
        ids.push(item as AwardId);
      }
    }
    return ids;
  } catch {
    return [];
  }
}

export function loadRevealed(allowed: ReadonlySet<string>): AwardId[] {
  return readIds(REVEALED, allowed);
}

export function loadCabinet(allowed: ReadonlySet<string>): AwardId[] {
  return readIds(CABINET, allowed);
}

export function loadSound(): boolean {
  return localStorage.getItem(SOUND) === "1";
}

export function saveIds(kind: "revealed" | "cabinet", ids: readonly AwardId[]): void {
  localStorage.setItem(kind === "revealed" ? REVEALED : CABINET, JSON.stringify(ids));
}

export function saveSound(on: boolean): void {
  localStorage.setItem(SOUND, on ? "1" : "0");
}

export function loadIndex(length: number): number {
  const raw = sessionStorage.getItem(INDEX);
  const index = raw ? Number(raw) : 0;
  if (!Number.isInteger(index) || index < 0 || index >= length) return 0;
  return index;
}

export function saveIndex(index: number): void {
  sessionStorage.setItem(INDEX, String(index));
}
