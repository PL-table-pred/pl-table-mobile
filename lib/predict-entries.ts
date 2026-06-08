import { TEAM_COUNT } from "@/lib/constants";
import type { BoardTeam } from "@/lib/types";

export function validateBoardGoalDifference(teams: { predicted_gd: number | "" }[]): string | null {
  const missing = teams.filter((t) => t.predicted_gd === "").length;
  if (missing > 0) {
    return `Enter goal difference for all ${teams.length} teams (${missing} missing)`;
  }
  return null;
}

export function boardTeamsToEntryPayload(
  teams: BoardTeam[]
): { team_id: string; predicted_position: number; predicted_gd: number }[] {
  const gdError = validateBoardGoalDifference(teams);
  if (gdError) throw new Error(gdError);
  return teams.map((t, i) => ({
    team_id: t.id,
    predicted_position: i + 1,
    predicted_gd: t.predicted_gd as number,
  }));
}

export function teamsToBoard(teams: import("@/lib/types").Team[]): import("@/lib/types").BoardTeam[] {
  return teams.map((t) => ({ ...t, predicted_gd: "" }));
}

export function validateAge18(dateOfBirth: string): string | null {
  const dob = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(dob.getTime()) || dob >= today) {
    return "Please enter a valid date of birth.";
  }
  const cutoff = new Date(today);
  cutoff.setFullYear(cutoff.getFullYear() - 18);
  if (dob > cutoff) {
    return "You must be 18 or older to register.";
  }
  return null;
}

export function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function isSideMarketsDateUnlocked(unlockAt: string | null): boolean {
  if (!unlockAt) return true;
  return new Date() >= new Date(unlockAt);
}
