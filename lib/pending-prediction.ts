import AsyncStorage from "@react-native-async-storage/async-storage";
import { PENDING_PREDICTION_KEY, SEASON_YEAR, TEAM_COUNT } from "@/lib/constants";

export type PendingPredictionV1 = {
  version: 1;
  seasonYear: number;
  slot: number;
  tiebreaker_guess: number;
  entries: {
    team_id: string;
    predicted_position: number;
    predicted_gd: number;
  }[];
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function parsePendingPrediction(raw: string | null): PendingPredictionV1 | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!isRecord(v) || v.version !== 1) return null;
    if (typeof v.seasonYear !== "number" || v.seasonYear !== SEASON_YEAR) return null;
    if (typeof v.slot !== "number" || ![1, 2, 3].includes(v.slot)) return null;
    if (typeof v.tiebreaker_guess !== "number" || !Number.isFinite(v.tiebreaker_guess)) return null;
    if (!Array.isArray(v.entries) || v.entries.length !== TEAM_COUNT) return null;
    for (const e of v.entries) {
      if (!isRecord(e)) return null;
      if (typeof e.team_id !== "string") return null;
      if (typeof e.predicted_position !== "number") return null;
      if (typeof e.predicted_gd !== "number" || !Number.isFinite(e.predicted_gd)) return null;
    }
    return v as PendingPredictionV1;
  } catch {
    return null;
  }
}

export async function readPendingPrediction(): Promise<PendingPredictionV1 | null> {
  const raw = await AsyncStorage.getItem(PENDING_PREDICTION_KEY);
  return parsePendingPrediction(raw);
}

export async function hasPendingPrediction(): Promise<boolean> {
  return (await readPendingPrediction()) !== null;
}

export async function savePendingPrediction(payload: PendingPredictionV1): Promise<void> {
  await AsyncStorage.setItem(PENDING_PREDICTION_KEY, JSON.stringify(payload));
}

export async function clearPendingPrediction(): Promise<void> {
  await AsyncStorage.removeItem(PENDING_PREDICTION_KEY);
}

export function applyPendingOrderToBoard<T extends { id: string; predicted_gd: number | "" }>(
  base: T[],
  pending: PendingPredictionV1
): T[] {
  if (base.length !== TEAM_COUNT) return base;
  const byId = new Map(base.map((t) => [t.id, { ...t }]));
  const sorted = [...pending.entries].sort((a, b) => a.predicted_position - b.predicted_position);
  const out: T[] = [];
  for (const e of sorted) {
    const t = byId.get(e.team_id);
    if (!t) return base;
    out.push({ ...t, predicted_gd: e.predicted_gd });
  }
  return out.length === TEAM_COUNT ? out : base;
}
