export const APP_NAME = "TableLock";
export const APP_TAGLINE = "Predict the 2026/27 Premier League table";
export const SEASON_YEAR = 2027;
export const TEAM_COUNT = 20;

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "https://pl-table-predict.vercel.app";

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const PENDING_PREDICTION_KEY = "tablelock_pending_prediction_v1";
export const REFERRAL_STORAGE_KEY = "tablelock_referral_code";
