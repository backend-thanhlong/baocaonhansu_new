import { getFacilityStats } from "@/actions/facility-dashboard";
import { AlertTriangle, Building, PowerOff, Users, UserPlus, UserX } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Cơ sở y tế | Báo cáo Nhân sự",
};

export default async function FacilityDashboard() {
  const stats = await getFacilityStats();
  const isInactive = stats.facilityInfo?.status === "INACTIVE";

  const cards = [
    {
      title: "Nhân sự đang làm việc",
      value: stats.activeCount,
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-400/10",
      href: "/facility/personnel",
    },
    {
      title: "Nhân sự đã nghỉ việc",
      value: stats.resignedCount,
      icon: UserX,
      color: "text-rose-400",
      bg: "bg-rose-400/10",
      href: "/facility/personnel?tab=resigned",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-800 flex items-center">
          <Building className="w-8 h-8 mr-3 text-emerald-400" />
          {stats.facilityInfo?.businessName || "Bảng tự quản lý cơ sở"}
        </h1>
        <p className="text-slate-500 mt-2">Mã cơ sở / GĐKKD: {stats.facilityInfo?.licenseNumber}</p>
      </div>

      {isInactive && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <p>Cơ sở đã ngừng hoạt động. Tài khoản chỉ còn được xem dữ liệu đã báo cáo trước đó.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} href={card.href}>
              <div className="bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-300 transition shadow-sm group">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{card.title}</p>
                    <h3 className="text-4xl font-bold text-slate-800 mt-2">{card.value}</h3>
                  </div>
                  <div className={`p-4 rounded-full ${card.bg}`}>
                    <Icon className={`w-8 h-8 ${card.color}`} />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 pt-4 sm:flex-row">
        {!isInactive && (
          <Link href="/facility/personnel/create" className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-900/20 transition-all hover:scale-[1.02]">
            <UserPlus className="w-5 h-5 mr-2" /> Báo cáo Thêm nhân sự mới
          </Link>
        )}
        <Link href="/facility/closure" className="inline-flex items-center justify-center px-6 py-3 border border-rose-200 text-base font-medium rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 transition-all">
          <PowerOff className="w-5 h-5 mr-2" /> Báo cáo ngưng hoạt động
        </Link>
      </div>
    </div>
  );
}
