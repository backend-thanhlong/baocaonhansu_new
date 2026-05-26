import { format } from "date-fns";
import { redirect } from "next/navigation";
import { getFacilityReportDraftById } from "@/actions/report-drafts";
import { PersonnelDraftPrintActions } from "@/components/facility/personnel-draft-print-actions";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { PersonnelCreateDraftPayload } from "@/lib/report-drafts";

export const metadata = {
  title: "In báo cáo thêm nhân sự | Cơ sở",
};

type PageProps = {
  searchParams: Promise<{ draftId?: string | string[] }>;
};

function getSingleValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function formatDate(value?: Date | string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return format(date, "dd/MM/yyyy");
}

function yesNo(value: unknown) {
  return value === true || value === "true" ? "Có" : "Không";
}

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : "-";
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_1fr] border-b border-slate-200 py-2 last:border-b-0">
      <dt className="font-semibold text-slate-700">{label}</dt>
      <dd className="text-slate-950">{value}</dd>
    </div>
  );
}

export default async function PersonnelCreateDraftPrintPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const draftId = getSingleValue(query.draftId);

  if (!draftId) {
    redirect("/facility/personnel/create");
  }

  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    redirect("/login");
  }

  const [draft, facility] = await Promise.all([
    getFacilityReportDraftById(draftId, "PERSONNEL_CREATE"),
    db.facility.findUnique({
      where: { id: session.user.facilityId },
      select: {
        businessName: true,
        businessType: true,
        businessAddress: true,
        businessScope: true,
        licenseNumber: true,
        licenseDate: true,
        licensePlace: true,
        managerName: true,
        managerCertNumber: true,
        managerCertDate: true,
        managerCertPlace: true,
      },
    }),
  ]);

  if (!draft || !facility) {
    redirect("/facility/personnel/create");
  }

  const payload = draft.payload as PersonnelCreateDraftPayload;
  const generatedAt = new Date();
  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <PersonnelDraftPrintActions />

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <article className="print-report bg-white p-8 shadow-sm">
          <style>{`
            @media print {
              @page {
                size: A4 portrait;
                margin: 12mm;
              }

              html,
              body {
                background: #fff !important;
              }

              .print-controls {
                display: none !important;
              }

              .print-report {
                box-shadow: none !important;
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
              }
            }

            .signature-line {
              min-height: 90px;
            }
          `}</style>

          <header className="space-y-5">
            <div className="grid grid-cols-2 gap-8 text-center text-sm font-semibold uppercase">
              <div>
                <p>Sở Y tế Thành phố Cần Thơ</p>
                <p className="mt-1">{facility.businessName}</p>
              </div>
              <div>
                <p>Cộng hòa xã hội chủ nghĩa Việt Nam</p>
                <p className="mt-1 underline underline-offset-4">Độc lập - Tự do - Hạnh phúc</p>
              </div>
            </div>

            <div className="text-center">
              <h1 className="text-xl font-bold uppercase tracking-wide">
                Báo cáo bổ sung nhân sự cơ sở kinh doanh dược
              </h1>
              <p className="mt-1 text-sm">
                Thời gian lập báo cáo: {format(generatedAt, "HH:mm dd/MM/yyyy")}
              </p>
            </div>
          </header>

          <section className="mt-6 rounded-sm border border-slate-300 p-4 text-sm">
            <h2 className="mb-2 text-sm font-bold uppercase text-slate-800">Thông tin cơ sở</h2>
            <dl>
              <InfoRow label="Tên cơ sở" value={facility.businessName} />
              <InfoRow label="Loại hình" value={facility.businessType} />
              <InfoRow label="Địa chỉ" value={facility.businessAddress} />
              <InfoRow label="Phạm vi kinh doanh" value={facility.businessScope} />
              <InfoRow label="Số GĐKKD" value={facility.licenseNumber} />
              <InfoRow label="Ngày cấp GĐKKD" value={formatDate(facility.licenseDate)} />
              <InfoRow label="Nơi cấp GĐKKD" value={facility.licensePlace} />
              <InfoRow label="Người phụ trách CM" value={facility.managerName} />
              <InfoRow label="Số CCHN người phụ trách" value={facility.managerCertNumber} />
              <InfoRow label="Ngày cấp CCHN" value={formatDate(facility.managerCertDate)} />
              <InfoRow label="Nơi cấp CCHN" value={facility.managerCertPlace} />
            </dl>
          </section>

          <section className="mt-5 rounded-sm border border-slate-300 p-4 text-sm">
            <h2 className="mb-2 text-sm font-bold uppercase text-slate-800">Thông tin nhân sự bổ sung</h2>
            <dl>
              <InfoRow label="Họ và tên" value={text(payload.fullName)} />
              <InfoRow label="Giới tính" value={payload.gender === "MALE" ? "Nam" : "Nữ"} />
              <InfoRow label="Ngày sinh" value={formatDate(payload.dateOfBirth)} />
              <InfoRow label="Số CCCD / CMND" value={text(payload.idCardNumber)} />
              <InfoRow label="Trình độ chuyên môn" value={text(payload.educationLevel)} />
              <InfoRow label="Ngày tốt nghiệp" value={formatDate(payload.graduationDate)} />
              <InfoRow label="Nơi tốt nghiệp" value={text(payload.graduationPlace)} />
              <InfoRow label="Ngày bắt đầu làm việc" value={formatDate(payload.employmentDate)} />
              <InfoRow label="Đã có CCHN" value={yesNo(payload.hasPracticeCert)} />
              <InfoRow label="Số CCHN" value={text(payload.practiceCertNumber)} />
              <InfoRow label="Ngày cấp CCHN" value={formatDate(payload.practiceCertDate)} />
              <InfoRow label="Nơi cấp CCHN" value={text(payload.practiceCertPlace)} />
              <InfoRow label="Đã đào tạo/tập huấn" value={yesNo(payload.hasTraining)} />
              <InfoRow label="Ngày đào tạo" value={formatDate(payload.trainingDate)} />
              <InfoRow label="Nơi đào tạo" value={text(payload.trainingPlace)} />
            </dl>
          </section>

          <section className="mt-5 rounded-sm border border-slate-300 p-4 text-sm">
            <h2 className="mb-2 text-sm font-bold uppercase text-slate-800">Hồ sơ đính kèm</h2>
            {draft.attachments.length === 0 ? (
              <p className="text-slate-500">Chưa có tệp đính kèm trong bản nháp.</p>
            ) : (
              <ul className="list-disc space-y-1 pl-5 text-slate-700">
                {draft.attachments.map((attachment) => (
                  <li key={attachment.objectName}>{attachment.name}</li>
                ))}
              </ul>
            )}
          </section>

          <footer className="mt-8 space-y-8 text-sm">
            <p>
              Cơ sở cam kết các thông tin kê khai và hồ sơ đính kèm là đúng sự thật, chịu trách
              nhiệm trước pháp luật về nội dung báo cáo.
            </p>

            <div className="grid grid-cols-2 gap-16 pt-4 text-center">
              <div>
                <p className="font-semibold">Người lập báo cáo</p>
                <p className="mt-1 italic">(Ký, ghi rõ họ tên)</p>
                <div className="signature-line" />
              </div>
              <div>
                <p className="font-semibold">Đại diện cơ sở</p>
                <p className="mt-1 italic">(Ký, ghi rõ họ tên và đóng dấu nếu có)</p>
                <div className="signature-line" />
              </div>
            </div>
          </footer>
        </article>
      </div>
    </main>
  );
}
