"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { getSiteSettings, updateSiteSettings, SiteSettings } from "@/actions/settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function HomepageSettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<SiteSettings>();

  useEffect(() => {
    getSiteSettings().then((data) => {
      reset(data);
      setIsLoading(false);
    });
  }, [reset]);

  const onSubmit = async (data: SiteSettings) => {
    try {
      await updateSiteSettings(data);
      toast.success("Cập nhật cấu hình thành công!");
    } catch {
      toast.error("Có lỗi xảy ra khi cập nhật!");
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Đang tải cấu hình...</div>;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Cấu hình Trang chủ (Public)</h1>
        <p className="text-muted-foreground">Thay đổi nội dung hiển thị ở trang chủ dành cho người dùng chưa đăng nhập.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Nội dung chính (Hero Section)</CardTitle>
            <CardDescription>Cấu hình tiêu đề và đoạn văn giới thiệu chính.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tiêu đề chính (Title)</label>
              <Input 
                {...register("heroTitle")} 
                placeholder="VD: Cổng Thông Tin Quản Lý Nhân Sự Hành Nghề Dược"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Tiêu đề phụ (Subtitle/Description)</label>
              <Textarea 
                {...register("heroSubtitle")} 
                placeholder="VD: Hệ thống toàn diện hỗ trợ các cơ sở..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Thông báo nổi bật (Announcement)</label>
              <Input 
                {...register("announcementText")} 
                placeholder="VD: Hệ thống chính thức Sở Y Tế"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chân trang và Liên hệ (Footer)</CardTitle>
            <CardDescription>Cấu hình thông tin hỗ trợ kỹ thuật và liên hệ trực tiếp.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Email Hỗ Trợ</label>
                <Input 
                  {...register("contactEmail")} 
                  type="email"
                  placeholder="VD: hotro@syt.gov.vn"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Số Điện Thoại (Hotline)</label>
                <Input 
                  {...register("contactPhone")} 
                  placeholder="VD: 1900 1234"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSubmitting} className="w-full md:w-auto px-8">
            {isSubmitting ? "Đang cập nhật..." : "Lưu Thay Đổi"}
          </Button>
        </div>
      </form>
    </div>
  );
}
