"use client";

import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ClipboardPenLine,
  FilePlus2,
  Filter,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ErrorState } from "@/components/shared/data-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { SeverityBadge, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAreas, useCategories, useMe } from "@/hooks/use-account";
import { useCreateComplaint } from "@/hooks/use-complaints";
import { getApiErrorHint, getErrorMessage, getErrorStatus } from "@/lib/api/client";
import { cn, formatDateTime, humanize } from "@/lib/utils";
import type {
  AreaLookupDto,
  CategoryLookupDto,
  ComplaintCreatedDto,
  UserProfileDto,
} from "@/types/account";

/** Mirrors the backend rule: incident time may be at most 5 minutes in the future. */
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

function parseLocalDateTime(value: string): number {
  const parsed = new Date(value);
  return parsed.getTime();
}

const complaintSchema = z.object({
  areaId: z.string().min(1, "Select the area where the incident happened."),
  categoryId: z.string().min(1, "Select the crime category that best fits the incident."),
  incidentDateTime: z
    .string()
    .min(1, "Pick the date and time of the incident.")
    .refine((value) => !Number.isNaN(parseLocalDateTime(value)), "Enter a valid date and time.")
    .refine(
      (value) =>
        Number.isNaN(parseLocalDateTime(value)) ||
        parseLocalDateTime(value) <= Date.now() + FUTURE_TOLERANCE_MS,
      "Incident date and time cannot be in the future."
    ),
  landmark: z
    .string()
    .trim()
    .max(255, "Landmark must be 255 characters or fewer."),
  chatSummary: z
    .string()
    .trim()
    .refine(
      (value) => value.length === 0 || value.length >= 10,
      "Summary must contain at least 10 characters, or be left blank."
    )
    .refine((value) => value.length <= 8000, "Summary must be 8,000 characters or fewer."),
});

type ComplaintFormValues = z.infer<typeof complaintSchema>;

function fieldErrorId(field: string) {
  return `complaint-${field}-error`;
}

function FileComplaintSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading complaint form">
      <div className="space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-[460px] max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Skeleton className="h-[560px] rounded-2xl" />
        <Skeleton className="h-[360px] rounded-2xl" />
      </div>
    </div>
  );
}

