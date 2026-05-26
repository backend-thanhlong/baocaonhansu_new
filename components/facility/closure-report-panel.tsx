"use client";

import { saveReportDraft, submitReportDraft } from "@/actions/report-drafts";
import { getSecureFileUrl } from "@/lib/file-links";
import type { FacilityClosureDraftPayload, ReportDraftAttachment, ReportDraftClient } from "@/lib/report-drafts";
import { AlertTriangle, CheckCircle2, Clock3, ExternalLink, PowerOff, Save, Send, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useState, useTransition } from "react";
import { toast } from "sonner";

const statusMeta = {
  PENDING: {
    label: "Chờ xử lý",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock3,
  },
  APPROVED: {
    label: "Đã phê duyệt",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Từ chối / bổ sung",
    className: "bg-rose-50 text-rose-700 border-rose-200",
    icon: XCircle,
  },
};

type ClosureStatus = keyof typeof statusMeta;

type FacilityClosureReportRow = {
  id: string;
  closureDate: Date | string;
  reason: string;
  attachmentUrl: string | null;
  status: ClosureStatus;
  reviewNote: string | null;
  createdAt: Date | string;
};

type ClosureFacility = {
  businessName: string;
  licenseNumber: string;
  status: "ACTIVE" | "INACTIVE";
};

