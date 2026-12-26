"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ErrorState } from "@/components/shared/data-state";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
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
import { useAreas, useMe, useUpdateProfile } from "@/hooks/use-account";
import { getApiErrorHint, getErrorMessage, getErrorStatus } from "@/lib/api/client";
import { cn, formatDate, humanize } from "@/lib/utils";
import type { AreaLookupDto, UpdateProfileRequest, UserProfileDto } from "@/types/account";

const CNIC_PATTERN = /^\d{5}-\d{7}-\d$/;
const PHONE_PATTERN = /^(?:\+92\d{10}|0\d{10,11})$/;

const profileSchema = z.object({
  cnic: z
    .string()
    .trim()
    .refine((value) => value === "" || CNIC_PATTERN.test(value), {
      message: "Use the CNIC format 12345-1234567-1.",
    }),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || PHONE_PATTERN.test(value.replace(/[\s\-()]/g, "")), {
      message: "Enter a valid phone number, for example 03001234567 or +923001234567.",
    }),
  areaId: z.string(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

function roleLabel(role: string): string {
  if (role === "PoliceOfficer") return "Police Officer";
  return humanize(role);
}

function roleTone(role: string): "default" | "info" | "success" | "secondary" {
  if (role === "Mukhbir") return "info";
  if (role === "PoliceOfficer") return "success";
  if (role === "Complainant") return "default";
  return "secondary";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading profile">
      <div className="space-y-2.5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-[420px] max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Skeleton className="h-[430px] rounded-2xl" />
        <Skeleton className="h-[430px] rounded-2xl" />
      </div>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof UserRound;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-zinc-400">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
          {label}
        </p>
        <div className="mt-0.5 break-words text-sm text-zinc-200">{children}</div>
      </div>
    </div>
  );
}

function ProfileForm({
  profile,
  areas,
}: {
  profile: UserProfileDto;
  areas: AreaLookupDto[];
}) {
  const updateProfile = useUpdateProfile();
  const [serverError, setServerError] = useState<string | null>(null);
  const isComplainant = profile.role === "Complainant";

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      cnic: profile.cnic ?? "",
      phone: profile.phone ?? "",
      areaId: isComplainant && profile.areaId ? String(profile.areaId) : "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);

    if (isComplainant && !values.areaId) {
      setError("areaId", { message: "Select the Lahore area you belong to." });
      return;
    }

    const payload: UpdateProfileRequest = {
      // Empty strings intentionally clear the optional value on the API.
      cnic: values.cnic,
      phone: values.phone,
    };
    if (isComplainant && values.areaId) {
      payload.areaId = Number(values.areaId);
    }

    try {
      const updated = await updateProfile.mutateAsync(payload);
      reset({
        cnic: updated.cnic ?? "",
        phone: updated.phone ?? "",
        areaId: isComplainant && updated.areaId ? String(updated.areaId) : "",
      });
      toast.success("Profile updated.");
    } catch (error) {
      setServerError(getErrorMessage(error, "The profile could not be updated."));
    }
  });

  const selectedArea = isComplainant
    ? areas.find((area) => String(area.areaId) === String(profile.areaId))
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Save className="size-4 text-zinc-400" />
          Edit profile
        </CardTitle>
        <CardDescription>
          Changes are saved with <code className="font-mono text-[11px]">PUT /api/me</code>. Your
          name, email and role come from Clerk and the backend record and cannot be edited here.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-cnic">CNIC</Label>
              <Input
                id="profile-cnic"
                inputMode="numeric"
                autoComplete="off"
                placeholder="12345-1234567-1"
                aria-invalid={Boolean(errors.cnic)}
                aria-describedby={errors.cnic ? "profile-cnic-error" : "profile-cnic-hint"}
                disabled={updateProfile.isPending}
                {...register("cnic")}
              />
              {errors.cnic ? (
                <p id="profile-cnic-error" role="alert" className="text-xs text-red-300">
                  {errors.cnic.message}
                </p>
              ) : (
                <p id="profile-cnic-hint" className="text-[11px] leading-relaxed text-zinc-500">
                  Format: 5 digits, 7 digits, 1 digit. Leave blank to clear.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-phone">Phone</Label>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                placeholder="03001234567"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "profile-phone-error" : "profile-phone-hint"}
                disabled={updateProfile.isPending}
                {...register("phone")}
              />
              {errors.phone ? (
                <p id="profile-phone-error" role="alert" className="text-xs text-red-300">
                  {errors.phone.message}
                </p>
              ) : (
                <p id="profile-phone-hint" className="text-[11px] leading-relaxed text-zinc-500">
                  Pakistani mobile or landline number. Leave blank to clear.
                </p>
              )}
            </div>
          </div>

          {isComplainant ? (
            <div className="space-y-2">
              <Label htmlFor="profile-area">Area</Label>
              {areas.length === 0 ? (
                <p className="rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2.5 text-xs text-amber-200">
                  No areas are seeded in the backend yet, so an area cannot be selected.
                </p>
              ) : (
                <Controller
                  control={control}
                  name="areaId"
                  render={({ field }) => (
                    <Select
                      value={field.value || undefined}
                      onValueChange={field.onChange}
                      disabled={updateProfile.isPending}
                    >
                      <SelectTrigger
                        id="profile-area"
                        aria-invalid={Boolean(errors.areaId)}
                        aria-describedby={errors.areaId ? "profile-area-error" : "profile-area-hint"}
                      >
                        <SelectValue placeholder="Select your area" />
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
                <p id="profile-area-error" role="alert" className="text-xs text-red-300">
                  {errors.areaId.message}
                </p>
              ) : (
                <p id="profile-area-hint" className="text-[11px] leading-relaxed text-zinc-500">
                  {selectedArea
                    ? `${selectedArea.stationName}${selectedArea.stationAddress ? ` · ${selectedArea.stationAddress}` : ""}`
                    : "Used to pre-select your area when filing a complaint."}
                </p>
              )}
            </div>
          ) : (
            <Notice tone="neutral" title="Area is read-only for staff accounts">
              Area, police station and rank are managed by the administrator for Mukhbir and Police
              Officer accounts. Only CNIC and phone can be updated here.
            </Notice>
          )}

          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/[0.07] px-3.5 py-3 text-xs leading-relaxed text-red-200"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" />
              <div>
                <p className="font-medium text-red-100">Profile was not updated</p>
                <p className="mt-0.5 break-words">{serverError}</p>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={updateProfile.isPending || !isDirty}>
              {updateProfile.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {updateProfile.isPending ? "Saving…" : "Save changes"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={updateProfile.isPending || !isDirty}
              onClick={() =>
                reset({
                  cnic: profile.cnic ?? "",
                  phone: profile.phone ?? "",
                  areaId: isComplainant && profile.areaId ? String(profile.areaId) : "",
                })
              }
            >
              Discard changes
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ProfileView() {
  const me = useMe();
  const areas = useAreas();
  const refreshing = me.isFetching || areas.isFetching;

  if (me.isLoading) return <ProfileSkeleton />;

  if (me.isError || !me.data) {
    const status = getErrorStatus(me.error);
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Account"
          title="My profile"
          description="Your account details as stored by the backend."
        />
        <ErrorState
          title="Could not load your profile"
          message={getErrorMessage(me.error, "The profile endpoint did not respond.")}
          hint={
            getApiErrorHint(status) ??
            "GET /api/me provisions a Complainant row for first-time Clerk accounts and returns 403 for inactive profiles."
          }
          onRetry={() => void me.refetch()}
        />
      </div>
    );
  }

  const profile = me.data;
  const isComplainant = profile.role === "Complainant";
  const missingDetails =
    isComplainant && (!profile.cnic || !profile.phone || !profile.areaId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="My profile"
        description="Loaded from GET /api/me. Complainants can update their CNIC, phone and area; staff accounts can update CNIC and phone."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void me.refetch();
              void areas.refetch();
            }}
            disabled={refreshing}
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        }
      />

      {missingDetails ? (
        <Notice tone="info" title="Complete your profile">
          Add your CNIC, phone number and area below so the police station handling your area can
          contact you about your complaints.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-start">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8b6eff] via-[#6d4df2] to-[#3b82f6] text-lg font-semibold text-white shadow-[0_10px_30px_-10px_rgba(124,92,255,0.9)]">
                {initials(profile.fullName)}
              </span>
              <div className="min-w-0">
                <CardTitle className="truncate text-lg">{profile.fullName}</CardTitle>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Badge variant={roleTone(profile.role)}>
                    <ShieldCheck />
                    {roleLabel(profile.role)}
                  </Badge>
                  <Badge variant={profile.isActive ? "success" : "danger"}>
                    {profile.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <DetailRow icon={Mail} label="Email">
              {profile.email}
            </DetailRow>
            <DetailRow icon={IdCard} label="CNIC">
              {profile.cnic ?? <span className="text-zinc-500">Not provided</span>}
            </DetailRow>
            <DetailRow icon={Phone} label="Phone">
              {profile.phone ?? <span className="text-zinc-500">Not provided</span>}
            </DetailRow>
            <DetailRow icon={MapPin} label="Area">
              {profile.areaName ? (
                <>
                  {profile.areaName}
                  {profile.stationName ? (
                    <span className="mt-0.5 block text-xs text-zinc-400">
                      {profile.stationName}
                      {profile.stationAddress ? ` · ${profile.stationAddress}` : ""}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="text-zinc-500">No area assigned</span>
              )}
            </DetailRow>

            {profile.role === "PoliceOfficer" ? (
              <DetailRow icon={BadgeCheck} label="Officer record">
                {profile.rank ? `${profile.rank} · ` : ""}
                {profile.badgeNumber ? `Badge ${profile.badgeNumber}` : "No badge number on record"}
                {profile.officerId ? (
                  <span className="mt-0.5 block text-xs text-zinc-400">
                    Officer ID #{profile.officerId}
                  </span>
                ) : null}
              </DetailRow>
            ) : null}

            <DetailRow icon={Building2} label="Backend user ID">
              <span className="font-mono text-xs">#{profile.userId}</span>
              <span className="mt-0.5 block text-xs text-zinc-400">
                Member since {formatDate(profile.createdAt)}
              </span>
            </DetailRow>
          </CardContent>
        </Card>

        {areas.isLoading ? (
          <Skeleton className="h-[430px] rounded-2xl" />
        ) : areas.isError ? (
          <ErrorState
            title="Could not load areas"
            message={getErrorMessage(areas.error, "The area lookup endpoint did not respond.")}
            hint={getApiErrorHint(getErrorStatus(areas.error))}
            onRetry={() => void areas.refetch()}
          />
        ) : (
          <ProfileForm profile={profile} areas={areas.data ?? []} />
        )}
      </div>
    </div>
  );
}
