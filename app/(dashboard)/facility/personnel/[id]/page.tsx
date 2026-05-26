import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { getPersonnelById } from "@/actions/personnel";
import { getPersonnelChangeLogs } from "@/actions/personnel-update";
import { getSecureFileUrl } from "@/lib/file-links";
import { parsePersonnelAttachments } from "@/lib/personnel-attachments";
import {
  ArrowLeft,
  User,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Briefcase,
  FileText,
  AlertTriangle,
  RefreshCw,
  Clock,
} from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  await params;
  return { title: "Chi tiết Nhân sự | Cơ sở" };
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-1 py-3 border-b border-border/50 last:border-0">
      <span className="text-sm font-medium text-muted-foreground sm:w-48 shrink-0">{label}</span>
      <span className={`text-sm font-semibold text-foreground ${mono ? "font-mono" : ""}`}>
        {value || <span className="text-muted-foreground/60 font-normal italic">Không có</span>}
      </span>
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  children,
  accent,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="bg-card rounded-2xl border border-border/60 shadow-sm overflow-hidden">
      <div className={`flex items-center gap-3 px-6 py-4 border-b border-border/40 ${accent || "bg-muted/30"}`}>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-background shadow-sm">
          <Icon className="h-5 w-5 text-brand" strokeWidth={1.8} />
        </div>
        <h2 className="font-heading text-base font-bold tracking-tight">{title}</h2>
      </div>
      <div className="px-6 pb-2">{children}</div>
    </div>
  );
}

