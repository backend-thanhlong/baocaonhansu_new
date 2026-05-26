"use client";

import { motion } from "framer-motion";
import { Users, ClockAlert, FileSpreadsheet, ShieldCheck } from "lucide-react";

const features = [
  {
    title: "Quản Lý Tập Trung",
    description: "Theo dõi toàn bộ danh sách Dược sĩ, trạng thái làm việc tại cơ sở trên một giao diện duy nhất.",
    icon: Users,
  },
  {
    title: "Cảnh Báo Hạn CCHN",
    description: "Nhận biết kịp thời các nhân sự sắp hết hạn hoặc thiếu giờ đào tạo liên tục (CME).",
    icon: ClockAlert,
  },
  {
    title: "Báo Cáo Tự Động",
    description: "Kết xuất biểu mẫu tăng/giảm nhân sự chuyên môn theo chuẩn trực tiếp từ hệ thống.",
    icon: FileSpreadsheet,
  },
  {
    title: "Bảo Mật & Trực Tiếp",
    description: "Dữ liệu gửi thẳng đến hệ thống lưu trữ của Cơ quan, đảm bảo an toàn tuyệt đối.",
    icon: ShieldCheck,
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

export function Features() {
  return (
    <section id="tinh-nang" className="relative py-32 bg-background">
      {/* Background radial gradient wrapper for contrast */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_top,oklch(var(--brand)/0.05),transparent_60%)]"></div>
      
      <div className="container relative z-10 mx-auto px-4 max-w-7xl">
        <div className="text-center mb-20">
          <h2 className="font-heading text-4xl md:text-5xl font-extrabold tracking-tight mb-6">
            Lợi ích tuyệt vời của <span className="text-brand">Số hóa Y tế</span>
          </h2>
          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto text-balance">
            Giải pháp chuyên biệt giúp giảm thiểu thủ tục hành chính, minh bạch thông tin và nâng tầm quản lý nhân sự tại cơ sở dược.
          </p>
        </div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div 
                key={idx} 
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="group relative h-full"
              >
                {/* Glow behind card */}
                <div className="absolute -inset-0.5 rounded-3xl bg-gradient-to-br from-brand/20 to-cyan-500/20 blur-xl opacity-0 group-hover:opacity-100 transition duration-500" />
                
                <div className="relative h-full flex flex-col p-8 rounded-3xl glass transition-all duration-300 hover:-translate-y-2 hover:border-brand/40">
                  <div className="mb-6 inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-br from-brand/10 to-transparent text-brand shadow-sm">
                    <Icon className="h-7 w-7" strokeWidth={1.5} />
                  </div>
                  
                  <h3 className="font-heading text-xl font-bold mb-3 tracking-tight">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed flex-1">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
