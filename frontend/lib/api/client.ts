const DEFAULT_API_BASE_URL = "http://localhost:5068";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  return (configured && configured.length > 0 ? configured : DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly payload: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  token?: string | null;
  body?: unknown;
  signal?: AbortSignal;
  responseType?: "json" | "text";
  accept?: string;
}

interface ProblemPayload {
  title?: string;
  detail?: string;
  message?: string;
  errors?: Record<string, string[]>;
}

function extractProblemMessage(payload: ProblemPayload, fallback: string): string {
  if (typeof payload.detail === "string" && payload.detail.trim()) return payload.detail;
  if (typeof payload.message === "string" && payload.message.trim()) return payload.message;
  if (typeof payload.title === "string" && payload.title.trim()) return payload.title;
  if (payload.errors && typeof payload.errors === "object") {
    const first = Object.values(payload.errors).flat().find((entry) => typeof entry === "string" && entry.trim());
    if (first) return first;
  }
  return fallback;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", token, body, signal, responseType = "json", accept } = options;
  const headers: Record<string, string> = {
    Accept: accept ?? (responseType === "text" ? "text/plain" : "application/json"),
  };

  if (token) headers.Authorization = `Bearer ${token}`;

  let serializedBody: string | undefined;
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    serializedBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers,
      body: serializedBody,
      signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError(
      "Unable to reach the API server. Make sure the backend is running and NEXT_PUBLIC_API_BASE_URL points to it.",
      0
    );
  }

  const rawText = await response.text();

  if (!response.ok) {
    let message = rawText.trim();
    let payload: unknown = rawText || undefined;

    if (rawText) {
      try {
        const parsed = JSON.parse(rawText) as ProblemPayload;
        payload = parsed;
        message = extractProblemMessage(parsed, message);
      } catch {
        // Plain-text error body from the Module 5 controllers.
      }
    }

    if (!message) message = `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status, payload);
  }

  if (responseType === "text") return rawText as T;
  if (!rawText) return undefined as T;

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new ApiError("The API returned an unexpected response format.", response.status, rawText);
  }
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorStatus(error: unknown): number | null {
  return error instanceof ApiError ? error.status : null;
}

export function getApiErrorHint(status: number | null): string | null {
  switch (status) {
    case 0:
      return "Confirm the ASP.NET Core API is running at the URL configured in NEXT_PUBLIC_API_BASE_URL.";
    case 401:
      return "The Clerk session token was missing or rejected. Sign in again, and verify the API authentication configuration.";
    case 403:
      return "This account is authenticated but not authorised. A Clerk account must match an active row in dbo.Users (and dbo.PoliceOfficers for officers), and the API may need authentication configured.";
    case 404:
      return "The requested record was not found, or the endpoint is unavailable in the running backend.";
    case 500:
      return "The API reported an internal error. Check the SQL Server connection string, database views, and stored procedures required by the backend.";
    default:
      return null;
  }
}
