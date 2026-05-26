import { getChangeLogs } from "@/actions/personnel-update";
import { getSecureFileUrl } from "@/lib/file-links";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import {
  Clock,
  ShieldCheck,
  BookOpen,
  FileText,
  ArrowRight,
} from "lucide-react";

export const metadata = {
  title: "Nhật ký cập nhật | Admin",
};

export default async function PersonnelLogsPage() {
  const logs = await getChangeLogs(100);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight">
          Nhật ký Cập nhật CCHN / CME
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Theo dõi mọi thay đổi CCHN và Đào tạo liên tục từ các cơ sở.
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="bg-card border border-border/60 rounded-2xl p-12 text-center">
          <Clock className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-muted-foreground font-semibold">
            Chưa có bản cập nhật nào.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border/60 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground whitespace-nowrap">
                    Thời gian
                  </th>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground whitespace-nowrap">
                    Cơ sở
                  </th>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground whitespace-nowrap">
                    Nhân sự
                  </th>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground whitespace-nowrap">
                    Loại
                  </th>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground whitespace-nowrap">
                    Thay đổi
                  </th>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground whitespace-nowrap text-center">
                    Tệp chứng minh
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-muted/20 transition"
                  >
                    <td className="px-5 py-4 whitespace-nowrap text-xs text-muted-foreground">
                      {format(new Date(log.createdAt), "HH:mm\ndd/MM/yyyy", {
                        locale: vi,
                      })}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-semibold text-foreground max-w-[200px] truncate" title={log.facilityName}>
                      {log.facilityName}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-medium">
                      {log.personnelName}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                          log.changeType === "CCHN"
                            ? "bg-brand/10 text-brand"
                            : log.changeType === "CME"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-violet-100 text-violet-700"
                        }`}
                      >
                        {log.changeType === "CCHN" ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : log.changeType === "CME" ? (
                          <BookOpen className="h-3.5 w-3.5" />
                        ) : (
                          <>
                            <ShieldCheck className="h-3 w-3" />
                            <span>+</span>
                            <BookOpen className="h-3 w-3" />
                          </>
                        )}
                        {log.changeType}
                      </span>
                    </td>
                    <td className="px-5 py-4 max-w-[300px]">
                      <div className="space-y-1">
                        {(log.changeType === "CCHN" ||
                          log.changeType === "BOTH") && (
                          <p className="text-xs text-muted-foreground">
                            CCHN:{" "}
                            <span className="line-through text-muted-foreground/50">
                              {log.oldHasPracticeCert
                                ? log.oldPracticeCertNumber || "Có"
                                : "Không"}
                            </span>
                            <ArrowRight className="inline h-3 w-3 mx-1" />
                            <span className="font-semibold text-foreground">
                              {log.newPracticeCertNumber || "Có"}
                            </span>
                          </p>
                        )}
                        {(log.changeType === "CME" ||
                          log.changeType === "BOTH") && (
                          <p className="text-xs text-muted-foreground">
                            CME:{" "}
                            <span className="line-through text-muted-foreground/50">
                              {log.oldHasTraining ? "Có" : "Không"}
                            </span>
                            <ArrowRight className="inline h-3 w-3 mx-1" />
                            <span className="font-semibold text-foreground">
                              Có
                              {log.newTrainingPlace
                                ? ` (${log.newTrainingPlace})`
                                : ""}
                            </span>
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-center">
                      <a
                        href={getSecureFileUrl(log.proofFile, "Tệp chứng minh")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                      >
                        <FileText className="h-4 w-4" />
                        Xem tệp
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
