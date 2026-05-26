"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, FileUp, Plus, Power, Trash2 } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { ExcelImportModal } from "./excel-import-modal";
import { deleteFacility, toggleFacilityStatus } from "@/actions/facility";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type FacilityRow = {
  id: string;
  businessName: string;
  businessType: string;
  businessAddress: string;
  businessScope: string;
  licenseNumber: string;
  licenseDate: Date | string;
  licensePlace: string;
  managerName: string;
  managerCertNumber: string;
  managerCertDate: Date | string;
  managerCertPlace: string;
  status: "ACTIVE" | "INACTIVE";
  user: {
    id: string;
    username: string;
  };
};

export function FacilityTable({ facilities }: { facilities: FacilityRow[] }) {
  const [importOpen, setImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FacilityRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isStatusPending, startStatusTransition] = useTransition();
  const [isDeletePending, startDeleteTransition] = useTransition();
  const deleteBusy = isDeleting || isDeletePending;

  const handleToggleStatus = (id: string) => {
    startStatusTransition(async () => {
      try {
        const res = await toggleFacilityStatus(id);
        if (res.success) {
          toast.success(`Đã cập nhật trạng thái cơ sở thành ${res.status === "ACTIVE" ? "Đang hoạt động" : "Ngừng hoạt động"}`);
        }
      } catch (err) {
        toast.error((err as Error).message);
      }
    });
  };

  const handleDeleteFacility = () => {
    if (!deleteTarget) return;

    const target = deleteTarget;
    setIsDeleting(true);
    startDeleteTransition(async () => {
      try {
        const res = await deleteFacility(target.user.id);
        setDeleteTarget(null);

        if (res.warning) {
          toast.warning(res.warning);
          return;
        }

        toast.success(
          `Đã xóa cơ sở và ${res.deletedFiles} tệp liên quan trong MinIO`
        );
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        setIsDeleting(false);
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Danh sách cơ sở</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setImportOpen(true)}
            className="flex items-center px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
          >
            <FileUp className="w-5 h-5 mr-2" /> Import Excel
          </button>
          <Link
            href="/admin/facilities/create"
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5 mr-2" /> Thêm cơ sở mới
          </Link>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-600">
            <tr className="whitespace-nowrap">
              <th className="px-6 py-3 font-medium w-16">STT</th>
              <th className="px-6 py-3 font-medium">Tên cơ sở</th>
              <th className="px-6 py-3 font-medium text-center">Tình trạng</th>
              <th className="px-6 py-3 font-medium">Loại hình Kinh doanh</th>
              <th className="px-6 py-3 font-medium">Địa chỉ Kinh Doanh</th>
              <th className="px-6 py-3 font-medium">Phạm vi Kinh Doanh</th>
              <th className="px-6 py-3 font-medium">Số Giấy đủ điều kiện kinh doanh Dược</th>
              <th className="px-6 py-3 font-medium">Ngày cấp</th>
              <th className="px-6 py-3 font-medium">Nơi cấp</th>
              <th className="px-6 py-3 font-medium">Người phụ trách chuyên môn</th>
              <th className="px-6 py-3 font-medium">Số chứng chỉ hành nghề</th>
              <th className="px-6 py-3 font-medium">Ngày cấp CCHN</th>
              <th className="px-6 py-3 font-medium">Nơi cấp CCHN</th>
              <th className="px-6 py-3 font-medium text-right sticky right-0 bg-slate-100 z-10 shadow-[inset_1px_0_0_#e2e8f0]">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {facilities.length === 0 ? (
              <tr>
                <td colSpan={14} className="px-6 py-8 text-center text-slate-500">
                  Chưa có cơ sở nào trong hệ thống
                </td>
              </tr>
            ) : (
              facilities.map((fac, index) => (
                <tr key={fac.id} className="hover:bg-slate-50 transition group whitespace-nowrap">
                  <td className="px-6 py-4 text-center text-slate-500 font-medium">{index + 1}</td>
                  <td className="px-6 py-4 font-medium text-slate-700">{fac.businessName}</td>
                  <td className="px-6 py-4 text-center">
                    {fac.status === "INACTIVE" ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 border border-rose-200">
                        Ngừng hoạt động
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Đang hoạt động
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{fac.businessType}</td>
                  <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={fac.businessAddress}>{fac.businessAddress}</td>
                  <td className="px-6 py-4 text-slate-600">{fac.businessScope}</td>
                  <td className="px-6 py-4 text-blue-500 font-mono">{fac.licenseNumber}</td>
                  <td className="px-6 py-4 text-slate-600">{format(new Date(fac.licenseDate), "dd/MM/yyyy")}</td>
                  <td className="px-6 py-4 text-slate-600">{fac.licensePlace}</td>
                  <td className="px-6 py-4 text-slate-700">{fac.managerName}</td>
                  <td className="px-6 py-4 text-slate-600 font-mono">{fac.managerCertNumber}</td>
                  <td className="px-6 py-4 text-slate-600">{format(new Date(fac.managerCertDate), "dd/MM/yyyy")}</td>
                  <td className="px-6 py-4 text-slate-600">{fac.managerCertPlace}</td>
                  <td className="px-6 py-4 text-right sticky right-0 bg-white group-hover:bg-slate-50 transition shadow-[inset_1px_0_0_#e2e8f0]">
                    <div className="flex items-center justify-end gap-3">
                      {fac.status === "INACTIVE" && (
                        <button
                          onClick={() => handleToggleStatus(fac.id)}
                          disabled={isStatusPending || deleteBusy}
                          title="Đánh dấu Đang hoạt động"
                          className="p-1.5 rounded-md text-emerald-500 hover:bg-emerald-50 transition disabled:opacity-50"
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      )}
                      <Link href={`/admin/facilities/${fac.id}`} className="text-sm text-blue-500 hover:underline">
                        Chi tiết
                      </Link>
                      <button
                        onClick={() => setDeleteTarget(fac)}
                        disabled={isStatusPending || deleteBusy}
                        aria-label={`Xóa ${fac.businessName}`}
                        title="Xóa cơ sở"
                        className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 transition disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ExcelImportModal open={importOpen} onClose={() => setImportOpen(false)} />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteBusy) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-rose-50 text-rose-600">
              <AlertTriangle className="size-5" />
            </AlertDialogMedia>
            <AlertDialogTitle>Xóa cơ sở</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `Xóa "${deleteTarget.businessName}" sẽ xóa tài khoản, nhân sự, báo cáo và tệp MinIO liên quan.`
                : "Thao tác này sẽ xóa dữ liệu cơ sở liên quan."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteBusy}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteFacility}
              disabled={deleteBusy}
            >
              {deleteBusy ? "Đang xóa..." : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
