import { ChangePasswordForm } from "@/components/account/change-password-form";
import { auth } from "@/lib/auth";
import { KeyRound, UserRound } from "lucide-react";

export const metadata = {
  title: "Đổi mật khẩu | Tài khoản",
};

export default async function ChangePasswordPage() {
  const session = await auth();
  const username = session?.user?.name || "Tài khoản";
  const role = session?.user?.role === "ADMIN" ? "Quản trị hệ thống" : "Tài khoản cơ sở";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <KeyRound className="h-3.5 w-3.5" />
            Bảo mật tài khoản
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Đổi mật khẩu</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Cập nhật mật khẩu đăng nhập định kỳ để bảo vệ dữ liệu báo cáo nhân sự của đơn vị.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <UserRound className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">{username}</p>
              <p className="text-xs font-medium text-slate-500">{role}</p>
            </div>
          </div>
        </div>
      </div>

      <ChangePasswordForm />
    </div>
  );
}
