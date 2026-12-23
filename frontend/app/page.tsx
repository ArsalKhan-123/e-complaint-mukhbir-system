"use client";

import React, { useEffect, useState } from "react";

interface Mukhbir {
  userId: number;
  fullName: string;
  areaName: string;
}

interface NotificationItem {
  notificationId: number;
  complaintId: number;
  mukhbirUserId: number;
  responseStatus: "Pending" | "Verified" | "Rejected";
  remarks: string | null;
  respondedAt: string | null;
  createdAt: string;
  landmark: string | null;
  chatSummary: string | null;
  incidentDateTime: string | null;
  areaName: string | null;
  firNumber: string | null;
}

interface FirRecord {
  firId: number;
  firNumber: string;
  complaintId: number;
  verifiedByMukhbirId: number;
  stationInstruction: string;
  registeredAt: string;
}

const API_BASE = "http://localhost:5068/api/mukhbir";

export default function MukhbirPortalPage() {
  const [mukhbirs, setMukhbirs] = useState<Mukhbir[]>([]);
  const [selectedMukhbirId, setSelectedMukhbirId] = useState<number | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [remarksMap, setRemarksMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [lastFir, setLastFir] = useState<FirRecord | null>(null);
  const [auditResult, setAuditResult] = useState<{
    complaintId: number;
    blocked: boolean;
    message: string;
  } | null>(null);

  const loadMukhbirs = async () => {
    try {
      const res = await fetch(`${API_BASE}/list`);
      if (!res.ok) throw new Error(`Failed to load Mukhbirs (${res.status})`);
      const data: Mukhbir[] = await res.json();
      setMukhbirs(data);
      if (data.length > 0 && selectedMukhbirId === null) {
        setSelectedMukhbirId(data[0].userId);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to fetch Mukhbirs.");
    }
  };

  const loadNotifications = async (mukhbirId: number) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/notifications/${mukhbirId}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch notifications (${res.status})`);
      }
      const data: NotificationItem[] = await res.json();
      setNotifications(data);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to fetch notifications."
      );
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMukhbirs();
  }, []);

  useEffect(() => {
    if (selectedMukhbirId !== null) {
      loadNotifications(selectedMukhbirId);
    }
  }, [selectedMukhbirId]);

  const handleAction = async (
    notification: NotificationItem,
    action: "Verified" | "Rejected"
  ) => {
    if (selectedMukhbirId === null) return;
    const remarks = (remarksMap[notification.notificationId] || "").trim();

    if (remarks.length < 10) {
      setErrorMsg(
        "Field verification remarks are mandatory (minimum 10 characters)."
      );
      return;
    }

    setSubmittingId(notification.notificationId);
    setErrorMsg(null);
    setStatusMsg(null);
    setLastFir(null);

    try {
      const res = await fetch(`${API_BASE}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notificationId: notification.notificationId,
          mukhbirUserId: selectedMukhbirId,
          responseStatus: action,
          remarks,
        }),
      });

      const payload = await res.json();
      if (!res.ok || payload.success === false) {
        throw new Error(payload.message || `Operation failed (${res.status})`);
      }

      if (action === "Verified") {
        setStatusMsg(
          `Complaint #${notification.complaintId} verified and official FIR generated.`
        );
        if (payload.fir) setLastFir(payload.fir);
      } else {
        setStatusMsg(
          `Complaint #${notification.complaintId} dismissed as a false alarm and recorded in audit history.`
        );
      }

      setRemarksMap((prev) => {
        const next = { ...prev };
        delete next[notification.notificationId];
        return next;
      });

      await loadNotifications(selectedMukhbirId);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setSubmittingId(null);
    }
  };

  const handleTestDbLock = async (complaintId: number) => {
    setAuditResult(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/test-tamper-lock/${complaintId}`, {
        method: "POST",
      });
      const data = await res.json();
      setAuditResult({
        complaintId,
        blocked: Boolean(data.blockedByTrigger),
        message: data.message || "Audit check completed.",
      });
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to test DB lock."
      );
    }
  };

  const pendingAlerts = notifications.filter(
    (n) => n.responseStatus === "Pending"
  );
  const verifiedHistory = notifications.filter(
    (n) => n.responseStatus === "Verified"
  );
  const rejectedHistory = notifications.filter(
    (n) => n.responseStatus === "Rejected"
  );
  const historyList = notifications.filter(
    (n) => n.responseStatus !== "Pending"
  );

  const selectedIndex = mukhbirs.findIndex(
    (m) => m.userId === selectedMukhbirId
  );
  const selectedMukhbir =
    selectedIndex >= 0 ? mukhbirs[selectedIndex] : undefined;

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
              Mukhbir Verification &amp; FIR Portal
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Assigned Sector:{" "}
              <span className="text-emerald-400 font-medium">
                {selectedMukhbir?.areaName || "—"}
              </span>{" "}
              • Officer:{" "}
              <span className="text-slate-200 font-medium">
                {selectedMukhbir?.fullName || "—"}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedMukhbirId ?? ""}
              onChange={(e) => {
                setSelectedMukhbirId(Number(e.target.value));
                setAuditResult(null);
                setStatusMsg(null);
                setLastFir(null);
              }}
              className="bg-[#0f172a] border border-slate-700 text-slate-100 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {mukhbirs.map((m, index) => (
                <option key={m.userId} value={m.userId}>
                  #{index + 1} — {m.fullName} ({m.areaName})
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                if (selectedMukhbirId !== null) {
                  loadNotifications(selectedMukhbirId);
                }
              }}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              Refresh
            </button>
          </div>
        </header>

        {/* Stats Row */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#0d1322] border border-slate-800 rounded-xl p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Pending Area Alerts
            </p>
            <p className="text-3xl font-bold text-amber-400 mt-1">
              {pendingAlerts.length}
            </p>
          </div>
          <div className="bg-[#0d1322] border border-slate-800 rounded-xl p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Previously Registered FIRs
            </p>
            <p className="text-3xl font-bold text-emerald-400 mt-1">
              {verifiedHistory.length}
            </p>
          </div>
          <div className="bg-[#0d1322] border border-slate-800 rounded-xl p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Dismissed False Alarms
            </p>
            <p className="text-3xl font-bold text-pink-500 mt-1">
              {rejectedHistory.length}
            </p>
          </div>
        </section>

        {/* Banners */}
        {errorMsg && (
          <div className="bg-red-950/50 border border-red-800 text-red-200 rounded-xl p-4 text-sm">
            <span className="font-semibold">Error:</span> {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="bg-amber-950/40 border border-amber-700/60 text-amber-200 rounded-xl p-4 text-sm">
            {statusMsg}
            {lastFir && (
              <div className="mt-2 pt-2 border-t border-amber-700/40 text-emerald-300">
                <p className="font-semibold">Official FIR: {lastFir.firNumber}</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  {lastFir.stationInstruction}
                </p>
              </div>
            )}
          </div>
        )}

        {auditResult && (
          <div
            className={`rounded-xl p-4 text-sm border ${
              auditResult.blocked
                ? "bg-emerald-950/40 border-emerald-700 text-emerald-200"
                : "bg-red-950/40 border-red-800 text-red-200"
            }`}
          >
            <p className="text-xs uppercase tracking-wider font-semibold opacity-80 mb-1">
              Database Immutability Audit (Complaint #{auditResult.complaintId})
            </p>
            <p>{auditResult.message}</p>
          </div>
        )}

        {/* Pending Alerts */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-white">
            Pending Area Alerts ({pendingAlerts.length})
          </h2>

          {loading ? (
            <div className="bg-[#0d1322] border border-slate-800 rounded-xl p-6 text-center text-slate-400 text-sm">
              Loading alerts...
            </div>
          ) : pendingAlerts.length === 0 ? (
            <div className="bg-[#0d1322] border border-slate-800 rounded-xl p-6 text-center text-slate-400 text-sm">
              All sector alerts cleared — no pending complaints for Mukhbir #
              {selectedIndex >= 0 ? selectedIndex + 1 : "—"}.
            </div>
          ) : (
            pendingAlerts.map((n) => (
              <div
                key={n.notificationId}
                className="bg-[#0d1322] border border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-amber-400 font-medium">
                      Notification #{n.notificationId} • Complaint #
                      {n.complaintId}
                    </p>
                    <h3 className="text-base font-semibold text-white mt-0.5">
                      {n.areaName || "Sector"} — {n.landmark || "Unspecified"}
                    </h3>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-amber-950/60 border border-amber-700/60 text-amber-300">
                    Pending
                  </span>
                </div>

                <div className="bg-[#080d19] border border-slate-800 rounded-lg p-3.5 text-sm text-slate-200">
                  {n.chatSummary || "No incident summary provided."}
                </div>

                <p className="text-xs text-slate-400">
                  Reported Time:{" "}
                  {new Date(n.incidentDateTime || n.createdAt).toLocaleString()}
                </p>

                <input
                  type="text"
                  placeholder="Mandatory: Enter on-site verification findings or false-alarm reason (min 10 chars)..."
                  value={remarksMap[n.notificationId] || ""}
                  onChange={(e) =>
                    setRemarksMap((prev) => ({
                      ...prev,
                      [n.notificationId]: e.target.value,
                    }))
                  }
                  className="w-full bg-[#080d19] border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />

                <div className="flex flex-wrap justify-end gap-3">
                  <button
                    disabled={submittingId === n.notificationId}
                    onClick={() => handleAction(n, "Rejected")}
                    className="bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700 text-rose-200 text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-50"
                  >
                    Dismiss as False Alarm
                  </button>
                  <button
                    disabled={submittingId === n.notificationId}
                    onClick={() => handleAction(n, "Verified")}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition disabled:opacity-50"
                  >
                    Verify &amp; Generate FIR
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {/* History */}
        <section className="space-y-4 pt-2">
          <h2 className="text-lg font-semibold text-white">
            Previous FIR &amp; Verification History ({historyList.length})
          </h2>

          {historyList.length === 0 ? (
            <div className="bg-[#0d1322] border border-slate-800 rounded-xl p-6 text-center text-slate-400 text-sm">
              No verification history recorded yet.
            </div>
          ) : (
            historyList.map((n) => (
              <div
                key={n.notificationId}
                className="bg-[#0d1322] border border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-400">
                    Complaint #{n.complaintId} • {n.areaName || "Sector"} —{" "}
                    {n.landmark || "Unspecified"}
                  </p>
                  <div className="flex items-center gap-2">
                    {n.responseStatus === "Verified" && n.firNumber && (
                      <span className="text-xs font-mono px-2.5 py-1 rounded bg-emerald-950/70 border border-emerald-700 text-emerald-300">
                        {n.firNumber}
                      </span>
                    )}
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full border ${
                        n.responseStatus === "Verified"
                          ? "bg-emerald-950/60 border-emerald-700 text-emerald-300"
                          : "bg-rose-950/60 border-rose-700 text-rose-300"
                      }`}
                    >
                      {n.responseStatus}
                    </span>
                    {n.responseStatus === "Verified" && (
                      <button
                        onClick={() => handleTestDbLock(n.complaintId)}
                        className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 px-2.5 py-1 rounded-md transition"
                      >
                        Test DB Lock
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-200">
                  {n.chatSummary || "No summary recorded."}
                </p>

                <div className="bg-[#080d19] border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-slate-300">
                  <span className="font-semibold text-slate-200">
                    Mukhbir Note:
                  </span>{" "}
                  {n.remarks || "—"}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}