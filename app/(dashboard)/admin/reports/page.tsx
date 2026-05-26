import { getAdminPersonnelReports } from "@/actions/admin-reports";
import { ReportTable } from "@/components/admin/report-table";

export const metadata = {
  title: "Báo cáo tổng hợp | Admin",
};

type PageProps = {
  searchParams: Promise<{
    page?: string | string[];
    pageSize?: string | string[];
    q?: string | string[];
    status?: string | string[];
    cert?: string | string[];
  }>;
};

type StatusFilter = "ALL" | "ACTIVE" | "RESIGNED";
type CertFilter = "ALL" | "YES" | "NO";

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | string[] | undefined) {
  const parsed = Number(firstValue(value));
  if (!Number.isFinite(parsed) || parsed < 1) return undefined;
  return Math.floor(parsed);
}

function parseStatus(value: string | string[] | undefined): StatusFilter {
  const raw = firstValue(value);
  if (raw === "ACTIVE" || raw === "RESIGNED") return raw;
  return "ALL";
}

function parseCert(value: string | string[] | undefined): CertFilter {
  const raw = firstValue(value);
  if (raw === "YES" || raw === "NO") return raw;
  return "ALL";
}

export default async function AdminReportsPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const filters = {
    search: firstValue(query.q)?.trim() || "",
    status: parseStatus(query.status),
    cert: parseCert(query.cert),
    page: parsePositiveInt(query.page) ?? 1,
    pageSize: parsePositiveInt(query.pageSize) ?? 20,
  };
  const report = await getAdminPersonnelReports(filters);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <ReportTable
        personnel={report.items}
        filters={{
          search: filters.search,
          status: filters.status,
          cert: filters.cert,
        }}
        pagination={{
          page: report.page,
          pageSize: report.pageSize,
          total: report.total,
          totalPages: report.totalPages,
        }}
        stats={report.stats}
      />
    </div>
  );
}
