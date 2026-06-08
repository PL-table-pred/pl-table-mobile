import { API_BASE_URL } from "@/lib/constants";
import { getAccessToken } from "@/lib/supabase";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function apiGet<T>(path: string): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE_URL}${path}`, { headers, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const headers = await authHeaders();
  headers["Content-Type"] = "application/json";
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const headers = await authHeaders();
  headers["Content-Type"] = "application/json";
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export async function apiPostForm<T>(path: string, form: FormData): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export async function ensureProfile(body: {
  nationality?: string;
  favourite_team?: string;
  referralCode?: string | null;
  marketingOptIn?: boolean;
  acceptedLegal?: boolean;
  dateOfBirth?: string;
}): Promise<void> {
  await apiPost("/api/profile/ensure", body);
}

export async function logSession(source: "login" | "register" = "login"): Promise<void> {
  try {
    await apiPost("/api/auth/log-session", { source });
  } catch {
    // non-blocking
  }
}

export async function syncProfile(source: "register" | "sync" = "sync"): Promise<void> {
  try {
    await apiPost("/api/profile/sync", { source });
  } catch {
    // non-blocking
  }
}

export async function submitPendingPrediction(body: {
  slot: number;
  tiebreaker_guess: number;
  entries: { team_id: string; predicted_position: number; predicted_gd: number }[];
}): Promise<void> {
  await apiPost("/api/submit-prediction", body);
}
