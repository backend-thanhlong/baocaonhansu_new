"use client";

import { Menu } from "lucide-react";
import { useState } from "react";
import { Sidebar } from "./sidebar";
import { NotificationBell } from "./notification-bell";

export function Navbar({ role, name }: { role: "ADMIN" | "FACILITY", name: string }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <div className="sticky top-0 z-30 pt-4 px-4 sm:px-8 pointer-events-none">
        <header className="flex h-16 w-full items-center justify-between rounded-2xl border border-white/20 bg-background/60 px-4 sm:px-6 backdrop-blur-xl shadow-sm pointer-events-auto transition-all">
          <div className="flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center rounded-xl p-2.5 text-muted-foreground hover:bg-muted/80 hover:text-foreground focus:outline-none transition-colors sm:hidden"
            >
              <span className="sr-only">Mở menu</span>
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            
            <div className="hidden sm:block ml-2">
              <h1 className="text-sm font-bold text-foreground tracking-tight">
                Dashboard &gt; {role === "ADMIN" ? "Quản Trị" : "Cơ Sở Dược"}
              </h1>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <NotificationBell />
            <div className="flex flex-col items-end hidden sm:flex">
              <span className="text-sm font-bold text-foreground">{name}</span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {role === "ADMIN" ? "System Admin" : "Facility User"}
              </span>
            </div>
            <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-brand to-cyan-500 shadow-inner flex items-center justify-center text-white font-bold text-sm tracking-wider">
              {name.charAt(0)}
            </div>
          </div>
        </header>
      </div>

      {/* Mobile sidebar overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-foreground/20 sm:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      {/* Mobile sidebar content container */}
      <div className={`fixed inset-y-0 left-0 z-50 w-[280px] transform transition-transform duration-300 ease-out sm:hidden ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="h-full bg-background">
          <Sidebar role={role} />
        </div>
      </div>
    </>
  );
}
