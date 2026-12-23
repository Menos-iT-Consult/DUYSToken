import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string
  ) {
    super(message);
  }
}

export function jsonError(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status }
    );
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error.code === "P2034" || error.code === "P2002")
  ) {
    return Response.json(
      { error: { code: "transaction_conflict", message: "The request conflicted with another update; retry safely" } },
      { status: 409 }
    );
  }
  if (error instanceof ZodError) {
    return Response.json(
      { error: { code: "invalid_request", message: "Request validation failed", details: error.issues } },
      { status: 400 }
    );
  }
  console.error("API request failed", error);
  return Response.json(
    { error: { code: "internal_error", message: "An unexpected error occurred" } },
    { status: 500 }
  );
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "A valid JSON request body is required", "invalid_json");
  }
}

export function requiredConfigValue<T>(
  config: Record<string, unknown>,
  key: string,
  validate: (value: unknown) => value is T
): T {
  const value = config[key];
  if (!validate(value)) {
    throw new ApiError(503, `System configuration '${key}' is unavailable`, "configuration_unavailable");
  }
  return value;
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export function getApplicationOrigin(): string {
  const configuredUrl = process.env.APP_BASE_URL;
  if (!configuredUrl) {
    throw new ApiError(503, "Application URL is not configured", "application_url_unavailable");
  }
  try {
    const url = new URL(configuredUrl);
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      throw new Error("Production origin must use HTTPS");
    }
    return url.origin;
  } catch {
    throw new ApiError(503, "Application URL is invalid", "application_url_unavailable");
  }
}
