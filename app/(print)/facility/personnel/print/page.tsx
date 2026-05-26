import { format } from "date-fns";
import { getFacilityPersonnelPrintReport } from "@/actions/personnel";
import {
  PersonnelPrintActions,
  type PersonnelPrintStatus,
} from "@/components/facility/personnel-print-actions";

export const metadata = {
  title: "In báo cáo nhân sự | Cơ sở",
};

type PageProps = {
  searchParams: Promise<{ status?: string | string[] }>;
};

function getStatus(value: string | string[] | undefined): PersonnelPrintStatus {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (rawValue === "RESIGNED" || rawValue === "ALL") return rawValue;
  return "ACTIVE";
}

function formatDate(value?: Date | string | null) {
  if (!value) return "-";
  return format(new Date(value), "dd/MM/yyyy");
}

function yesNo(value: boolean) {
  return value ? "Có" : "Không";
}

export default async function FacilityPersonnelPrintPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const status = getStatus(query.status);
  const report = await getFacilityPersonnelPrintReport();
  const generatedAt = new Date();

  const activePersonnel = report.personnels.filter((person) => person.status === "ACTIVE");
  const resignedPersonnel = report.personnels.filter((person) => person.status === "RESIGNED");
  const selectedPersonnel =
    status === "ACTIVE"
      ? activePersonnel
      : status === "RESIGNED"
        ? resignedPersonnel
        : report.personnels;

  const reportTitle =
    status === "ACTIVE"
      ? "Danh sách nhân sự đang làm việc"
      : status === "RESIGNED"
        ? "Danh sách nhân sự đã nghỉ việc"
        : "Danh sách toàn bộ nhân sự";

  const renderTable = (
    rows: typeof report.personnels,
    options: { includeResignation: boolean; title?: string }
  ) => {
    const colSpan = options.includeResignation ? 18 : 16;

    return (
      <section className="print-section">
        {options.title && <h2 className="section-title">{options.title}</h2>}
        <table className="report-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Họ và tên</th>
              <th>Giới tính</th>
              <th>Ngày sinh</th>
              <th>Số CCCD</th>
              <th>Trình độ CM</th>
              <th>Ngày TN</th>
              <th>Nơi TN</th>
              <th>Có CCHN</th>
              <th>Số CCHN</th>
              <th>Cấp ngày</th>
              <th>Nơi cấp</th>
              <th>Đào tạo LS</th>
              <th>Ngày ĐT</th>
              <th>Nơi ĐT</th>
              <th>Ngày vào làm</th>
              {options.includeResignation && (
                <>
                  <th>Ngày nghỉ</th>
                  <th>Lý do</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="empty-row">
                  Không có nhân sự trong danh sách
                </td>
              </tr>
            ) : (
              rows.map((person, index) => (
                <tr key={person.id}>
                  <td className="text-center">{index + 1}</td>
                  <td className="font-medium">{person.fullName}</td>
                  <td className="text-center">{person.gender === "MALE" ? "Nam" : "Nữ"}</td>
                  <td>{formatDate(person.dateOfBirth)}</td>
                  <td>{person.idCardNumber}</td>
                  <td>{person.educationLevel}</td>
                  <td>{formatDate(person.graduationDate)}</td>
                  <td>{person.graduationPlace}</td>
                  <td className="text-center">{yesNo(person.hasPracticeCert)}</td>
                  <td>{person.practiceCertNumber || "-"}</td>
                  <td>{formatDate(person.practiceCertDate)}</td>
                  <td>{person.practiceCertPlace || "-"}</td>
                  <td className="text-center">{yesNo(person.hasTraining)}</td>
                  <td>{formatDate(person.trainingDate)}</td>
                  <td>{person.trainingPlace || "-"}</td>
                  <td>{formatDate(person.employmentDate)}</td>
                  {options.includeResignation && (
                    <>
                      <td>{formatDate(person.resignationRecord?.resignationDate)}</td>
                      <td>{person.resignationRecord?.reason || "-"}</td>
                    </>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    );
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <PersonnelPrintActions status={status} />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <article className="print-report bg-white p-8 shadow-sm">
          <style>{`
            @media print {
              @page {
                size: A4 landscape;
                margin: 8mm;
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

              .report-table {
                font-size: 8px;
              }

              .report-table th,
              .report-table td {
                padding: 2px 3px;
              }
            }

            .report-table {
              width: 100%;
              border-collapse: collapse;
              color: #0f172a;
              font-size: 10px;
              line-height: 1.25;
            }

            .report-table th,
            .report-table td {
              border: 1px solid #334155;
              padding: 5px 6px;
              vertical-align: top;
            }

            .report-table th {
              background: #e2e8f0;
              text-align: center;
              font-weight: 700;
            }

            .print-section {
              margin-top: 18px;
              break-inside: avoid;
            }

            .section-title {
              margin-bottom: 8px;
              font-size: 13px;
              font-weight: 700;
              text-transform: uppercase;
            }

            .empty-row {
              height: 36px;
              text-align: center;
              color: #64748b;
            }
          `}</style>

          <header className="space-y-5">
            <div className="grid grid-cols-2 gap-8 text-center text-sm font-semibold uppercase">
              <div>
                <p>Sở Y tế Thành phố Cần Thơ</p>
                <p className="mt-1">{report.businessName}</p>
              </div>
              <div>
                <p>Cộng hòa xã hội chủ nghĩa Việt Nam</p>
                <p className="mt-1 underline underline-offset-4">Độc lập - Tự do - Hạnh phúc</p>
              </div>
            </div>

            <div className="text-center">
              <h1 className="text-xl font-bold uppercase tracking-wide">Báo cáo danh sách nhân sự</h1>
              <p className="mt-1 text-sm font-semibold">{reportTitle}</p>
              <p className="mt-1 text-sm">Thời gian lập báo cáo: {format(generatedAt, "HH:mm dd/MM/yyyy")}</p>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-2 border border-slate-300 p-3 text-sm">
              <p>
                <span className="font-semibold">Tên cơ sở:</span> {report.businessName}
              </p>
              <p>
                <span className="font-semibold">Loại hình:</span> {report.businessType}
              </p>
              <p className="col-span-2">
                <span className="font-semibold">Địa chỉ:</span> {report.businessAddress}
              </p>
              <p className="col-span-2">
                <span className="font-semibold">Phạm vi kinh doanh:</span> {report.businessScope}
              </p>
              <p>
                <span className="font-semibold">Số GĐKKD:</span> {report.licenseNumber}
              </p>
              <p>
                <span className="font-semibold">Ngày cấp:</span> {formatDate(report.licenseDate)}
              </p>
              <p>
                <span className="font-semibold">Nơi cấp:</span> {report.licensePlace}
              </p>
              <p>
                <span className="font-semibold">Người phụ trách CM:</span> {report.managerName}
              </p>
            </div>
          </header>

          {status === "ALL" ? (
            <>
              {renderTable(activePersonnel, {
                includeResignation: false,
                title: `Nhân sự đang làm việc (${activePersonnel.length})`,
              })}
              {renderTable(resignedPersonnel, {
                includeResignation: true,
                title: `Nhân sự đã nghỉ việc (${resignedPersonnel.length})`,
              })}
            </>
          ) : (
            renderTable(selectedPersonnel, {
              includeResignation: status === "RESIGNED",
            })
          )}

          <footer className="mt-6 space-y-8 text-sm">
            <div className="grid grid-cols-3 gap-4">
              <p>
                <span className="font-semibold">Tổng nhân sự:</span> {selectedPersonnel.length}
              </p>
              <p>
                <span className="font-semibold">Đang làm việc:</span> {activePersonnel.length}
              </p>
              <p>
                <span className="font-semibold">Đã nghỉ việc:</span> {resignedPersonnel.length}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-16 pt-4 text-center">
              <div>
                <p className="font-semibold">Người lập biểu</p>
                <p className="mt-1 italic">(Ký, ghi rõ họ tên)</p>
              </div>
              <div>
                <p className="font-semibold">Đại diện cơ sở</p>
                <p className="mt-1 italic">(Ký, ghi rõ họ tên và đóng dấu nếu có)</p>
              </div>
            </div>
          </footer>
        </article>
      </div>
    </main>
  );
}