function StatusBadge({ status }: { status: ClosureStatus }) {
  const meta = statusMeta[status];
  const Icon = meta.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${meta.className}`}>
      <Icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

export function ClosureReportPanel({
  facility,
  activePersonnelCount,
  latestReport,
  reports,
  initialDraft,
}: {
  facility: ClosureFacility;
  activePersonnelCount: number;
  latestReport: FacilityClosureReportRow | null;
  reports: FacilityClosureReportRow[];
  initialDraft?: ReportDraftClient | null;
}) {
  const initialPayload = (initialDraft?.payload ?? {}) as FacilityClosureDraftPayload;
  const [closureDate, setClosureDate] = useState(initialPayload.closureDate ?? "");
  const [documentNumber, setDocumentNumber] = useState(initialPayload.documentNumber ?? "");
  const [reason, setReason] = useState(initialPayload.reason ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [draftId, setDraftId] = useState(initialDraft?.id ?? "");
  const [savedAttachments, setSavedAttachments] = useState<ReportDraftAttachment[]>(
    initialDraft?.attachments ?? []
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const hasPendingReport = reports.some((report) => report.status === "PENDING");
  const isInactive = facility.status === "INACTIVE";
  const canSubmit = !hasPendingReport && !isInactive;

  const uploadSelectedFile = async () => {
    if (!file) return savedAttachments;

    setIsUploading(true);
    try {
      const uploadData = new FormData();
      uploadData.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });
      const uploadJson = await uploadRes.json();

      if (!uploadRes.ok || !uploadJson.objectName) {
        throw new Error(uploadJson.error || "Không thể tải tệp đính kèm");
      }

      return [{ objectName: uploadJson.objectName, name: file.name, category: "OTHER" as const }];
    } catch (error) {
      toast.error((error as Error).message);
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const saveCurrentDraft = async (showToast: boolean) => {
    if (!canSubmit) return null;

    const attachments = await uploadSelectedFile();
    if (!attachments) return null;

    const res = await saveReportDraft({
      draftId: draftId || undefined,
      type: "FACILITY_CLOSURE",
      payload: {
        closureDate,
        reason,
        documentNumber,
      },
      attachments,
    });

    if (res?.error || !res?.draft) {
      toast.error(res?.error || "Không thể lưu tạm báo cáo");
      return null;
    }

    setDraftId(res.draft.id);
    setSavedAttachments(res.draft.attachments);
    setFile(null);
    if (showToast) toast.success("Đã lưu tạm báo cáo ngưng hoạt động");
    return res.draft;
  };

  const handleSaveDraft = async () => {
    await saveCurrentDraft(true);
  };

  const handleSubmitDraft = async () => {
    if (!draftId) {
      toast.error("Vui lòng bấm Lưu tạm trước khi nộp báo cáo");
      return;
    }

    const savedDraft = await saveCurrentDraft(false);
    if (!savedDraft) return;

    startTransition(() => {
      submitReportDraft(savedDraft.id)
        .then((res) => {
          if (res?.error) {
            toast.error(res.error);
            return;
          }

          toast.success("Đã nộp báo cáo ngưng hoạt động đến Sở Y tế");
          setClosureDate("");
          setDocumentNumber("");
          setReason("");
          setFile(null);
          setDraftId("");
          setSavedAttachments([]);
        })
        .catch((error) => {
          toast.error((error as Error).message);
        });
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <PowerOff className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Báo cáo ngưng hoạt động</h2>
              <p className="text-sm text-slate-500">{facility.businessName} - {facility.licenseNumber}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${isInactive ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
            {isInactive ? "Cơ sở ngừng hoạt động" : "Cơ sở đang hoạt động"}
          </span>
          {latestReport && <StatusBadge status={latestReport.status} />}
        </div>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <div className="flex gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <p>
            Khi Sở Y tế phê duyệt, cơ sở sẽ chuyển sang trạng thái ngừng hoạt động và {activePersonnelCount} nhân sự đang làm việc sẽ tự chuyển sang &quot;Đã nghỉ việc&quot; với lý do &quot;Cơ sở ngưng hoạt động&quot;.
          </p>
        </div>
      </div>

      {draftId && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Báo cáo ngưng hoạt động đang được lưu tạm. Admin chưa tiếp nhận cho đến khi bạn nộp báo cáo đến Sở Y tế.
        </div>
      )}

      <form onSubmit={(event) => event.preventDefault()} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Ngày ngưng hoạt động thực tế *</label>
            <input
              type="date"
              required
              disabled={!canSubmit}
              value={closureDate}
              onChange={(event) => setClosureDate(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Số văn bản / quyết định</label>
            <input
              disabled={!canSubmit}
              value={documentNumber}
              onChange={(event) => setDocumentNumber(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="Nếu có"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Lý do ngưng hoạt động *</label>
            <textarea
              required
              disabled={!canSubmit}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="min-h-28 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="Ghi rõ lý do ngưng hoạt động"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Tệp đính kèm</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              disabled={!canSubmit}
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 file:mr-4 file:rounded-md file:border-0 file:bg-slate-200 file:px-3 file:py-1 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
            />
            {!file && savedAttachments.length > 0 && (
              <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Đã lưu tạm: {savedAttachments.map((attachment) => attachment.name).join(", ")}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            {hasPendingReport ? "Báo cáo đang chờ Sở Y tế xử lý." : isInactive ? "Cơ sở đã ngừng hoạt động, không thể gửi báo cáo mới." : "Lưu tạm trước để kiểm tra; admin chỉ tiếp nhận sau khi nộp báo cáo."}
          </p>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={!canSubmit || isPending || isUploading}
              className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <Save className="mr-2 h-4 w-4" />
              {isUploading ? "Đang lưu..." : "Lưu tạm"}
            </button>
            <button
              type="button"
              onClick={handleSubmitDraft}
              disabled={!canSubmit || isPending || isUploading || !draftId}
              className="inline-flex w-full items-center justify-center rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <Send className="mr-2 h-4 w-4" />
              {isPending ? "Đang nộp..." : "Nộp báo cáo đến Sở Y tế"}
            </button>
          </div>
        </div>
      </form>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-semibold text-slate-800">Lịch sử báo cáo</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Ngày gửi</th>
                <th className="px-5 py-3 font-semibold">Ngày ngưng</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3 font-semibold">Lý do</th>
                <th className="px-5 py-3 font-semibold">Phản hồi</th>
                <th className="px-5 py-3 font-semibold">Tệp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">Chưa có báo cáo ngưng hoạt động</td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">{format(new Date(report.createdAt), "dd/MM/yyyy HH:mm")}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">{format(new Date(report.closureDate), "dd/MM/yyyy")}</td>
                    <td className="whitespace-nowrap px-5 py-4"><StatusBadge status={report.status} /></td>
                    <td className="max-w-xs truncate px-5 py-4 text-slate-600" title={report.reason}>{report.reason}</td>
                    <td className="max-w-xs truncate px-5 py-4 text-slate-500" title={report.reviewNote || ""}>{report.reviewNote || "-"}</td>
                    <td className="whitespace-nowrap px-5 py-4">
                      {report.attachmentUrl ? (
                        <a href={getSecureFileUrl(report.attachmentUrl, "Tệp báo cáo ngưng hoạt động")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                          Mở tệp
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
