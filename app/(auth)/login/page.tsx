import { LoginForm } from "@/components/auth/login-form";
import Image from "next/image";

export const metadata = {
  title: "Đăng nhập | Hệ thống Kê khai Nhân sự Dược",
  description:
    "Sở Y tế Thành phố Cần Thơ - Phòng Quản lý Dịch vụ Y tế - Hệ thống kê khai nhân sự trong cơ sở kinh doanh Dược",
};

export default function LoginPage() {
  return (
    <div className="relative min-h-screen flex">
      {/* Left panel - decorative */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden bg-gradient-to-br from-[#0c3d6e] via-[#0e4d8a] to-[#1565a8]">
        {/* Layered pattern overlays */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />

        {/* Glowing orbs */}
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-cyan-400/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-10 w-64 h-64 bg-blue-300/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/3 w-40 h-40 bg-white/5 rounded-full blur-2xl" />

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full px-16">
          {/* Logo */}
          <div className="mb-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="relative">
              <div className="absolute inset-0 bg-white/20 rounded-full blur-xl scale-125" />
              <Image
                src="/logo-syt.png"
                alt="Logo Sở Y tế Cần Thơ"
                width={144}
                height={144}
                className="relative w-36 h-36 object-contain drop-shadow-2xl"
              />
            </div>
          </div>

          {/* Organization text */}
          <div className="text-center space-y-3 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-150">
            <h1 className="text-2xl font-extrabold text-white tracking-wide uppercase">
              Sở Y tế Thành phố Cần Thơ
            </h1>
            <div className="flex items-center gap-3 justify-center">
              <div className="w-12 h-[1px] bg-gradient-to-r from-transparent to-cyan-300/60" />
              <div className="w-2 h-2 rounded-full bg-cyan-300/60" />
              <div className="w-12 h-[1px] bg-gradient-to-l from-transparent to-cyan-300/60" />
            </div>
            <p className="text-lg font-semibold text-cyan-100 tracking-wide">
              Phòng Quản lý Dịch vụ Y tế
            </p>
          </div>

          {/* Divider */}
          <div className="w-24 h-[2px] bg-gradient-to-r from-transparent via-white/30 to-transparent my-8 animate-in fade-in duration-700 delay-300" />

          {/* System title */}
          <div className="text-center max-w-md animate-in fade-in slide-in-from-bottom-10 duration-700 delay-300">
            <h2 className="text-white/90 text-lg leading-relaxed font-medium">
              Hệ thống Kê khai Nhân sự <br />
              <span className="text-cyan-200 font-bold text-xl">
                trong Cơ sở Kinh doanh Dược
              </span>
            </h2>
          </div>

          {/* Bottom decorative element */}
          <div className="absolute bottom-12 left-0 right-0 flex justify-center animate-in fade-in duration-1000 delay-500">
            <div className="flex items-center gap-2 text-white/30 text-xs font-medium">
              <div className="w-8 h-[1px] bg-white/20" />
              <span>HEALTH DEPARTMENT OF CAN THO CITY</span>
              <div className="w-8 h-[1px] bg-white/20" />
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 relative overflow-hidden">
        {/* Subtle pattern */}
        <div className="absolute inset-0 opacity-[0.015]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%230c3d6e' fill-opacity='1'%3E%3Ccircle cx='1' cy='1' r='1'/%3E%3C/g%3E%3C/svg%3E")`,
        }} />

        {/* Glowing accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-100/40 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-cyan-50/40 to-transparent rounded-full blur-3xl" />

        <div className="w-full max-w-[420px] relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {/* Mobile logo - shown only on small screens */}
          <div className="flex flex-col items-center mb-8 lg:hidden">
            <Image
              src="/logo-syt.png"
              alt="Logo Sở Y tế Cần Thơ"
              width={80}
              height={80}
              className="w-20 h-20 object-contain mb-4"
            />
            <h2 className="text-base font-bold text-[#0c3d6e] text-center uppercase tracking-wide">
              Sở Y tế TP. Cần Thơ
            </h2>
            <p className="text-sm text-slate-500 text-center mt-1">
              Phòng Quản lý Dịch vụ Y tế
            </p>
          </div>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
