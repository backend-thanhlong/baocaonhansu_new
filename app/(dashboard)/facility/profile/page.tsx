import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { format } from "date-fns";
import { Building2, ShieldCheck, MapPin, ReceiptText } from "lucide-react";

export const metadata = {
  title: "Hồ sơ Cơ sở | Báo cáo Nhân sự",
};

export default async function FacilityProfilePage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY") return null;

  const facility = await db.facility.findUnique({
    where: { id: session.user.facilityId }
  });

  if (!facility) return <div>Không tìm thấy dữ liệu</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400">Hồ sơ Cơ sở Y tế / Dược</h2>
        <p className="text-slate-500 text-sm mt-1">Thông tin chi tiết về giấy phép và người phụ trách chuyên môn</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center text-blue-400 mb-6">
            <Building2 className="w-5 h-5 mr-3" />
            <h3 className="text-lg font-semibold text-slate-700">Thông tin chung</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <p className="text-sm text-slate-500 font-medium">Tên cơ sở kinh doanh</p>
              <p className="text-base text-slate-700 font-semibold mt-0.5">{facility.businessName}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium line-clamp-1 flex items-center"><ReceiptText className="w-4 h-4 mr-1.5"/> Loại hình kinh doanh</p>
              <p className="text-sm text-slate-600 mt-0.5">{facility.businessType}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium flex items-center"><MapPin className="w-4 h-4 mr-1.5"/> Địa chỉ kinh doanh</p>
              <p className="text-sm text-slate-600 mt-0.5">{facility.businessAddress}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">Phạm vi kinh doanh</p>
              <p className="text-sm text-slate-600 mt-0.5">{facility.businessScope}</p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-emerald-900/50 rounded-xl p-6 shadow-[0_0_15px_-3px_rgba(16,185,129,0.1)]">
            <div className="flex items-center text-emerald-400 mb-6">
              <ShieldCheck className="w-5 h-5 mr-3" />
              <h3 className="text-lg font-semibold text-slate-700">Giấy Đủ Điều Kiện KD</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 font-medium">Số Giấy phép</p>
                <p className="text-base text-blue-400 font-mono font-semibold mt-0.5">{facility.licenseNumber}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Ngày cấp</p>
                <p className="text-sm text-slate-700 mt-0.5">{format(new Date(facility.licenseDate), "dd/MM/yyyy")}</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-slate-500 font-medium">Nơi cấp</p>
                <p className="text-sm text-slate-600 mt-0.5">{facility.licensePlace}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-slate-700 mb-4 inline-block border-b-2 border-slate-300 pb-1">Người Phụ Trách Chuyên Môn</h3>
            <div className="space-y-4 mt-2">
              <div>
                <p className="text-sm text-slate-500 font-medium">Họ và tên</p>
                <p className="text-base text-slate-700 font-semibold mt-0.5">{facility.managerName}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500 font-medium">Số CCHN</p>
                  <p className="text-sm text-slate-600 mt-0.5">{facility.managerCertNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Ngày cấp CCHN</p>
                  <p className="text-sm text-slate-600 mt-0.5">{format(new Date(facility.managerCertDate), "dd/MM/yyyy")}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-slate-500 font-medium">Nơi cấp CCHN</p>
                  <p className="text-sm text-slate-600 mt-0.5">{facility.managerCertPlace}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
