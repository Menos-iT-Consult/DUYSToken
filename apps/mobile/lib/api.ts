import { onboardingSchema } from "@duys/shared";
import * as SecureStore from "expo-secure-store";

export type OnboardingInput = ReturnType<typeof onboardingSchema.parse>;
export type ApiRecord = Record<string, unknown>;

export class ApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const SESSION_TOKEN_KEY = "duys_session_token";
const START_IDEMPOTENCY_KEY = "duys_start_idempotency_key";
const CLAIM_IDEMPOTENCY_KEY = "duys_claim_idempotency_key";

async function getIdempotencyKey(storageKey: string) {
  const existing = await SecureStore.getItemAsync(storageKey);
  if (existing) return existing;
  const created = `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await SecureStore.setItemAsync(storageKey, created);
  return created;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!apiBaseUrl) {
    throw new ApiError("Server connection is not configured. Set EXPO_PUBLIC_API_URL to the DUYS API origin.");
  }

  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    headers.set("Accept", "application/json");
    if (init?.body) headers.set("Content-Type", "application/json");
    const token = await SecureStore.getItemAsync(SESSION_TOKEN_KEY);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers
    });
  } catch {
    throw new ApiError("Could not reach the DUYS server. Check your connection and try again.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = isRecord(payload) ? payload.error : null;
    const message = isRecord(error) && typeof error.message === "string"
      ? error.message
      : `The server request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function post<T>(path: string, body: unknown) {
  return request<T>(path, { method: "POST", body: JSON.stringify(body) });
}

async function authenticate(path: string, body: unknown) {
  const result = await request<ApiRecord>(path, {
    method: "POST",
    headers: { "x-duys-client": "mobile" },
    body: JSON.stringify(body)
  });
  if (typeof result.sessionToken !== "string") {
    throw new ApiError("The server did not return a mobile session.");
  }
  await SecureStore.setItemAsync(SESSION_TOKEN_KEY, result.sessionToken);
  return result;
}

export const api = {
  health: () => request<ApiRecord>("/api/health"),
  currentUser: () => request<ApiRecord>("/api/auth/me"),
  signup: (email: string, password: string, username: string) =>
    authenticate("/api/auth/signup", { email, password, username }),
  login: (email: string, password: string) =>
    authenticate("/api/auth/login", { email, password }),
  googleSignIn: (idToken: string) => authenticate("/api/auth/google", { idToken }),
  signOut: () => SecureStore.deleteItemAsync(SESSION_TOKEN_KEY),
  onboard: (input: OnboardingInput) =>
    post<ApiRecord>("/api/onboarding", onboardingSchema.parse(input)),
  dashboard: () => request<ApiRecord>("/api/mining/session"),
  startSession: async () => {
    let idempotencyKey = await getIdempotencyKey(START_IDEMPOTENCY_KEY);
    let result = await post<ApiRecord>("/api/mining/start", { idempotencyKey });
    if (result.completed === true) {
      await SecureStore.deleteItemAsync(START_IDEMPOTENCY_KEY);
      idempotencyKey = await getIdempotencyKey(START_IDEMPOTENCY_KEY);
      result = await post<ApiRecord>("/api/mining/start", { idempotencyKey });
    }
    return result;
  },
  claimSession: async (restart = false) => {
    const result = await post<ApiRecord>("/api/mining/claim", {
      idempotencyKey: await getIdempotencyKey(CLAIM_IDEMPOTENCY_KEY),
      restart
    });
    await Promise.all([
      SecureStore.deleteItemAsync(START_IDEMPOTENCY_KEY),
      SecureStore.deleteItemAsync(CLAIM_IDEMPOTENCY_KEY)
    ]);
    return result;
  },
  submitWallet: (walletAddress: string) =>
    post<ApiRecord>("/api/wallet/challenge", { walletAddress }),
  tasks: () => request<ApiRecord>("/api/mining/tasks"),
  completeTask: (taskId: string, verificationUrl: string) =>
    post<ApiRecord>("/api/mining/tasks/complete", { taskId, verificationUrl }),
  leaderboards: () => request<ApiRecord>("/api/leaderboards"),
  referrals: () => request<ApiRecord>("/api/referrals"),
  profile: () => request<ApiRecord>("/api/auth/me")
};
