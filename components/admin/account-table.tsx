"use client";

import { useState, useTransition } from "react";
import { resetPassword } from "@/actions/account";
import { format } from "date-fns";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";

type Account = {
  id: string;
  username: string;
  role: "ADMIN" | "FACILITY";
  createdAt: Date | string;
  facility: { businessName: string } | null;
};

export function AccountTable({ accounts }: { accounts: Account[] }) {
  const [isPending, startTransition] = useTransition();
  const [resetId, setResetId] = useState<string | null>(null);

  const handleResetPassword = (id: string, username: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn đặt lại mật khẩu cho tài khoản "${username}" về mặc định không?`)) return;

    setResetId(id);
    startTransition(() => {
      resetPassword(id).then((res) => {
        if (res?.error) {
          toast.error(res.error);
        } else {
          toast.success(`Đã đặt lại mật khẩu thành công!`);
        }
        setResetId(null);
      });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Danh sách tài khoản</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-6 py-3 font-medium">Tên đăng nhập</th>
              <th className="px-6 py-3 font-medium">Vai trò</th>
              <th className="px-6 py-3 font-medium">Cơ sở đại diện</th>
              <th className="px-6 py-3 font-medium">Ngày tạo</th>
              <th className="px-6 py-3 font-medium text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {accounts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  Chưa có tài khoản nào
                </td>
              </tr>
            ) : (
              accounts.map((user) => (
                <tr key={user.id} className="hover:bg-slate-100/50 transition">
                  <td className="px-6 py-4 font-bold text-slate-700">{user.username}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-md text-xs font-bold ${user.role === 'ADMIN' ? 'bg-indigo-900/50 text-indigo-400' : 'bg-emerald-900/50 text-emerald-400'}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {user.facility ? user.facility.businessName : <span className="italic text-slate-600">Quản trị hệ thống</span>}
                  </td>
                  <td className="px-6 py-4">{format(new Date(user.createdAt), "dd/MM/yyyy HH:mm")}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleResetPassword(user.id, user.username)}
                      disabled={isPending && resetId === user.id}
                      className="inline-flex items-center text-xs font-medium text-amber-500 hover:text-amber-400 hover:bg-amber-900/20 px-3 py-1.5 rounded disabled:opacity-50 transition"
                      title="Thu hồi mật khẩu về mặc định (chính là tên đăng nhập)"
                    >
                      <KeyRound className="w-4 h-4 mr-1.5" />
                      {isPending && resetId === user.id ? "Đang xử lý..." : "Reset Pass"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
