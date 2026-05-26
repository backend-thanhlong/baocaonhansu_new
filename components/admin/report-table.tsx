"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { getSecureFileUrl } from "@/lib/file-links";
import { parsePersonnelAttachments } from "@/lib/personnel-attachments";
import {
  Search,
  FileText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  BadgeCheck,
  FileCheck2,
  Users,
  Building2,
  RotateCcw,
} from "lucide-react";

type StatusFilter = "ALL" | "ACTIVE" | "RESIGNED";
type CertFilter = "ALL" | "YES" | "NO";
type PageSize = 20 | 50 | 100;

type ReportFilters = {
  search: string;
  status: StatusFilter;
  cert: CertFilter;
};

type ReportPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

type ReportStats = {
  total: number;
  active: number;
  resigned: number;
  cert: number;
};

type ReportTableProps = {
  personnel: Personnel[];
  filters: ReportFilters;
  pagination: ReportPagination;
  stats: ReportStats;
};

const PAGE_SIZE_OPTIONS: PageSize[] = [20, 50, 100];

type Personnel = {
  id: string;
  fullName: string;
  gender: string;
  dateOfBirth: Date | string;
  idCardNumber: string;
  educationLevel: string;
  graduationDate: Date | string;
  graduationPlace: string;
  employmentDate: Date | string;
  hasTraining: boolean;
  trainingDate?: Date | string | null;
  trainingPlace?: string | null;
  hasPracticeCert: boolean;
  practiceCertNumber?: string | null;
  practiceCertDate?: Date | string | null;
  practiceCertPlace?: string | null;
  status: string;
  attachments?: string | null;
  createdAt: Date | string;
  facility?: { businessName: string } | null;
};

function buildReportHref(filters: ReportFilters, page: number, pageSize: number) {
  const params = new URLSearchParams();

  if (filters.search) params.set("q", filters.search);
  if (filters.status !== "ALL") params.set("status", filters.status);
  if (filters.cert !== "ALL") params.set("cert", filters.cert);
  if (page > 1) params.set("page", String(page));
  if (pageSize !== 20) params.set("pageSize", String(pageSize));

  const query = params.toString();
  return query ? `/admin/reports?${query}` : "/admin/reports";
}

function getVisiblePages(currentPage: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis-start" | "ellipsis-end"> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push("ellipsis-start");
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < totalPages - 1) pages.push("ellipsis-end");
  pages.push(totalPages);

  return pages;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        Đang làm việc
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      Đã nghỉ việc
    </span>
  );
}

function FileLink({ objectName, label }: { objectName: string; label: string }) {
  return (
    <a
      href={getSecureFileUrl(objectName, label)}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      className="inline-flex min-w-0 max-w-[220px] items-center gap-1 text-xs text-blue-600 hover:text-blue-800 underline underline-offset-2"
    >
      <FileText className="w-3 h-3" />
      <span className="truncate">{label}</span>
    </a>
  );
}

