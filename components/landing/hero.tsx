"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, FileText, Sparkles } from "lucide-react";
import { SiteSettings } from "@/actions/settings";

export function Hero({ settings }: { settings?: SiteSettings }) {
  const title = settings?.heroTitle || "Cổng Thông Tin Y Tế & Quản Lý Nhân Sự";
  const subtitle = settings?.heroSubtitle || "Nền tảng số hóa chuyên biệt dành cho các cơ sở dược phẩm. Quản lý chứng chỉ hành nghề, cập nhật CME, và báo cáo tức thời một cách an toàn và chuẩn xác tuyệt đối.";
  const announcement = settings?.announcementText || "Phiên bản chính thức của Sở Y Tế";

  return (
    <section className="relative overflow-hidden bg-background pt-32 pb-40 lg:pt-40 lg:pb-48">
      {/* Abstract Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-40 -right-32 w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-brand/20 to-cyan-400/20 blur-[120px] opacity-70 animate-pulse mix-blend-multiply dark:mix-blend-screen" style={{ animationDuration: '8s' }} />
        <div className="absolute top-40 -left-32 w-[500px] h-[500px] rounded-full bg-gradient-to-br from-indigo-500/10 to-brand/20 blur-[100px] opacity-60 mix-blend-multiply dark:mix-blend-screen" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay"></div>
      </div>

      <div className="container relative z-10 px-4 mx-auto max-w-6xl">
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center"
          >
            {announcement && (
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-4 py-1.5 text-sm font-medium text-brand shadow-sm backdrop-blur-md">
                <Sparkles className="h-4 w-4" />
                {announcement}
              </div>
            )}

            <h1 className="text-balance font-heading text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground leading-[1.1] max-w-5xl">
              {title.split(' ').map((word, i) => (
                <span key={i} className={i > 3 ? "gradient-heading" : ""}> {word}</span>
              ))}
            </h1>
            
            <p className="text-balance mt-8 max-w-3xl text-lg sm:text-xl text-muted-foreground leading-relaxed">
              {subtitle}
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
              <Link 
                href="/login" 
                className="group relative inline-flex h-14 w-full sm:w-auto items-center justify-center gap-2 overflow-hidden rounded-xl bg-brand px-8 text-base font-semibold text-white shadow-[0_0_40px_-10px_rgba(var(--brand),0.5)] transition-all hover:scale-105 hover:shadow-[0_0_60px_-15px_rgba(var(--brand),0.7)] active:scale-95"
              >
                <div className="absolute inset-0 flex h-full w-full justify-center [transform:skew(-12deg)_translateX(-150%)] group-hover:duration-1000 group-hover:[transform:skew(-12deg)_translateX(150%)]">
                  <div className="relative h-full w-8 bg-white/20" />
                </div>
                <span>Bắt Đầu Phiên Làm Việc</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              
              <Link 
                href="#" 
                className="inline-flex h-14 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border-2 border-input bg-background/50 backdrop-blur-md px-8 text-base font-semibold text-foreground transition-all hover:bg-accent hover:border-brand/30 hover:text-brand"
              >
                <FileText className="h-5 w-5" />
                Tài Liệu Hướng Dẫn
              </Link>
            </div>
            
            {/* Trust Indicator placeholder */}
            <div className="mt-20 pt-10 border-t border-border/50 max-w-4xl w-full flex flex-col items-center opacity-60">
              <p className="text-sm font-medium tracking-wider text-muted-foreground uppercase">Hệ thống bảo mật tiêu chuẩn cho dữ liệu y tế</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
