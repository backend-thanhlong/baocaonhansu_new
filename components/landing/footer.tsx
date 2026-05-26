import Link from "next/link";
import { PillIcon } from "lucide-react";
import { SiteSettings } from "@/actions/settings";

export function Footer({ settings }: { settings?: SiteSettings }) {
  const email = settings?.contactEmail || "hotro@syt.gov.vn";
  const phone = settings?.contactPhone || "1900 1234";

  return (
    <footer className="footer bg-background border-t py-12 text-sm text-muted-foreground">
      <div className="container mx-auto px-4 max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <Link href="/" className="flex items-center gap-2 mb-4 text-brand">
            <PillIcon className="h-6 w-6" />
            <span className="font-heading font-bold text-lg text-foreground">
              QLHN Dược
            </span>
          </Link>
          <p className="max-w-xs leading-relaxed">
            Hệ thống Quản lý Nhân sự Cơ sở Dược phẩm chính thức. Hỗ trợ theo dõi, quản lý và báo cáo định kỳ theo quy định của Sở Y Tế.
          </p>
        </div>

        <div>
           <h3 className="font-bold text-foreground mb-4">Hỗ Trợ & Hướng Dẫn</h3>
           <ul className="space-y-2">
             <li><Link href="#" className="hover:text-foreground hover:underline">Tài liệu HDSD</Link></li>
             <li><Link href="#" className="hover:text-foreground hover:underline">Văn bản Pháp quy</Link></li>
             <li><Link href="#" className="hover:text-foreground hover:underline">Câu hỏi thường gặp (FAQ)</Link></li>
           </ul>
        </div>

        <div>
           <h3 className="font-bold text-foreground mb-4">Liên Hệ</h3>
           <address className="not-italic space-y-2">
             <p>Hotline Hỗ trợ Kỹ thuật: <span className="font-medium text-foreground">{phone}</span></p>
             <p>Email: <a href={`mailto:${email}`} className="text-brand hover:underline">{email}</a></p>
             <p>Địa chỉ: Số 1, Đường Y Tế, Phường X, Quận Y</p>
           </address>
        </div>
      </div>
      
      <div className="container mx-auto px-4 max-w-6xl mt-12 pt-8 border-t border-border/40 flex flex-col md:flex-row items-center justify-between gap-4">
        <p>&copy; {new Date().getFullYear()} Sở Y Tế. Mọi quyền được bảo lưu.</p>
        <div className="flex gap-4">
           <Link href="#" className="hover:text-foreground">Chính sách bảo mật</Link>
           <Link href="#" className="hover:text-foreground">Điều khoản sử dụng</Link>
        </div>
      </div>
    </footer>
  );
}
