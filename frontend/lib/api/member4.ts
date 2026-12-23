import type {
  ApiProblemDetails,
  ChartDataDto,
  ComplaintTimelineDto,
  DashboardSectionsResponseDto,
  DashboardSummaryCardDto,
  HistoryItemDto,
  StationKpiDto,
} from "@/types/member4";

const DEFAULT_API_BASE_URL = "http://localhost:5068";

function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  return (configured && configured.length > 0 ? configured : DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export class Member4ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "Member4ApiError";
    this.status = status;
  }
}

async function getAuthorized<T>(
  path: string,
  token: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const problem = (await response.json()) as ApiProblemDetails;
      message = problem.detail || problem.title || message;
    } catch {
      // Non-JSON error body; keep status message.
    }
    throw new Member4ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export function fetchDashboardSections(
  token: string,
  signal?: AbortSignal
): Promise<DashboardSectionsResponseDto> {
  return getAuthorized<DashboardSectionsResponseDto>("/api/dashboard/sections", token, signal);
}

export function fetchSummaryCards(
  token: string,
  signal?: AbortSignal
): Promise<DashboardSummaryCardDto[]> {
  return getAuthorized<DashboardSummaryCardDto[]>("/api/dashboard/summary-cards", token, signal);
}

export function fetchCharts(
  token: string,
  signal?: AbortSignal
): Promise<ChartDataDto[]> {
  return getAuthorized<ChartDataDto[]>("/api/dashboard/charts", token, signal);
}

export function fetchMyHistory(
  token: string,
  signal?: AbortSignal
): Promise<HistoryItemDto[]> {
  return getAuthorized<HistoryItemDto[]>("/api/history", token, signal);
}

export function fetchComplaintTimeline(
  complaintId: number,
  token: string,
  signal?: AbortSignal
): Promise<ComplaintTimelineDto> {
  return getAuthorized<ComplaintTimelineDto>(
    `/api/history/complaints/${encodeURIComponent(String(complaintId))}/timeline`,
    token,
    signal
  );
}

export function fetchStationKpis(
  token: string,
  signal?: AbortSignal
): Promise<StationKpiDto> {
  return getAuthorized<StationKpiDto>("/api/kpis/station", token, signal);
}

export function fetchOverallKpis(
  token: string,
  signal?: AbortSignal
): Promise<StationKpiDto> {
  return getAuthorized<StationKpiDto>("/api/kpis/overall", token, signal);
}
