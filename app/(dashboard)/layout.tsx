import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/shared/sidebar";
import { Navbar } from "@/components/shared/navbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role as "ADMIN" | "FACILITY";
  const name = session.user.name || "User";

  return (
    <div className="relative min-h-screen bg-muted/30 text-foreground selection:bg-brand/30">
      {/* Dashboard Ambient Background */}
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none"></div>

      {/* Desktop Sidebar (hidden on mobile) */}
      <div className="hidden sm:block z-40 relative">
        <Sidebar role={role} />
      </div>

      <div className="relative z-10 flex flex-col sm:pl-[280px] min-h-screen transition-all duration-300">
        <Navbar role={role} name={name} />
        
        <main className="flex-1 p-4 sm:p-8 w-full mx-auto">
          <div className="fade-in animate-in slide-in-from-bottom-4 duration-500 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
