"use client";

import { useQuery } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import { fetchMe } from "@/lib/api/account";
import { getErrorMessage } from "@/lib/api/client";
import {
  fetchCharts,
  fetchComplaintTimeline,
  fetchDashboardSections,
  fetchMyHistory,
  fetchOverallKpis,
  fetchStationKpis,
  fetchSummaryCards,
} from "@/lib/api/member4";
import type {
  ChartDataDto,
  ComplaintTimelineDto,
  DashboardSectionsResponseDto,
  DashboardSummaryCardDto,
  HistoryItemDto,
  StationKpiDto,
} from "@/types/member4";

export interface DashboardAnalytics {
  profile: DashboardSectionsResponseDto;
  summaryCards: DashboardSummaryCardDto[];
  charts: ChartDataDto[];
  history: HistoryItemDto[];
  stationKpi: StationKpiDto | null;
  overallKpi: StationKpiDto | null;
  kpiError: string | null;
}

export function useDashboardAnalytics() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<DashboardAnalytics>({
    queryKey: ["member4", "dashboard"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => {
      const token = await getAuthToken();

      // GET /api/me provisions a Complainant row for a first-time Clerk account, so it
      // has to run before the role-scoped dashboard endpoints resolve dbo.Users.
      await fetchMe(token, signal);

      const profile = await fetchDashboardSections(token, signal);
      const [summaryCards, charts, history] = await Promise.all([
        fetchSummaryCards(token, signal),
        fetchCharts(token, signal),
        fetchMyHistory(token, signal),
      ]);

      let stationKpi: StationKpiDto | null = null;
      let overallKpi: StationKpiDto | null = null;
      let kpiError: string | null = null;

      if (profile.role === "PoliceOfficer") {
        const [stationResult, overallResult] = await Promise.allSettled([
          fetchStationKpis(token, signal),
          fetchOverallKpis(token, signal),
        ]);
        if (stationResult.status === "fulfilled") {
          stationKpi = stationResult.value;
        } else if (!signal.aborted) {
          kpiError = getErrorMessage(stationResult.reason, "Station KPIs could not be loaded.");
        }
        if (overallResult.status === "fulfilled") {
          overallKpi = overallResult.value;
        } else if (!signal.aborted) {
          kpiError ??= getErrorMessage(overallResult.reason, "Overall KPIs could not be loaded.");
        }
      }

      return { profile, summaryCards, charts, history, stationKpi, overallKpi, kpiError };
    },
  });
}

export function useMyHistory() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<HistoryItemDto[]>({
    queryKey: ["member4", "history"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => fetchMyHistory(await getAuthToken(), signal),
  });
}

export function useComplaintTimeline(complaintId: number) {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();
  const validId = Number.isInteger(complaintId) && complaintId > 0;

  return useQuery<ComplaintTimelineDto>({
    queryKey: ["member4", "timeline", complaintId],
    enabled: isLoaded && isSignedIn && validId,
    retry: false,
    queryFn: async ({ signal }) =>
      fetchComplaintTimeline(complaintId, await getAuthToken(), signal),
  });
}

export function useAuthState() {
  const { isLoaded, isSignedIn } = useClerkToken();
  return { isLoaded, isSignedIn };
}
