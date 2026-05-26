"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export type PersonnelPrintStatus = "ACTIVE" | "RESIGNED" | "ALL";

const statusOptions: Array<{ value: PersonnelPrintStatus; label: string }> = [
  { value: "ACTIVE", label: "Đang làm việc" },
  { value: "RESIGNED", label: "Đã nghỉ việc" },
  { value: "ALL", label: "Tất cả" },
];

export function PersonnelPrintActions({ status }: { status: PersonnelPrintStatus }) {
  return (
    <div className="print-controls sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/facility/personnel"
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex w-fit rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
            {statusOptions.map((option) => (
              <Link
                key={option.value}
                href={`/facility/personnel/print?status=${option.value}`}
                className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
                  status === option.value
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {option.label}
              </Link>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Printer className="h-4 w-4" />
            In báo cáo
          </button>
        </div>
      </div>
    </div>
  );
}
