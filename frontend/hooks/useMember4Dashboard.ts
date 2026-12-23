"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  fetchCharts,
  fetchComplaintTimeline,
  fetchDashboardSections,
  fetchMyHistory,
  fetchOverallKpis,
  fetchStationKpis,
  fetchSummaryCards,
  Member4ApiError,
} from "@/lib/api/member4";
import type {
  ChartDataDto,
  ComplaintTimelineDto,
  DashboardSectionsResponseDto,
  DashboardSummaryCardDto,
  HistoryItemDto,
  StationKpiDto,
} from "@/types/member4";

export interface DashboardDataState {
  isLoading: boolean;
  isSignedIn: boolean;
  error: string | null;
  errorStatus: number | null;
  profile: DashboardSectionsResponseDto | null;
  summaryCards: DashboardSummaryCardDto[];
  charts: ChartDataDto[];
  history: HistoryItemDto[];
  stationKpi: StationKpiDto | null;
  overallKpi: StationKpiDto | null;
  reload: () => void;
}

interface DashboardFetchResult {
  settledTick: number;
  error: string | null;
  errorStatus: number | null;
  profile: DashboardSectionsResponseDto | null;
  summaryCards: DashboardSummaryCardDto[];
  charts: ChartDataDto[];
  history: HistoryItemDto[];
  stationKpi: StationKpiDto | null;
  overallKpi: StationKpiDto | null;
}

const INITIAL_DASHBOARD_RESULT: DashboardFetchResult = {
  settledTick: -1,
  error: null,
  errorStatus: null,
  profile: null,
  summaryCards: [],
  charts: [],
  history: [],
  stationKpi: null,
  overallKpi: null,
};

export function useMember4Dashboard(): DashboardDataState {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [reloadTick, setReloadTick] = useState(0);
  const [result, setResult] = useState<DashboardFetchResult>(INITIAL_DASHBOARD_RESULT);

  const reload = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      return;
    }

    const controller = new AbortController();

    async function load() {
      try {
        const token = await getToken();
        if (!token) {
          throw new Member4ApiError("No active Clerk session token available.", 401);
        }

        const [sectionsRes, cardsRes, chartsRes, historyRes] = await Promise.all([
          fetchDashboardSections(token, controller.signal),
          fetchSummaryCards(token, controller.signal),
          fetchCharts(token, controller.signal),
          fetchMyHistory(token, controller.signal),
        ]);

        let stationRes: StationKpiDto | null = null;
        let overallRes: StationKpiDto | null = null;

        if (sectionsRes.role === "PoliceOfficer") {
          [stationRes, overallRes] = await Promise.all([
            fetchStationKpis(token, controller.signal).catch(() => null),
            fetchOverallKpis(token, controller.signal).catch(() => null),
          ]);
        }

        if (!controller.signal.aborted) {
          setResult({
            settledTick: reloadTick,
            error: null,
            errorStatus: null,
            profile: sectionsRes,
            summaryCards: cardsRes,
            charts: chartsRes,
            history: historyRes,
            stationKpi: stationRes,
            overallKpi: overallRes,
          });
        }
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setResult({
          ...INITIAL_DASHBOARD_RESULT,
          settledTick: reloadTick,
          error:
            err instanceof Member4ApiError || err instanceof Error
              ? err.message
              : "Failed to load dashboard data.",
          errorStatus: err instanceof Member4ApiError ? err.status : null,
        });
      }
    }

    void load();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken, reloadTick]);

  const signedIn = Boolean(isSignedIn);
  const isFetching = isLoaded && signedIn && result.settledTick !== reloadTick;

  return {
    isLoading: !isLoaded || isFetching,
    isSignedIn: signedIn,
    error: signedIn ? result.error : null,
    errorStatus: signedIn ? result.errorStatus : null,
    profile: signedIn ? result.profile : null,
    summaryCards: signedIn ? result.summaryCards : [],
    charts: signedIn ? result.charts : [],
    history: signedIn ? result.history : [],
    stationKpi: signedIn ? result.stationKpi : null,
    overallKpi: signedIn ? result.overallKpi : null,
    reload,
  };
}

export interface TimelineDataState {
  isLoading: boolean;
  isSignedIn: boolean;
  error: string | null;
  errorStatus: number | null;
  timeline: ComplaintTimelineDto | null;
}

interface TimelineFetchResult {
  settledComplaintId: number | null;
  error: string | null;
  errorStatus: number | null;
  timeline: ComplaintTimelineDto | null;
}

export function useComplaintTimeline(complaintId: number): TimelineDataState {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [result, setResult] = useState<TimelineFetchResult>({
    settledComplaintId: null,
    error: null,
    errorStatus: null,
    timeline: null,
  });

  const isValidId = Number.isInteger(complaintId) && complaintId > 0;

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !isValidId) {
      return;
    }

    const controller = new AbortController();

    async function load() {
      try {
        const token = await getToken();
        if (!token) {
          throw new Member4ApiError("No active Clerk session token available.", 401);
        }

        const data = await fetchComplaintTimeline(complaintId, token, controller.signal);
        if (!controller.signal.aborted) {
          setResult({
            settledComplaintId: complaintId,
            error: null,
            errorStatus: null,
            timeline: data,
          });
        }
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setResult({
          settledComplaintId: complaintId,
          error:
            err instanceof Member4ApiError || err instanceof Error
              ? err.message
              : "Failed to load complaint timeline.",
          errorStatus: err instanceof Member4ApiError ? err.status : null,
          timeline: null,
        });
      }
    }

    void load();
    return () => controller.abort();
  }, [complaintId, isValidId, isLoaded, isSignedIn, getToken]);

  const signedIn = Boolean(isSignedIn);

  if (!isLoaded) {
    return {
      isLoading: true,
      isSignedIn: signedIn,
      error: null,
      errorStatus: null,
      timeline: null,
    };
  }

  if (!signedIn) {
    return {
      isLoading: false,
      isSignedIn: false,
      error: null,
      errorStatus: null,
      timeline: null,
    };
  }

  if (!isValidId) {
    return {
      isLoading: false,
      isSignedIn: true,
      error: "Invalid complaint ID.",
      errorStatus: 400,
      timeline: null,
    };
  }

  const isFetching = result.settledComplaintId !== complaintId;

  return {
    isLoading: isFetching,
    isSignedIn: true,
    error: isFetching ? null : result.error,
    errorStatus: isFetching ? null : result.errorStatus,
    timeline: isFetching ? null : result.timeline,
  };
}
