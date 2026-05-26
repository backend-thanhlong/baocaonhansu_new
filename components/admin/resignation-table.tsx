"use client";

import { format } from "date-fns";

type ResignationRecordRow = {
  id: string;
  resignationDate: Date | string;
  reason: string;
  reportedAt: Date | string;
  personnel: {
    fullName: string;
    idCardNumber: string;
    facility: { businessName: string } | null;
  } | null;
};

export function ResignationTable({ records }: { records: ResignationRecordRow[] }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-rose-400">Báo cáo Nghỉ việc</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-6 py-3 font-medium">Nhân sự</th>
              <th className="px-6 py-3 font-medium">Cơ sở báo cáo</th>
              <th className="px-6 py-3 font-medium">Ngày nghỉ</th>
              <th className="px-6 py-3 font-medium">Lý do</th>
              <th className="px-6 py-3 font-medium">Ngày tiếp nhận</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {records.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  Chưa có báo cáo nghỉ việc nào
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-100/50 transition">
                  <td className="px-6 py-4">
                    <p className="font-bold text-slate-700">{r.personnel?.fullName}</p>
                    <p className="text-xs text-slate-500 font-mono mt-1">{r.personnel?.idCardNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-emerald-400 font-medium">{r.personnel?.facility?.businessName}</td>
                  <td className="px-6 py-4 text-rose-400 font-bold">
                    {format(new Date(r.resignationDate), "dd/MM/yyyy")}
                  </td>
                  <td className="px-6 py-4 max-w-xs truncate" title={r.reason}>{r.reason}</td>
                  <td className="px-6 py-4 text-slate-500 text-xs">
                    {format(new Date(r.reportedAt), "dd/MM/yyyy HH:mm")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