function PersonnelRow({ p }: { p: Personnel }) {
  const [expanded, setExpanded] = useState(false);

  const attachmentList = parsePersonnelAttachments(p.attachments);

  const hasFiles = attachmentList.length > 0;

  return (
    <>
      <tr
        className="hover:bg-slate-50 transition-colors border-b border-slate-100 cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        {/* Họ tên + giới tính */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">
              {p.fullName.charAt(0)}
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-sm">{p.fullName}</p>
              <p className="text-xs text-slate-500">
                {p.gender === "MALE" ? "Nam" : "Nữ"} •{" "}
                {format(new Date(p.dateOfBirth), "dd/MM/yyyy")}
              </p>
            </div>
          </div>
        </td>

        {/* CCCD */}
        <td className="px-4 py-3">
          <span className="font-mono text-sm text-slate-600">{p.idCardNumber}</span>
        </td>

        {/* Cơ sở */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-1.5 text-sm text-blue-700 font-medium">
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            {p.facility?.businessName || "—"}
          </div>
        </td>

        {/* Trình độ */}
        <td className="px-4 py-3 text-sm text-slate-600">{p.educationLevel}</td>

        {/* Chứng chỉ HN */}
        <td className="px-4 py-3">
          {p.hasPracticeCert ? (
            <div className="flex items-center gap-1 text-xs text-emerald-700">
              <BadgeCheck className="w-4 h-4" />
              <span className="font-medium">{p.practiceCertNumber || "Có"}</span>
            </div>
          ) : (
            <span className="text-xs text-slate-400 italic">Chưa có</span>
          )}
        </td>

        {/* Trạng thái */}
        <td className="px-4 py-3">
          <StatusBadge status={p.status} />
        </td>

        {/* Tài liệu */}
        <td className="px-4 py-3">
          {hasFiles ? (
            <span className="inline-flex items-center gap-1 text-xs text-blue-600 font-medium">
              <FileCheck2 className="w-3.5 h-3.5" />
              Có đính kèm
            </span>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </td>

        {/* Mở rộng */}
        <td className="px-4 py-3">
          <button className="text-slate-400 hover:text-slate-700">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </td>
      </tr>

      {/* Chi tiết mở rộng */}
      {expanded && (
        <tr className="bg-blue-50/40 border-b border-slate-100">
          <td colSpan={8} className="px-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              {/* Cột 1: Thông tin cơ bản */}
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wide mb-2">
                  Thông tin tuyển dụng
                </h4>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ngày vào làm:</span>
                  <span className="font-medium">{format(new Date(p.employmentDate), "dd/MM/yyyy")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trình độ đào tạo:</span>
                  <span className="font-medium">{p.educationLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Nơi tốt nghiệp:</span>
                  <span className="font-medium text-right max-w-[160px]">{p.graduationPlace}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Năm tốt nghiệp:</span>
                  <span className="font-medium">{format(new Date(p.graduationDate), "dd/MM/yyyy")}</span>
                </div>
              </div>

              {/* Cột 2: Chứng chỉ & đào tạo */}
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wide mb-2">
                  Chứng chỉ & Đào tạo
                </h4>
                <div className="flex justify-between">
                  <span className="text-slate-500">Đào tạo liên tục:</span>
                  <span className={`font-medium ${p.hasTraining ? "text-emerald-600" : "text-slate-400"}`}>
                    {p.hasTraining ? "Đã hoàn thành" : "Chưa"}
                  </span>
                </div>
                {p.hasTraining && p.trainingDate && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ngày đào tạo:</span>
                    <span className="font-medium">{format(new Date(p.trainingDate), "dd/MM/yyyy")}</span>
                  </div>
                )}
                {p.hasTraining && p.trainingPlace && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Nơi đào tạo:</span>
                    <span className="font-medium text-right max-w-[160px]">{p.trainingPlace}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Chứng chỉ HN:</span>
                  <span className={`font-medium ${p.hasPracticeCert ? "text-emerald-600" : "text-slate-400"}`}>
                    {p.hasPracticeCert ? (p.practiceCertNumber || "Có") : "Chưa có"}
                  </span>
                </div>
                {p.hasPracticeCert && p.practiceCertDate && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ngày cấp:</span>
                    <span className="font-medium">{format(new Date(p.practiceCertDate), "dd/MM/yyyy")}</span>
                  </div>
                )}
                {p.hasPracticeCert && p.practiceCertPlace && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Nơi cấp:</span>
                    <span className="font-medium text-right max-w-[160px]">{p.practiceCertPlace}</span>
                  </div>
                )}
              </div>

              {/* Cột 3: Tài liệu đính kèm */}
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wide mb-2">
                  Hồ sơ đính kèm
                </h4>
                {attachmentList.map((attachment, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-slate-500 w-32 shrink-0">Hồ sơ đính kèm {i + 1}:</span>
                    <FileLink objectName={attachment.objectName} label={attachment.name} />
                  </div>
                ))}
                {!hasFiles && (
                  <p className="text-slate-400 text-xs italic">Chưa có tài liệu đính kèm</p>
                )}
                <div className="pt-2 text-xs text-slate-400">
                  Thời gian cơ sở báo cáo: {format(new Date(p.createdAt), "dd/MM/yyyy HH:mm", { locale: vi })}
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function ReportTable({ personnel, filters, pagination, stats }: ReportTableProps) {
  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const rangeEnd = Math.min(pagination.page * pagination.pageSize, pagination.total);
  const hasActiveQuery =
    filters.search !== "" ||
    filters.status !== "ALL" ||
    filters.cert !== "ALL" ||
    pagination.pageSize !== 20;
  const visiblePages = getVisiblePages(pagination.page, pagination.totalPages);
  const pageHref = (page: number) => buildReportHref(filters, page, pagination.pageSize);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Báo cáo Tổng hợp Nhân sự</h1>
          <p className="text-slate-500 text-sm mt-1">
            Danh sách toàn bộ nhân sự từ tất cả cơ sở đăng ký
          </p>
        </div>
      </div>

      {/* Thống kê nhanh */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Tổng nhân sự", value: stats.total, valueClassName: "text-blue-600" },
          { label: "Đang làm việc", value: stats.active, valueClassName: "text-emerald-600" },
          { label: "Đã nghỉ việc", value: stats.resigned, valueClassName: "text-rose-600" },
          { label: "Có CCHN", value: stats.cert, valueClassName: "text-violet-600" },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
          >
            <p className="text-xs text-slate-500 font-medium">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.valueClassName}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <form action="/admin/reports" method="get" className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <input type="hidden" name="page" value="1" />
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            name="q"
            type="text"
            placeholder="Tìm theo tên, số CCCD, tên cơ sở..."
            defaultValue={filters.search}
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(150px,180px)_minmax(130px,160px)_minmax(130px,150px)_auto_auto]">
          <select
            name="status"
            defaultValue={filters.status}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang làm việc</option>
            <option value="RESIGNED">Đã nghỉ việc</option>
          </select>
          <select
            name="cert"
            defaultValue={filters.cert}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">Tất cả CCHN</option>
            <option value="YES">Có CCHN</option>
            <option value="NO">Chưa có CCHN</option>
          </select>
          <select
            name="pageSize"
            defaultValue={String(pagination.pageSize)}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Số dòng mỗi trang"
          >
            {PAGE_SIZE_OPTIONS.map((pageSize) => (
              <option key={pageSize} value={pageSize}>
                {pageSize} dòng
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500"
          >
            <Search className="h-4 w-4" />
            Tìm
          </button>
          {hasActiveQuery && (
            <Link
              href="/admin/reports"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Xóa lọc
            </Link>
          )}
        </div>
      </form>

      {/* Bảng dữ liệu */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Nhân sự</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Số CCCD</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Cơ sở</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Trình độ</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">CCHN</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Hồ sơ</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {personnel.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <Users className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                    <p className="text-slate-500 font-medium">Không tìm thấy nhân sự nào</p>
                    <p className="text-slate-400 text-xs mt-1">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
                  </td>
                </tr>
              ) : (
                personnel.map((p) => <PersonnelRow key={p.id} p={p} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Footer đếm */}
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-xs text-slate-500">
            Hiển thị{" "}
            <span className="font-semibold text-slate-700">
              {rangeStart}-{rangeEnd}
            </span>{" "}
            / {pagination.total} nhân sự
          </p>

          {pagination.totalPages > 1 && (
            <nav className="flex flex-wrap items-center gap-1" aria-label="Phân trang báo cáo">
              {pagination.page > 1 ? (
                <Link
                  href={pageHref(pagination.page - 1)}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Trước
                </Link>
              ) : (
                <span className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-300">
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Trước
                </span>
              )}

              {visiblePages.map((page) =>
                typeof page === "number" ? (
                  page === pagination.page ? (
                    <span
                      key={page}
                      aria-current="page"
                      className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-blue-600 px-2.5 text-xs font-bold text-white"
                    >
                      {page}
                    </span>
                  ) : (
                    <Link
                      key={page}
                      href={pageHref(page)}
                      className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      {page}
                    </Link>
                  )
                ) : (
                  <span key={page} className="inline-flex h-8 min-w-8 items-center justify-center text-xs font-semibold text-slate-400">
                    ...
                  </span>
                )
              )}

              {pagination.page < pagination.totalPages ? (
                <Link
                  href={pageHref(pagination.page + 1)}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Sau
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <span className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-300">
                  Sau
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
