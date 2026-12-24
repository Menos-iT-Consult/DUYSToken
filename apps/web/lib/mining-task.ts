import { ApiError } from "@/lib/api";

export function normalizeMiningTaskUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new ApiError(400, "A valid HTTPS task link is required", "invalid_task_url");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new ApiError(400, "Task links must use HTTPS and cannot include credentials", "invalid_task_url");
  }
  if (url.href.length > 2048) {
    throw new ApiError(400, "Task links must be 2048 characters or fewer", "invalid_task_url");
  }
  return url.href;
}
