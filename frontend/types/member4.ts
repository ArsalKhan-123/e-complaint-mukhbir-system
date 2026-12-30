export interface DashboardSectionDto {
  key: string;
  title: string;
  description: string;
  route: string;
}

export interface DashboardSectionsResponseDto {
  userId: number;
  fullName: string;
  role: "Complainant" | "Mukhbir" | "PoliceOfficer" | string;
  areaId: number | null;
  stationName: string | null;
  badgeNumber: string | null;
  sections: DashboardSectionDto[];
}

export interface DashboardSummaryCardDto {
  key: string;
  label: string;
  value: string;
  unit: string | null;
  subtitle: string | null;
}

export interface ChartSeriesDto {
  name: string;
  values: number[];
}

export interface ChartDataDto {
  chartKey: string;
  title: string;
  chartType: "bar" | "donut" | string;
  labels: string[];
  series: ChartSeriesDto[];
}

export interface EvidenceItemDto {
  evidenceId: number;
  filePath: string;
  fileType: string | null;
  uploadedAt: string;
}

export interface HistoryItemDto {
  complaintId: number;
  complainantId: number;
  complainantName: string;
  areaId: number;
  areaName: string;
  stationName: string;
  categoryName: string;
  severityLevel: string;
  incidentDateTime: string;
  landmark: string | null;
  complaintStatus: string;
  derivedLifecycleStatus: string;
  complaintCreatedAt: string;
  firId: number | null;
  firNumber: string | null;
  stationInstruction: string | null;
  firRegisteredAt: string | null;
  notificationId: number | null;
  mukhbirUserId: number | null;
  mukhbirName: string | null;
  mukhbirResponseStatus: string | null;
  mukhbirRemarks: string | null;
  mukhbirRespondedAt: string | null;
  notificationCreatedAt: string | null;
  scheduleId: number | null;
  assignedOfficerId: number | null;
  officerName: string | null;
  badgeNumber: string | null;
  officerRank: string | null;
  scheduledDateTime: string | null;
  scheduleType: string | null;
  caseStatus: string | null;
  nextReminderAt: string | null;
  reminderCount: number | null;
  reminderStatus: string | null;
  evidenceFiles: EvidenceItemDto[];
}

export interface TimelineEventDto {
  timestamp: string;
  eventType: string;
  title: string;
  description: string;
  actorName: string | null;
  actorRole: string | null;
  statusBadge: string;
  relatedId: number | null;
  filePath: string | null;
}

export interface ComplaintTimelineDto {
  complaintId: number;
  complainantId: number;
  complainantName: string;
  areaId: number;
  areaName: string;
  stationName: string;
  categoryName: string;
  severityLevel: string;
  incidentDateTime: string;
  landmark: string | null;
  chatSummary: string | null;
  complaintStatus: string;
  derivedLifecycleStatus: string;
  complaintCreatedAt: string;
  firId: number | null;
  firNumber: string | null;
  firRegisteredAt: string | null;
  assignedOfficerName: string | null;
  assignedOfficerBadge: string | null;
  evidence: EvidenceItemDto[];
  events: TimelineEventDto[];
}

export interface StationKpiDto {
  isOverall: boolean;
  stationName: string;
  totalComplaints: number;
  verifiedFirCount: number;
  verifiedFirRatePercent: number;
  falseReportCount: number;
  falseReportRejectionRatePercent: number;
  avgMukhbirResponseMinutes: number;
  avgMukhbirResponseHours: number;
  totalScheduledCases: number;
  pendingCasesCount: number;
  completedCasesCount: number;
  caseCompletionRatePercent: number;
}

export interface ApiProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
}
