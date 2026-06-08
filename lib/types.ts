export type KycStatus = "none" | "pending" | "verified" | "rejected";

export interface Team {
  id: string;
  name: string;
  short_code: string;
  badge_color: string;
  badge_logo_url?: string | null;
  season_year: number;
  promoted: boolean;
}

export interface Profile {
  id: string;
  display_name: string | null;
  email: string | null;
  nationality: string | null;
  favourite_team: string | null;
  role: "user" | "admin";
  kyc_status: KycStatus;
  kyc_requested_at?: string | null;
  kyc_submitted_at?: string | null;
  kyc_reviewed_at?: string | null;
  kyc_rejection_reason?: string | null;
  marketing_opt_in: boolean;
  marketing_opt_in_at: string | null;
  bank_details_enabled_at?: string | null;
  flagged: boolean;
  created_at: string;
}

export interface BoardTeam extends Team {
  predicted_gd: number | "";
}

export interface PredictBootstrap {
  teams: Team[];
  teamsLocked: boolean;
  predictionsClosed: boolean;
  paidSlotsEnabled: boolean;
  predictionLockAt: string | null;
  sideMarketsUnlockAt: string | null;
  sideMarketsEnabled: boolean;
  transferOfSeasonEnabled: boolean;
  playerOfSeasonEnabled: boolean;
  youngPlayerOfYearEnabled: boolean;
  managerOfYearEnabled: boolean;
  firstSackedManagerEnabled: boolean;
}

export interface LeaderboardRow {
  rank: number;
  displayName: string;
  userId: string;
  score: number | null;
  tiebreakerGuess?: number | null;
  predictionId?: string;
  revealId?: string;
}

export interface MeResponse {
  user: { id: string; email: string | null } | null;
  profile: Profile | null;
  isAdmin: boolean;
}

export interface League {
  id: string;
  name: string;
  invite_code: string;
}

export interface SupportMessage {
  id: string;
  thread_id: string;
  sender_id: string;
  sender_role: "user" | "admin";
  body: string;
  created_at: string;
  image_url?: string | null;
}

export interface ReferralsResponse {
  referralCode: string;
  inviteUrl: string;
  referred: { userId: string; displayName: string; joinedAt: string }[];
}

export interface KycStatusResponse {
  status: KycStatus;
  label: string;
  canUpload: boolean;
  hasSelfie: boolean;
  hasIdNote: boolean;
  readyForReview: boolean;
  rejectionReason?: string | null;
}

export interface BankDetailsResponse {
  enabled: boolean;
  canEdit: boolean;
  submittedAt: string | null;
  accountHolder: string | null;
  bankName: string | null;
  ibanMasked: string | null;
  bic: string | null;
  country: string | null;
}
