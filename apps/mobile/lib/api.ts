import {
  kycSubmissionSchema,
  onboardingSchema
} from "@duys/shared";

export type OnboardingInput = ReturnType<typeof onboardingSchema.parse>;
export type KycSubmissionInput = ReturnType<typeof kycSubmissionSchema.parse>;
export type ApiRecord = Record<string, unknown>;

export class ApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!apiBaseUrl) {
    throw new ApiError("Server connection is not configured. Set EXPO_PUBLIC_API_URL to the DUYS API origin.");
  }

  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    headers.set("Accept", "application/json");
    if (init?.body) headers.set("Content-Type", "application/json");
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers
    });
  } catch {
    throw new ApiError("Could not reach the DUYS server. Check your connection and try again.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(payload) && typeof payload.error === "string"
      ? payload.error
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

export const api = {
  health: () => request<ApiRecord>("/api/health"),
  onboard: (input: OnboardingInput) =>
    post<ApiRecord>("/api/onboarding", onboardingSchema.parse(input)),
  dashboard: () => request<ApiRecord>("/api/mining/session"),
  startSession: () => post<ApiRecord>("/api/mining/start", {}),
  stopSession: () => post<ApiRecord>("/api/mining/stop", {}),
  ads: () => request<ApiRecord>("/api/ads"),
  leaderboards: () => request<ApiRecord>("/api/leaderboards"),
  referrals: () => request<ApiRecord>("/api/referrals"),
  profile: () => request<ApiRecord>("/api/profile"),
  submitKyc: (input: KycSubmissionInput) =>
    post<ApiRecord>("/api/kyc", kycSubmissionSchema.parse(input))
};
