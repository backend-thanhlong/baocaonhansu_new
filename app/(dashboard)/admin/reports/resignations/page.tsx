import { getAdminResignationReports } from "@/actions/admin-reports";
import { ResignationTable } from "@/components/admin/resignation-table";

export const metadata = {
  title: "Báo cáo nghỉ việc | Admin",
};

export default async function AdminResignationsPage() {
  const records = await getAdminResignationReports();

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <ResignationTable records={records} />
    </div>
  );
}
