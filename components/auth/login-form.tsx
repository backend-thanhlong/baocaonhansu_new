"use client";

import { useState, useTransition } from "react";
import { Lock, User, Eye, EyeOff, LogIn, ShieldCheck } from "lucide-react";
import { loginAction } from "@/actions/auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const loginSchema = z.object({
  username: z.string().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const [error, setError] = useState<string | undefined>();
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = (values: LoginValues) => {
    setError(undefined);
    startTransition(() => {
      const formData = new FormData();
      formData.append("username", values.username);
      formData.append("password", values.password);

      loginAction(formData).then((data) => {
        if (data?.error) {
          setError(data.error);
        }
      });
    });
  };

  return (
    <div className="w-full">
      {/* Card */}
      <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] border border-slate-100/80 overflow-hidden">
        {/* Header strip */}
        <div className="h-1.5 bg-gradient-to-r from-[#0c3d6e] via-[#1565a8] to-cyan-500" />

        <div className="p-8 sm:p-10">
          {/* Title section */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0c3d6e] to-[#1565a8] shadow-lg shadow-blue-900/20 mb-4">
              <ShieldCheck className="w-7 h-7 text-white" strokeWidth={1.8} />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-800 mb-1.5">
              Đăng nhập Hệ thống
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              Kê khai nhân sự cơ sở kinh doanh Dược
            </p>
          </div>

          {/* Form */}
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            {/* Username field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Tên đăng nhập
              </label>
              <div className="relative group">
                <input
                  {...form.register("username")}
                  disabled={isPending}
                  className="w-full pl-4 pr-4 py-3.5 bg-slate-50/80 border border-slate-200 rounded-xl 
                    focus:bg-white focus:ring-[3px] focus:ring-[#0c3d6e]/10 focus:border-[#0c3d6e]/40 
                    outline-none transition-all duration-200 disabled:opacity-50 
                    text-slate-900 placeholder:text-slate-400 text-sm"
                  placeholder="Nhập số giấy phép kinh doanh (Số GĐKKD)"
                />
              </div>
              {form.formState.errors.username && (
                <p className="text-xs font-medium text-rose-500 flex items-center gap-1 pl-1">
                  <span className="w-1 h-1 rounded-full bg-rose-500" />
                  {form.formState.errors.username.message}
                </p>
              )}
            </div>

            {/* Password field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Mật khẩu
              </label>
              <div className="relative group">
                <input
                  {...form.register("password")}
                  disabled={isPending}
                  type={showPassword ? "text" : "password"}
                  className="w-full pl-4 pr-12 py-3.5 bg-slate-50/80 border border-slate-200 rounded-xl 
                    focus:bg-white focus:ring-[3px] focus:ring-[#0c3d6e]/10 focus:border-[#0c3d6e]/40 
                    outline-none transition-all duration-200 disabled:opacity-50 
                    text-slate-900 placeholder:text-slate-400 text-sm"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-all"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-xs font-medium text-rose-500 flex items-center gap-1 pl-1">
                  <span className="w-1 h-1 rounded-full bg-rose-500" />
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            {/* Error message */}
            {error && (
              <div className="flex items-center gap-3 p-4 text-sm font-medium text-rose-700 bg-rose-50 rounded-xl border border-rose-100 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 shrink-0">
                  <span className="text-base">⚠</span>
                </div>
                <span>{error}</span>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={isPending}
              className="w-full py-3.5 font-bold text-white text-sm
                bg-gradient-to-r from-[#0c3d6e] to-[#1565a8] 
                hover:from-[#0a3560] hover:to-[#135a96]
                rounded-xl shadow-lg shadow-blue-900/20
                focus:ring-4 focus:ring-[#0c3d6e]/20 
                transition-all duration-200
                disabled:opacity-70 disabled:cursor-not-allowed 
                flex items-center justify-center gap-2
                active:scale-[0.98]"
            >
              {isPending ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Đang xác thực...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Đăng nhập
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Footer text */}
      <p className="text-center text-xs text-slate-400 mt-6 leading-relaxed">
        Hệ thống thuộc quản lý của <br className="sm:hidden" />
        <span className="font-semibold text-slate-500">Sở Y tế Thành phố Cần Thơ</span>
      </p>
    </div>
  );
}
