"use client";

import { FormEvent, useState, useTransition } from "react";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { changeOwnPassword } from "@/actions/account";

type PasswordField = "currentPassword" | "newPassword" | "confirmPassword";

type FormState = Record<PasswordField, string>;

const initialFormState: FormState = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function PasswordInput({
  id,
  label,
  value,
  visible,
  autoComplete,
  placeholder,
  onChange,
  onToggle,
}: {
  id: PasswordField;
  label: string;
  value: string;
  visible: boolean;
  autoComplete: string;
  placeholder: string;
  onChange: (field: PasswordField, value: string) => void;
  onToggle: (field: PasswordField) => void;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Lock className="h-4 w-4 text-slate-400" />
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(id, event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
          required
        />
        <button
          type="button"
          onClick={() => onToggle(id)}
          className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function ChangePasswordForm() {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [visibleFields, setVisibleFields] = useState<Record<PasswordField, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [isPending, startTransition] = useTransition();

  const updateField = (field: PasswordField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const toggleField = (field: PasswordField) => {
    setVisibleFields((current) => ({ ...current, [field]: !current[field] }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    startTransition(() => {
      changeOwnPassword(form).then((result) => {
        if (result?.error) {
          toast.error(result.error);
          return;
        }

        toast.success("Đã đổi mật khẩu thành công");
        setForm(initialFormState);
        setVisibleFields({
          currentPassword: false,
          newPassword: false,
          confirmPassword: false,
        });
      });
    });
  };

  return (
    <form onSubmit={handleSubmit} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-slate-50 px-6 py-5">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Cập nhật mật khẩu đăng nhập</h2>
            <p className="mt-1 text-sm text-slate-500">
              Nhập mật khẩu hiện tại để xác nhận trước khi đặt mật khẩu mới.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-6 py-6">
        <PasswordInput
          id="currentPassword"
          label="Mật khẩu hiện tại"
          value={form.currentPassword}
          visible={visibleFields.currentPassword}
          autoComplete="current-password"
          placeholder="Nhập mật khẩu đang sử dụng"
          onChange={updateField}
          onToggle={toggleField}
        />
        <PasswordInput
          id="newPassword"
          label="Mật khẩu mới"
          value={form.newPassword}
          visible={visibleFields.newPassword}
          autoComplete="new-password"
          placeholder="Tối thiểu 6 ký tự"
          onChange={updateField}
          onToggle={toggleField}
        />
        <PasswordInput
          id="confirmPassword"
          label="Nhập lại mật khẩu mới"
          value={form.confirmPassword}
          visible={visibleFields.confirmPassword}
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu mới"
          onChange={updateField}
          onToggle={toggleField}
        />

        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Mật khẩu mới nên khác mật khẩu mặc định do quản trị cấp và không chia sẻ cho người khác.
        </div>
      </div>

      <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-4">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" />
          {isPending ? "Đang cập nhật..." : "Đổi mật khẩu"}
        </button>
      </div>
    </form>
  );
}
