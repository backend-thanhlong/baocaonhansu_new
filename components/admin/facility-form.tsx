"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { createFacility } from "@/actions/facility";
import { Save, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

type FacilityFormValues = {
  businessName: string;
  businessType: string;
  businessAddress: string;
  businessScope: string;
  licenseNumber: string;
  licenseDate: string;
  licensePlace: string;
  managerName: string;
  managerCertNumber: string;
  managerCertDate: string;
  managerCertPlace: string;
  password: string;
};

export function FacilityForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const form = useForm<FacilityFormValues>({
    defaultValues: {
      businessName: "",
      businessType: "",
      businessAddress: "",
      businessScope: "",
      licenseNumber: "",
      licenseDate: "",
      licensePlace: "",
      managerName: "",
      managerCertNumber: "",
      managerCertDate: "",
      managerCertPlace: "",
      password: "",
    }
  });

  const onSubmit = (values: FacilityFormValues) => {
    startTransition(() => {
      const formData = new FormData();
      Object.entries(values).forEach(([key, value]) => formData.append(key, value));
      
      createFacility(formData).then((res) => {
        if (res?.error) {
          toast.error(res.error);
        } else {
          toast.success("Thêm cơ sở thành công!");
          router.push("/admin/facilities");
        }
      });
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold">Thêm cơ sở mới</h2>
        <Link href="/admin/facilities" className="text-slate-500 hover:text-white flex items-center text-sm">
          <ArrowLeft className="w-4 h-4 mr-1" /> Quay lại
        </Link>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="font-semibold text-blue-400 border-b border-slate-200 pb-2">Thông tin cơ sở</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Tên cơ sở kinh doanh *</label>
              <input {...form.register("businessName", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Loại hình kinh doanh (Nhà thuốc, Quầy thuốc...) *</label>
              <input {...form.register("businessType", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Địa chỉ kinh doanh *</label>
              <input {...form.register("businessAddress", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phạm vi kinh doanh *</label>
              <input {...form.register("businessScope", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-blue-400 border-b border-slate-200 pb-2">Giấy phép & Chứng chỉ</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Số GĐKKD *</label>
                <input {...form.register("licenseNumber", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ngày cấp *</label>
                <input type="date" {...form.register("licenseDate", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none [color-scheme:light]" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Nơi cấp GĐKKD *</label>
              <input {...form.register("licensePlace", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            
            <h3 className="font-semibold text-blue-400 border-b border-slate-200 pb-2 pt-2">Người phụ trách chuyên môn</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Họ tên người phụ trách *</label>
              <input {...form.register("managerName", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Số CCHN *</label>
                <input {...form.register("managerCertNumber", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ngày cấp CCHN *</label>
                <input type="date" {...form.register("managerCertDate", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none [color-scheme:light]" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Nơi cấp CCHN *</label>
              <input {...form.register("managerCertPlace", { required: true })} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
        </div>
        
        <div className="pt-4 border-t border-slate-200">
          <div className="max-w-md space-y-4">
            <h3 className="font-semibold text-emerald-400">Tài khoản đăng nhập cơ sở</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Mật khẩu khởi tạo (Mặc định là Số GĐKKD)</label>
              <input type="password" {...form.register("password")} className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="Để trống để dùng Số GĐKKD làm mật khẩu" />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button type="submit" disabled={isPending} className="flex items-center px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition disabled:opacity-50">
            <Save className="w-4 h-4 mr-2" /> 
            {isPending ? "Đang lưu..." : "Lưu cơ sở"}
          </button>
        </div>
      </form>
    </div>
  );
}
