"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  Building2, 
  Users, 
  FileText, 
  Settings, 
  LayoutDashboard,
  LogOut,
  UserX,
  Globe,
  ShieldPlus,
  ClockAlert,
  PowerOff,
  KeyRound,
  ChevronDown,
  type LucideIcon
} from "lucide-react";
import { logoutAction } from "@/actions/auth";

interface SidebarProps {
  role: "ADMIN" | "FACILITY";
}

type SidebarLinkItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
};

type SidebarDropdownItem = {
  name: string;
  icon: LucideIcon;
  children: SidebarLinkItem[];
};

type SidebarNavItem = SidebarLinkItem | SidebarDropdownItem;

function isDropdownItem(item: SidebarNavItem): item is SidebarDropdownItem {
  return "children" in item;
}

const adminReportLinks: SidebarLinkItem[] = [
  { name: "Báo cáo nghỉ việc", href: "/admin/reports/resignations", icon: UserX },
  { name: "Báo cáo ngưng HĐ", href: "/admin/reports/facility-closures", icon: PowerOff },
  { name: "Báo cáo tổng hợp", href: "/admin/reports", icon: FileText, exact: true },
];

const adminSettingsLinks: SidebarLinkItem[] = [
  { name: "Quản lý mật khẩu", href: "/admin/accounts", icon: KeyRound },
  { name: "Đổi mật khẩu", href: "/account/change-password", icon: KeyRound },
  { name: "Cấu hình trang chủ", href: "/admin/settings", icon: Globe },
  { name: "Nhật ký cập nhật", href: "/admin/personnel-logs", icon: ClockAlert },
];

const adminLinks: SidebarNavItem[] = [
  { name: "Tổng quan", href: "/admin", icon: LayoutDashboard, exact: true },
  { name: "Cơ sở kinh doanh", href: "/admin/facilities", icon: Building2 },
  { name: "Tổng hợp Báo cáo", icon: FileText, children: adminReportLinks },
  { name: "Cài đặt", icon: Settings, children: adminSettingsLinks },
];

const facilityLinks: SidebarNavItem[] = [
  { name: "Tổng quan", href: "/facility", icon: LayoutDashboard, exact: true },
  { name: "Thông tin chung cơ sở", href: "/facility/profile", icon: Building2 },
  { name: "Quản lý nhân sự", href: "/facility/personnel", icon: Users },
  { name: "Báo cáo ngưng HĐ", href: "/facility/closure", icon: PowerOff },
  { name: "Đổi mật khẩu", href: "/account/change-password", icon: KeyRound },
];

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  const isLinkActive = (link: SidebarLinkItem) =>
    pathname === link.href || (!link.exact && pathname.startsWith(`${link.href}/`));

  const links = role === "ADMIN" ? adminLinks : facilityLinks;

  return (
    <aside className="fixed top-4 left-4 z-40 w-[260px] h-[calc(100vh-32px)] transition-transform -translate-x-full sm:translate-x-0 rounded-3xl border border-white/40 bg-card/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden flex flex-col pointer-events-auto">
      <div className="h-full flex flex-col pt-8">
        <div className="px-8 mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-brand to-cyan-500 text-white shadow-sm">
            <ShieldPlus className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-heading font-extrabold tracking-tight text-foreground leading-tight">
            {role === "ADMIN" ? "Admin\nPortal" : "Dược Cơ Sở"}
          </h2>
        </div>

        <div className="flex-1 px-4 space-y-1.5 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;

            if (isDropdownItem(link)) {
              const isActive = link.children.some(isLinkActive);
              const isOpen = isActive || Boolean(openMenus[link.name]);

              return (
                <div key={link.name} className="space-y-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenMenus((current) => ({
                        ...current,
                        [link.name]: !current[link.name],
                      }))
                    }
                    className={cn(
                      "flex w-full items-center px-4 py-3 rounded-2xl text-sm font-semibold transition-all group relative",
                      isActive 
                        ? "text-brand" 
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-brand/10 to-transparent -z-10 animate-in fade-in" />
                    )}
                    <Icon className={cn("w-5 h-5 mr-3 flex-shrink-0 transition-colors", isActive ? "text-brand" : "text-muted-foreground group-hover:text-foreground")} strokeWidth={isActive ? 2.5 : 2} />
                    <span className="min-w-0 flex-1 text-left">{link.name}</span>
                    <ChevronDown className={cn("h-4 w-4 flex-shrink-0 transition-transform", isOpen && "rotate-180")} />
                  </button>

                  {isOpen && (
                    <div className="ml-7 space-y-1 border-l border-border/60 pl-3">
                      {link.children.map((child) => {
                        const ChildIcon = child.icon;
                        const childIsActive = isLinkActive(child);

                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={cn(
                              "flex items-center rounded-xl px-3 py-2 text-[13px] font-medium transition-all group relative",
                              childIsActive
                                ? "text-brand bg-brand/10"
                                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                            )}
                          >
                            <ChildIcon className={cn("w-4 h-4 mr-2.5 flex-shrink-0 transition-colors", childIsActive ? "text-brand" : "text-muted-foreground group-hover:text-foreground")} strokeWidth={childIsActive ? 2.5 : 2} />
                            <span className="min-w-0">{child.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = isLinkActive(link);
            
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center px-4 py-3 rounded-2xl text-sm font-semibold transition-all group relative",
                  isActive 
                    ? "text-brand" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                {isActive && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-brand/10 to-transparent -z-10 animate-in fade-in" />
                )}
                <Icon className={cn("w-5 h-5 mr-3 flex-shrink-0 transition-colors", isActive ? "text-brand" : "text-muted-foreground group-hover:text-foreground")} strokeWidth={isActive ? 2.5 : 2} />
                {link.name}
              </Link>
            )
          })}
        </div>

        <div className="p-4 mt-auto">
          <div className="p-1 rounded-2xl bg-muted/30">
            <form action={logoutAction}>
              <button className="flex w-full justify-center items-center px-4 py-3 text-sm font-semibold text-muted-foreground rounded-xl hover:bg-destructive hover:text-destructive-foreground transition-all group">
                <LogOut className="w-4 h-4 mr-2" />
                Đăng xuất
              </button>
            </form>
          </div>
        </div>
      </div>
    </aside>
  );
}
