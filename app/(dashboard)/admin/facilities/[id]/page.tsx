import { getFacilityById } from "@/actions/facility";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import Link from "next/link";
import { ArrowLeft, Building2, User, FileText } from "lucide-react";

export const metadata = {
  title: "Chi tiết cơ sở | Admin Dashboard",
};

export default async function FacilityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const facility = await getFacilityById(resolvedParams.id);

  if (!facility) {
    notFound();
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="flex items-center space-x-4">
        <Link href="/admin/facilities" className="p-2 -ml-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Chi tiết cơ sở kinh doanh</h2>
          <p className="text-slate-500 text-sm mt-1">Xem thông tin chi tiết về cơ sở và giấy phép hoạt động</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Thông tin cơ sở */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition duration-200 space-y-4 h-full">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2 text-blue-600">
              <Building2 className="w-5 h-5" />
              <h3 className="font-semibold text-lg text-slate-800">Thông tin cơ sở</h3>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 bg-green-50 text-green-600 rounded-full border border-green-200">
              Đang hoạt động
            </span>
          </div>
          <div className="space-y-4 text-sm pt-2">
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Tên cơ sở:</span>
              <span className="font-medium text-slate-800">{facility.businessName}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Loại hình KD:</span>
              <span className="text-slate-800">{facility.businessType}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Địa chỉ KD:</span>
              <span className="text-slate-800">{facility.businessAddress}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Phạm vi KD:</span>
              <span className="text-slate-800">{facility.businessScope}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Ngày tạo hệ thống:</span>
              <span className="text-slate-600">{format(new Date(facility.createdAt), "HH:mm, dd/MM/yyyy")}</span>
            </div>
          </div>
        </div>

        {/* Thông tin Giấy phép */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition duration-200 space-y-4 h-full">
          <div className="flex items-center pb-3 border-b border-slate-100 space-x-2 text-blue-600">
            <FileText className="w-5 h-5" />
            <h3 className="font-semibold text-lg text-slate-800">Giấy chứng nhận ĐKKD / GPP</h3>
          </div>
          <div className="space-y-4 text-sm pt-2">
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Số Giấy phép:</span>
              <span className="font-mono text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded inline-block w-max">
                {facility.licenseNumber}
              </span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Ngày cấp:</span>
              <span className="text-slate-800">{format(new Date(facility.licenseDate), "dd/MM/yyyy")}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Nơi cấp:</span>
              <span className="text-slate-800">{facility.licensePlace}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Tài khoản đăng nhập:</span>
              <div className="flex items-center space-x-2">
                <span className="font-medium text-slate-800">{facility.user.username}</span>
                <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">Sử dụng số giấy phép</span>
              </div>
            </div>
          </div>
        </div>

        {/* Thông tin Người phụ trách */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition duration-200 space-y-4 md:col-span-2">
          <div className="flex items-center pb-3 border-b border-slate-100 space-x-2 text-blue-600">
            <User className="w-5 h-5" />
            <h3 className="font-semibold text-lg text-slate-800">Người chịu trách nhiệm chuyên môn</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm pt-2">
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Họ và tên:</span>
              <span className="font-medium text-slate-800 text-base">{facility.managerName}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Số CCHN:</span>
              <span className="font-mono text-purple-600 font-medium bg-purple-50 px-2 py-0.5 rounded inline-block w-max">
                {facility.managerCertNumber}
              </span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Ngày cấp CCHN:</span>
              <span className="text-slate-800">{format(new Date(facility.managerCertDate), "dd/MM/yyyy")}</span>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <span className="text-slate-500">Nơi cấp CCHN:</span>
              <span className="text-slate-800">{facility.managerCertPlace}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
