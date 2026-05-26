"use client";

import { approveFacilityClosureReport, rejectFacilityClosureReport } from "@/actions/facility-closure";
import { getSecureFileUrl } from "@/lib/file-links";
import { CheckCircle2, Clock3, ExternalLink, PowerOff, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useMemo, useState, useTransition } from "react";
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
  facility: {
    businessName: string;
    licenseNumber: string;
    personnels: { id: string }[];
  };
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

export function FacilityClosureTable({ reports }: { reports: FacilityClosureReportRow[] }) {
  const [filterStatus, setFilterStatus] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
  const [dialog, setDialog] = useState<{ id: string; action: "approve" | "reject"; facilityName: string; activePersonnelCount: number } | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [isPending, startTransition] = useTransition();

  const filteredReports = useMemo(() => {
    if (filterStatus === "ALL") return reports;
    return reports.filter((report) => report.status === filterStatus);
  }, [filterStatus, reports]);

  const counts = useMemo(() => ({
    all: reports.length,
    pending: reports.filter((report) => report.status === "PENDING").length,
    approved: reports.filter((report) => report.status === "APPROVED").length,
    rejected: reports.filter((report) => report.status === "REJECTED").length,
  }), [reports]);

  const closeDialog = () => {
    setDialog(null);
    setReviewNote("");
  };

  const handleReview = () => {
    if (!dialog) return;

    startTransition(() => {
      const action = dialog.action === "approve"
        ? approveFacilityClosureReport(dialog.id, reviewNote)
        : rejectFacilityClosureReport(dialog.id, reviewNote);

      action
        .then((res) => {
          if (res?.error) {
            toast.error(res.error);
            return;
          }

          if (dialog.action === "approve") {
            const resignedPersonnelCount = "resignedPersonnelCount" in res ? res.resignedPersonnelCount : 0;
            toast.success(`Đã phê duyệt và chuyển ${resignedPersonnelCount} nhân sự sang đã nghỉ việc`);
          } else {
            toast.success("Đã từ chối báo cáo");
          }
          closeDialog();
        })
        .catch((error) => toast.error((error as Error).message));
    });
  };

  const filters = [
    { label: "Tất cả", value: "ALL", count: counts.all },
    { label: "Chờ xử lý", value: "PENDING", count: counts.pending },
    { label: "Đã phê duyệt", value: "APPROVED", count: counts.approved },
    { label: "Từ chối", value: "REJECTED", count: counts.rejected },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <PowerOff className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Báo cáo ngưng hoạt động</h2>
              <p className="text-sm text-slate-500">Tiếp nhận và xử lý hồ sơ ngưng hoạt động từ cơ sở</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setFilterStatus(filter.value)}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${filterStatus === filter.value ? "border-slate-800 bg-slate-800 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
            >
              {filter.label} <span className="ml-1 text-xs opacity-75">({filter.count})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Cơ sở</th>
                <th className="px-5 py-3 font-semibold">Ngày ngưng</th>
                <th className="px-5 py-3 font-semibold">Nhân sự còn làm</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3 font-semibold">Lý do</th>
                <th className="px-5 py-3 font-semibold">Tệp</th>
                <th className="px-5 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">Không có báo cáo phù hợp</td>
                </tr>
              ) : (
                filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50">
                    <td className="min-w-64 px-5 py-4">
                      <p className="font-semibold text-slate-800">{report.facility.businessName}</p>
                      <p className="mt-1 font-mono text-xs text-blue-600">{report.facility.licenseNumber}</p>
                      <p className="mt-1 text-xs text-slate-500">Gửi lúc {format(new Date(report.createdAt), "dd/MM/yyyy HH:mm")}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">{format(new Date(report.closureDate), "dd/MM/yyyy")}</td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {report.facility.personnels.length} người
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4"><StatusBadge status={report.status} /></td>
                    <td className="max-w-xs px-5 py-4">
                      <p className="truncate text-slate-600" title={report.reason}>{report.reason}</p>
                      {report.reviewNote && (
                        <p className="mt-1 truncate text-xs text-slate-500" title={report.reviewNote}>Phản hồi: {report.reviewNote}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      {report.attachmentUrl ? (
                        <a href={getSecureFileUrl(report.attachmentUrl, "Tệp báo cáo ngưng hoạt động")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                          Mở tệp
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : "-"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      {report.status === "PENDING" ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => setDialog({ id: report.id, action: "reject", facilityName: report.facility.businessName, activePersonnelCount: report.facility.personnels.length })}
                            className="rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                          >
                            Từ chối
                          </button>
                          <button
                            onClick={() => setDialog({ id: report.id, action: "approve", facilityName: report.facility.businessName, activePersonnelCount: report.facility.personnels.length })}
                            className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                          >
                            Phê duyệt
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Đã xử lý</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${dialog.action === "approve" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                {dialog.action === "approve" ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
              </span>
              <div>
                <h3 className="text-lg font-bold text-slate-800">{dialog.action === "approve" ? "Phê duyệt báo cáo" : "Từ chối báo cáo"}</h3>
                <p className="mt-1 text-sm text-slate-500">{dialog.facilityName}</p>
              </div>
            </div>

            {dialog.action === "approve" && (
              <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Khi xác nhận, cơ sở sẽ ngừng hoạt động và {dialog.activePersonnelCount} nhân sự còn làm việc sẽ chuyển sang &quot;Đã nghỉ việc&quot; với lý do &quot;Cơ sở ngưng hoạt động&quot;.
              </div>
            )}

            <div className="mt-5">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {dialog.action === "approve" ? "Ghi chú xử lý" : "Lý do từ chối / yêu cầu bổ sung *"}
              </label>
              <textarea
                value={reviewNote}
                onChange={(event) => setReviewNote(event.target.value)}
                className="min-h-24 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
                placeholder={dialog.action === "approve" ? "Nhập ghi chú nếu cần" : "Nhập nội dung phản hồi cho cơ sở"}
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeDialog}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleReview}
                disabled={isPending}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-50 ${dialog.action === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"}`}
              >
                {isPending ? "Đang xử lý..." : dialog.action === "approve" ? "Xác nhận phê duyệt" : "Xác nhận từ chối"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
