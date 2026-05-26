"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export function PersonnelDraftPrintActions() {
  return (
    <div className="print-controls sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/facility/personnel/create"
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại chỉnh báo cáo
        </Link>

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
  );
}
