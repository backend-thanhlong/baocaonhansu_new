"use client";

import Link from "next/link";
import { ShieldPlus, LogIn } from "lucide-react";
import { motion } from "framer-motion";

export function Navbar() {
  return (
    <motion.header 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-6 left-0 right-0 z-50 flex justify-center px-4"
    >
      <div className="glass flex h-16 w-full max-w-5xl items-center justify-between rounded-full px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-brand to-cyan-500 text-white shadow-md transition-transform group-hover:scale-105">
            <ShieldPlus className="h-5 w-5" />
          </div>
          <span className="hidden sm:inline-block font-heading font-extrabold text-lg sm:text-xl text-foreground tracking-tight">
            Quản Lý Hành Nghề Dược
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-muted-foreground">
          <Link href="#tinh-nang" className="hover:text-brand transition-colors">Đặc điểm</Link>
          <Link href="#thong-bao" className="hover:text-brand transition-colors">Hướng dẫn</Link>
        </nav>

        <div className="flex items-center gap-4">
          <Link 
            href="/login" 
            className="group inline-flex h-10 items-center justify-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background shadow-md transition-all hover:bg-brand hover:text-white hover:shadow-lg active:scale-95"
          >
            Đăng Nhập
            <LogIn className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </motion.header>
  );
}
