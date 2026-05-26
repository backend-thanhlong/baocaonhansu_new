import { getAdminDashboardStats } from "@/actions/dashboard";
import { Building2, Users, UserX, Activity } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

export const metadata = {
  title: "Tổng quan | Admin",
};

export default async function AdminDashboard() {
  const stats = await getAdminDashboardStats();

  const cards = [
    {
      title: "Tổng số Cơ sở",
      value: stats.totalFacilities,
      icon: Building2,
      color: "text-blue-400",
      bg: "bg-blue-400/10",
      href: "/admin/facilities",
    },
    {
      title: "Nhân sự đang hoạt động",
      value: stats.activePersonnel,
      icon: Users,
      color: "text-emerald-400",
      bg: "bg-emerald-400/10",
      href: "/admin/reports",
    },
    {
      title: "Nhân sự đã nghỉ việc",
      value: stats.resignedPersonnel,
      icon: UserX,
      color: "text-rose-400",
      bg: "bg-rose-400/10",
      href: "/admin/reports/resignations",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-800">Tổng quan hệ thống</h1>
        <p className="text-slate-500 mt-2">Theo dõi các chỉ số quan trọng của toàn bộ cơ sở y tế.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} href={card.href}>
              <div className="bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-300 transition shadow-sm group">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{card.title}</p>
                    <h3 className="text-3xl font-bold text-slate-800 mt-2">{card.value}</h3>
                  </div>
                  <div className={`p-4 rounded-full ${card.bg}`}>
                    <Icon className={`w-6 h-6 ${card.color}`} />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center">
              <Activity className="w-5 h-5 mr-2 text-blue-400" /> Cơ sở mới tham gia
            </h3>
            <Link href="/admin/facilities" className="text-sm text-blue-400 hover:text-blue-300">
              Xem tất cả
            </Link>
          </div>
          
          <div className="space-y-4">
            {stats.recentFacilities.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Chưa có dữ liệu</p>
            ) : (
              stats.recentFacilities.map((fac) => (
                <div key={fac.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-100/50">
                  <div>
                    <p className="font-medium text-sm text-slate-700">{fac.businessName}</p>
                    <p className="text-xs text-slate-500 mt-1">Giấy phép: {fac.licenseNumber}</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {format(new Date(fac.createdAt), "dd/MM/yyyy")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