function CreatedResult({
  result,
  onReset,
}: {
  result: ComplaintCreatedDto;
  onReset: () => void;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-white/[0.06] bg-gradient-to-r from-emerald-500/[0.08] via-transparent to-transparent px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
            <CheckCircle2 className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
              Complaint filed
            </p>
            <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-zinc-50">
              Complaint #{result.complaintId} is now pending verification
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Saved at {formatDateTime(result.createdAt)} and routed for Mukhbir verification.
            </p>
          </div>
        </div>
      </div>

      <CardContent className="space-y-5 pt-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <DetailTile icon={Filter} label="Status">
            <StatusBadge status={result.status} />
          </DetailTile>
          <DetailTile icon={CalendarClock} label="Incident date &amp; time">
            {formatDateTime(result.incidentDateTime)}
          </DetailTile>
          <DetailTile icon={MapPin} label="Area">
            {result.areaName}
          </DetailTile>
          <DetailTile icon={Tag} label="Category">
            {result.categoryName}
          </DetailTile>
        </div>

        {result.assignedMukhbirUserId !== null ? (
          <div className="flex items-start gap-3 rounded-xl border border-sky-500/20 bg-sky-500/[0.055] px-3.5 py-3">
            <BellRing className="mt-0.5 size-4 shrink-0 text-sky-300" />
            <div className="min-w-0 text-xs leading-relaxed text-sky-100">
              <p className="font-medium text-sky-50">
                Assigned to {result.assignedMukhbirName ?? `Mukhbir #${result.assignedMukhbirUserId}`}
              </p>
              <p className="mt-0.5 text-sky-200/80">
                The least-loaded active Mukhbir in {result.areaName} received a pending verification
                alert
                {result.notificationId !== null
                  ? ` (notification #${result.notificationId}).`
                  : "."}
              </p>
            </div>
          </div>
        ) : (
          <Notice tone="warning" title="No Mukhbir assigned yet">
            No active Mukhbir is currently available in {result.areaName}, so the complaint was saved
            as {humanize(result.status)} without a verification notification. An administrator needs
            to add an active Mukhbir for this area.
          </Notice>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild>
            <Link href={`/complaints/${result.complaintId}`}>
              Open complaint timeline
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button type="button" variant="secondary" onClick={onReset}>
            <FilePlus2 className="size-4" />
            File another complaint
          </Button>
          <Button asChild variant="ghost">
            <Link href="/complaints">View all complaints</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DetailTile({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof MapPin;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-3">
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
        <Icon className="size-3.5" />
        <span>{label}</span>
      </div>
      <div className="mt-1.5 text-sm text-zinc-200">{children}</div>
    </div>
  );
}

function ComplaintForm({
  profile,
  areas,
  categories,
  onCreated,
}: {
  profile: UserProfileDto;
  areas: AreaLookupDto[];
  categories: CategoryLookupDto[];
  onCreated: (result: ComplaintCreatedDto) => void;
}) {
  const createComplaint = useCreateComplaint();
  const [serverError, setServerError] = useState<string | null>(null);

  const profileAreaId =
    profile.areaId !== null && areas.some((area) => area.areaId === profile.areaId)
      ? String(profile.areaId)
      : "";

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      areaId: profileAreaId,
      categoryId: "",
      incidentDateTime: "",
      landmark: "",
      chatSummary: "",
    },
  });

  const selectedAreaId = useWatch({ control, name: "areaId" });
  const selectedCategoryId = useWatch({ control, name: "categoryId" });
  const summaryValue = useWatch({ control, name: "chatSummary" });
  const landmarkValue = useWatch({ control, name: "landmark" });

  const selectedArea = areas.find((area) => String(area.areaId) === selectedAreaId) ?? null;
  const selectedCategory =
    categories.find((category) => String(category.categoryId) === selectedCategoryId) ?? null;

  const summaryLength = summaryValue?.trim().length ?? 0;
  const landmarkLength = landmarkValue?.trim().length ?? 0;

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const created = await createComplaint.mutateAsync({
        areaId: Number(values.areaId),
        categoryId: Number(values.categoryId),
        incidentDateTime: new Date(values.incidentDateTime).toISOString(),
        landmark: values.landmark.trim() === "" ? null : values.landmark.trim(),
        chatSummary: values.chatSummary.trim() === "" ? null : values.chatSummary.trim(),
      });
      toast.success(`Complaint #${created.complaintId} filed.`);
      onCreated(created);
    } catch (error) {
      setServerError(getErrorMessage(error, "The complaint could not be filed."));
    }
  });

  const isSubmitting = createComplaint.isPending;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardPenLine className="size-4 text-zinc-400" />
            Incident details
          </CardTitle>
          <CardDescription>
            Submitted to <code className="font-mono text-[11px]">POST /api/complaints</code>. The
            complaint is stored as <span className="text-zinc-200">Pending</span> and routed to the
            least-loaded active Mukhbir in the selected area.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="complaint-area">Area</Label>
                {areas.length === 0 ? (
                  <p className="rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2.5 text-xs text-amber-200">
                    No areas are seeded in the backend yet, so a complaint cannot be filed.
                  </p>
                ) : (
                  <Controller
                    control={control}
                    name="areaId"
                    render={({ field }) => (
                      <Select
                        value={field.value || undefined}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id="complaint-area"
                          aria-invalid={Boolean(errors.areaId)}
                          aria-describedby={
                            errors.areaId ? fieldErrorId("areaId") : "complaint-area-hint"
                          }
                        >
                          <SelectValue placeholder="Select the incident area" />
                        </SelectTrigger>
                        <SelectContent>
                          {areas.map((area) => (
                            <SelectItem key={area.areaId} value={String(area.areaId)}>
                              {area.areaName} — {area.stationName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
                {errors.areaId ? (
                  <p id={fieldErrorId("areaId")} role="alert" className="text-xs text-red-300">
                    {errors.areaId.message}
                  </p>
                ) : (
                  <p id="complaint-area-hint" className="text-[11px] leading-relaxed text-zinc-500">
                    {selectedArea
                      ? `${selectedArea.stationName}${selectedArea.stationAddress ? ` · ${selectedArea.stationAddress}` : ""}`
                      : "Defaults to the area on your profile."}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="complaint-category">Crime category</Label>
                {categories.length === 0 ? (
                  <p className="rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2.5 text-xs text-amber-200">
                    No crime categories are seeded in the backend yet.
                  </p>
                ) : (
                  <Controller
                    control={control}
                    name="categoryId"
                    render={({ field }) => (
                      <Select
                        value={field.value || undefined}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id="complaint-category"
                          aria-invalid={Boolean(errors.categoryId)}
                          aria-describedby={
                            errors.categoryId
                              ? fieldErrorId("categoryId")
                              : "complaint-category-hint"
                          }
                        >
                          <SelectValue placeholder="Select a crime category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem
                              key={category.categoryId}
                              value={String(category.categoryId)}
                            >
                              {category.categoryName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
                {errors.categoryId ? (
                  <p id={fieldErrorId("categoryId")} role="alert" className="text-xs text-red-300">
                    {errors.categoryId.message}
                  </p>
                ) : (
                  <p
                    id="complaint-category-hint"
                    className="flex items-center gap-2 text-[11px] leading-relaxed text-zinc-500"
                  >
                    {selectedCategory ? (
                      <>
                        <SeverityBadge severity={selectedCategory.severityLevel} />
                        Severity recorded with the category.
                      </>
                    ) : (
                      "Categories come from GET /api/categories."
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="complaint-incidentDateTime">Incident date &amp; time</Label>
              <Input
                id="complaint-incidentDateTime"
                type="datetime-local"
                aria-invalid={Boolean(errors.incidentDateTime)}
                aria-describedby={
                  errors.incidentDateTime
                    ? fieldErrorId("incidentDateTime")
                    : "complaint-incidentDateTime-hint"
                }
                disabled={isSubmitting}
                {...register("incidentDateTime")}
              />
              {errors.incidentDateTime ? (
                <p id={fieldErrorId("incidentDateTime")} role="alert" className="text-xs text-red-300">
                  {errors.incidentDateTime.message}
                </p>
              ) : (
                <p
                  id="complaint-incidentDateTime-hint"
                  className="text-[11px] leading-relaxed text-zinc-500"
                >
                  When the incident happened, in your local time. Converted to UTC before sending;
                  the API rejects times more than 5 minutes in the future.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="complaint-landmark">Nearest landmark (optional)</Label>
                <span className="text-[11px] tabular-nums text-zinc-500">
                  {landmarkLength}/255
                </span>
              </div>
              <Input
                id="complaint-landmark"
                placeholder="e.g. Near Main Market Gate, Model Town"
                autoComplete="off"
                aria-invalid={Boolean(errors.landmark)}
                aria-describedby={
                  errors.landmark ? fieldErrorId("landmark") : "complaint-landmark-hint"
                }
                disabled={isSubmitting}
                {...register("landmark")}
              />
              {errors.landmark ? (
                <p id={fieldErrorId("landmark")} role="alert" className="text-xs text-red-300">
                  {errors.landmark.message}
                </p>
              ) : (
                <p id="complaint-landmark-hint" className="text-[11px] leading-relaxed text-zinc-500">
                  Optional. Up to 255 characters. Leave blank if unknown.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="complaint-chatSummary">Complaint summary (optional)</Label>
                <span className="text-[11px] tabular-nums text-zinc-500">
                  {summaryLength > 0 ? `${summaryLength}/8000` : "0/8000"}
                </span>
              </div>
              <Textarea
                id="complaint-chatSummary"
                rows={6}
                placeholder="Describe what happened, who was involved and any details witnesses should know."
                aria-invalid={Boolean(errors.chatSummary)}
                aria-describedby={
                  errors.chatSummary ? fieldErrorId("chatSummary") : "complaint-chatSummary-hint"
                }
                disabled={isSubmitting}
                {...register("chatSummary")}
              />
              {errors.chatSummary ? (
                <p id={fieldErrorId("chatSummary")} role="alert" className="text-xs text-red-300">
                  {errors.chatSummary.message}
                </p>
              ) : (
                <p id="complaint-chatSummary-hint" className="text-[11px] leading-relaxed text-zinc-500">
                  If provided, the summary must contain at least 10 characters and at most 8,000.
                  Leave blank to submit without a written summary. The backend locks it after
                  verification.
                </p>
              )}
            </div>

            {serverError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/[0.07] px-3.5 py-3 text-xs leading-relaxed text-red-200"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" />
                <div>
                  <p className="font-medium text-red-100">Complaint was not filed</p>
                  <p className="mt-0.5 break-words">{serverError}</p>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                disabled={
                  isSubmitting || areas.length === 0 || categories.length === 0
                }
              >
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FilePlus2 className="size-4" />
                )}
                {isSubmitting ? "Filing complaint…" : "File complaint"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                onClick={() =>
                  reset({
                    areaId: profileAreaId,
                    categoryId: "",
                    incidentDateTime: "",
                    landmark: "",
                    chatSummary: "",
                  })
                }
              >
                Reset form
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-zinc-400" />
              What happens next
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5 text-sm leading-relaxed text-muted-foreground">
            <Step
              step="1"
              title="Saved as Pending"
              description="The complaint is inserted into dbo.Complaints under your user account and the selected area and category."
            />
            <Step
              step="2"
              title="Routed to a Mukhbir"
              description="The API picks the least-loaded active Mukhbir in that area and creates a pending dbo.MukhbirNotifications row."
            />
            <Step
              step="3"
              title="Mukhbir verification"
              description="A Mukhbir reviews the alert and either verifies it — which creates an FIR and schedules follow-up — or rejects it."
            />
            <Step
              step="4"
              title="Track it in history"
              description="Follow the complaint on its timeline page. Your complaint history lists every record visible to your role."
            />
          </CardContent>
        </Card>

        <Notice tone="neutral" title="Account details">
          Filing as <span className="font-medium text-zinc-100">{profile.fullName}</span>
          {profile.areaName ? ` · ${profile.areaName}` : " · no area on profile"}
          {!profile.cnic || !profile.phone ? (
            <>
              {" "}
              — your profile is missing a CNIC or phone number. You can add them on{" "}
              <Link href="/profile" className="text-[#c4b5fd] underline-offset-2 hover:underline">
                My profile
              </Link>
              .
            </>
          ) : (
            <>
              {" "}
              — update your details on{" "}
              <Link href="/profile" className="text-[#c4b5fd] underline-offset-2 hover:underline">
                My profile
              </Link>
              .
            </>
          )}
        </Notice>
      </div>
    </div>
  );
}

function Step({
  step,
  title,
  description,
}: {
  step: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-[#7c5cff]/30 bg-[#7c5cff]/10 text-[11px] font-semibold text-[#c4b5fd]">
        {step}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-zinc-100">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

export function FileComplaintView() {
  const me = useMe();
  const areas = useAreas();
  const categories = useCategories();

  const [created, setCreated] = useState<ComplaintCreatedDto | null>(null);
  const refreshing = me.isFetching || areas.isFetching || categories.isFetching;

  if (me.isLoading) return <FileComplaintSkeleton />;

  if (me.isError || !me.data) {
    const status = getErrorStatus(me.error);
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Complaints"
          title="File a complaint"
          description="Submit a new incident report for Mukhbir verification."
        />
        <ErrorState
          title="Could not load your profile"
          message={getErrorMessage(me.error, "The profile endpoint did not respond.")}
          hint={
            getApiErrorHint(status) ??
            "GET /api/me is called first so the API can provision a Complainant record for new Clerk accounts."
          }
          onRetry={() => void me.refetch()}
        />
      </div>
    );
  }

  const profile = me.data;
  const isComplainant = profile.role === "Complainant";
  const lookupsLoading = areas.isLoading || categories.isLoading;
  const lookupsError = areas.isError || categories.isError;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Complaints"
        title="File a complaint"
        description="Report an incident in your area. The complaint is stored in SQL Server, assigned to an area Mukhbir and tracked on its own timeline."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void me.refetch();
              void areas.refetch();
              void categories.refetch();
            }}
            disabled={refreshing}
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        }
      />

      {!isComplainant ? (
        <>
          <Notice tone="warning" title="Complainant accounts only">
            <code className="font-mono text-[11px]">POST /api/complaints</code> accepts requests
            only from <span className="font-medium text-zinc-100">Complainant</span> accounts. You
            are signed in as <span className="font-medium text-zinc-100">{humanize(profile.role)}</span>
            {profile.areaName ? ` (${profile.areaName})` : ""}. Use the Verification or Schedules
            screens for your operational work, or sign in with a complainant account to file a
            complaint.
          </Notice>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/dashboard">
                Go to dashboard
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/complaints">View complaints</Link>
            </Button>
          </div>
        </>
      ) : created ? (
        <CreatedResult result={created} onReset={() => setCreated(null)} />
      ) : lookupsLoading ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <Skeleton className="h-[560px] rounded-2xl" />
          <Skeleton className="h-[360px] rounded-2xl" />
        </div>
      ) : lookupsError ? (
        <ErrorState
          title="Could not load areas or categories"
          message={getErrorMessage(
            areas.error ?? categories.error,
            "The lookup endpoints did not respond."
          )}
          hint={getApiErrorHint(getErrorStatus(areas.error ?? categories.error))}
          onRetry={() => {
            void areas.refetch();
            void categories.refetch();
          }}
        />
      ) : (
        <>
          {!profile.cnic || !profile.phone || !profile.areaId ? (
            <Notice tone="info" title="Complete your profile">
              Adding your CNIC, phone number and area on{" "}
              <Link href="/profile" className="text-[#c4b5fd] underline-offset-2 hover:underline">
                My profile
              </Link>{" "}
              lets the police station contact you about this complaint and pre-selects your area.
            </Notice>
          ) : null}
          <ComplaintForm
            profile={profile}
            areas={areas.data ?? []}
            categories={categories.data ?? []}
            onCreated={setCreated}
          />
        </>
      )}
    </div>
  );
}
