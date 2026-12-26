import { apiRequest } from "@/lib/api/client";
import type {
  ChartDataDto,
  ComplaintTimelineDto,
  DashboardSectionsResponseDto,
  DashboardSummaryCardDto,
  HistoryItemDto,
  StationKpiDto,
} from "@/types/member4";

export function fetchDashboardSections(
  token: string,
  signal?: AbortSignal
): Promise<DashboardSectionsResponseDto> {
  return apiRequest<DashboardSectionsResponseDto>("/api/dashboard/sections", { token, signal });
}

export function fetchSummaryCards(
  token: string,
  signal?: AbortSignal
): Promise<DashboardSummaryCardDto[]> {
  return apiRequest<DashboardSummaryCardDto[]>("/api/dashboard/summary-cards", { token, signal });
}

export function fetchCharts(token: string, signal?: AbortSignal): Promise<ChartDataDto[]> {
  return apiRequest<ChartDataDto[]>("/api/dashboard/charts", { token, signal });
}

export function fetchMyHistory(token: string, signal?: AbortSignal): Promise<HistoryItemDto[]> {
  return apiRequest<HistoryItemDto[]>("/api/history", { token, signal });
}

export function fetchComplaintTimeline(
  complaintId: number,
  token: string,
  signal?: AbortSignal
): Promise<ComplaintTimelineDto> {
  return apiRequest<ComplaintTimelineDto>(
    `/api/history/complaints/${encodeURIComponent(String(complaintId))}/timeline`,
    { token, signal }
  );
}

export function fetchStationKpis(token: string, signal?: AbortSignal): Promise<StationKpiDto> {
  return apiRequest<StationKpiDto>("/api/kpis/station", { token, signal });
}

export function fetchOverallKpis(token: string, signal?: AbortSignal): Promise<StationKpiDto> {
  return apiRequest<StationKpiDto>("/api/kpis/overall", { token, signal });
}