export default async function PersonnelDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const personnel = await getPersonnelById(resolvedParams.id);

  if (!personnel) {
    notFound();
  }

  const isResigned = personnel.status === "RESIGNED";
  const changeLogs = await getPersonnelChangeLogs(resolvedParams.id);
  const attachmentList = parsePersonnelAttachments(personnel.attachments);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/facility/personnel"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-brand transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách
        </Link>
      </div>

      {/* Hero Card */}
      <div className="relative overflow-hidden bg-card rounded-3xl border border-border/60 shadow-sm px-8 py-8">
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br from-brand/10 to-cyan-400/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-brand to-cyan-500 text-white text-3xl font-extrabold shadow-md shrink-0">
            {personnel.fullName.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="font-heading text-2xl font-extrabold tracking-tight">
                {personnel.fullName}
              </h1>
              {isResigned ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-600 border border-rose-200">
                  <AlertTriangle className="h-3 w-3" />
                  Đã nghỉ việc
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Đang làm việc
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {personnel.gender === "MALE" ? "Nam" : "Nữ"} &middot;{" "}
              {format(new Date(personnel.dateOfBirth), "dd/MM/yyyy")} &middot;{" "}
              <span className="font-mono">{personnel.idCardNumber}</span>
            </p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              Hồ sơ được tạo:{" "}
              {format(new Date(personnel.createdAt), "HH:mm - dd/MM/yyyy", { locale: vi })}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Thông tin cá nhân */}
        <SectionCard icon={User} title="Thông tin cá nhân">
          <InfoRow label="Họ và tên" value={personnel.fullName} />
          <InfoRow label="Giới tính" value={personnel.gender === "MALE" ? "Nam" : "Nữ"} />
          <InfoRow
            label="Ngày sinh"
            value={format(new Date(personnel.dateOfBirth), "dd/MM/yyyy")}
          />
          <InfoRow label="Số CCCD / CMND" value={personnel.idCardNumber} mono />
        </SectionCard>

        {/* Trình độ chuyên môn */}
        <SectionCard icon={GraduationCap} title="Trình độ chuyên môn">
          <InfoRow label="Trình độ" value={personnel.educationLevel} />
          <InfoRow
            label="Ngày tốt nghiệp"
            value={format(new Date(personnel.graduationDate), "dd/MM/yyyy")}
          />
          <InfoRow label="Nơi tốt nghiệp" value={personnel.graduationPlace} />
        </SectionCard>

        {/* Chứng chỉ hành nghề */}
        <SectionCard icon={ShieldCheck} title="Chứng chỉ hành nghề (CCHN)">
          <InfoRow
            label="Có CCHN"
            value={personnel.hasPracticeCert ? "Có" : "Không"}
          />
          {personnel.hasPracticeCert && (
            <>
              <InfoRow label="Số CCHN" value={personnel.practiceCertNumber} mono />
              <InfoRow
                label="Ngày cấp"
                value={
                  personnel.practiceCertDate
                    ? format(new Date(personnel.practiceCertDate), "dd/MM/yyyy")
                    : null
                }
              />
              <InfoRow label="Nơi cấp" value={personnel.practiceCertPlace} />
            </>
          )}
        </SectionCard>

        {/* Đào tạo liên tục (CME) */}
        <SectionCard icon={BookOpen} title="Đào tạo liên tục (CME)">
          <InfoRow
            label="Đã đào tạo lâm sàng"
            value={personnel.hasTraining ? "Có" : "Không"}
          />
          {personnel.hasTraining && (
            <>
              <InfoRow
                label="Ngày đào tạo"
                value={
                  personnel.trainingDate
                    ? format(new Date(personnel.trainingDate), "dd/MM/yyyy")
                    : null
                }
              />
              <InfoRow label="Nơi đào tạo" value={personnel.trainingPlace} />
            </>
          )}
        </SectionCard>

        {/* Thông tin làm việc */}
        <SectionCard icon={Briefcase} title="Thông tin làm việc">
          <InfoRow
            label="Ngày vào làm"
            value={format(new Date(personnel.employmentDate), "dd/MM/yyyy")}
          />
          <InfoRow
            label="Trạng thái"
            value={isResigned ? "Đã nghỉ việc" : "Đang làm việc"}
          />
          {isResigned && personnel.resignationRecord && (
            <>
              <InfoRow
                label="Ngày nghỉ việc"
                value={format(
                  new Date(personnel.resignationRecord.resignationDate),
                  "dd/MM/yyyy"
                )}
              />
              <InfoRow
                label="Lý do nghỉ việc"
                value={personnel.resignationRecord.reason}
              />
            </>
          )}
        </SectionCard>

        {/* Hồ sơ đính kèm */}
        <SectionCard icon={FileText} title="Hồ sơ đính kèm">
          <div className="py-3 space-y-3">
            {attachmentList.length > 0 ? (
              attachmentList.map((attachment, index) => (
                <a
                  key={`${attachment.objectName}-${index}`}
                  href={getSecureFileUrl(attachment.objectName, attachment.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={attachment.name}
                  className="flex min-w-0 items-center gap-3 rounded-xl border border-border/60 bg-muted/30 px-4 py-3 text-sm font-semibold text-brand hover:bg-brand/5 hover:border-brand/30 transition-all group"
                >
                  <FileText className="h-4 w-4 shrink-0" />
                  <span className="truncate">Hồ sơ đính kèm {index + 1}: {attachment.name}</span>
                  <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground group-hover:text-brand transition-colors">
                    Xem tệp →
                  </span>
                </a>
              ))
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-border/40 px-4 py-3 text-sm text-muted-foreground/60">
                <FileText className="h-4 w-4" />
                Hồ sơ đính kèm
                <span className="ml-auto text-xs italic">Chưa có tệp</span>
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pb-2">
        {!isResigned && (
          <Link
            href={`/facility/personnel/${personnel.id}/update`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md hover:bg-brand/90 transition-all active:scale-95"
          >
            <RefreshCw className="h-4 w-4" />
            Cập nhật CCHN / CME
          </Link>
        )}
        <Link
          href="/facility/personnel"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại
        </Link>
      </div>

      {/* Lịch sử cập nhật */}
      {changeLogs.length > 0 && (
        <SectionCard icon={Clock} title={`Lịch sử cập nhật (${changeLogs.length})`}>
          <div className="py-3 space-y-3">
            {changeLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-border/50 bg-muted/20 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand">
                    {log.changeType === "CCHN" ? "Chứng chỉ Hành nghề" : log.changeType === "CME" ? "Đào tạo Liên tục" : "CCHN + CME"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(log.createdAt), "HH:mm - dd/MM/yyyy", { locale: vi })}
                  </span>
                </div>
                {(log.changeType === "CCHN" || log.changeType === "BOTH") && (
                  <div className="text-sm space-y-1">
                    <p className="text-muted-foreground">
                      CCHN: <span className="text-muted-foreground/60 line-through">{log.oldHasPracticeCert ? log.oldPracticeCertNumber || "Có" : "Không"}</span>{" → "}
                      <span className="font-semibold text-foreground">{log.newPracticeCertNumber || "Có"}</span>
                    </p>
                    {log.newPracticeCertPlace && (
                      <p className="text-muted-foreground text-xs">Nơi cấp: {log.newPracticeCertPlace}</p>
                    )}
                  </div>
                )}
                {(log.changeType === "CME" || log.changeType === "BOTH") && (
                  <div className="text-sm space-y-1">
                    <p className="text-muted-foreground">
                      CME: <span className="text-muted-foreground/60 line-through">{log.oldHasTraining ? "Có" : "Không"}</span>{" → "}
                      <span className="font-semibold text-foreground">Có</span>
                    </p>
                    {log.newTrainingPlace && (
                      <p className="text-muted-foreground text-xs">Nơi ĐT: {log.newTrainingPlace}</p>
                    )}
                  </div>
                )}
                <a
                  href={getSecureFileUrl(log.proofFile, "Tệp chứng minh")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Xem tệp chứng minh
                </a>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <div className="pb-8" />
    </div>
  );
}
