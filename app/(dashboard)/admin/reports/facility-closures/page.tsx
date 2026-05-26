import { getAdminFacilityClosureReports } from "@/actions/facility-closure";
import { FacilityClosureTable } from "@/components/admin/facility-closure-table";

export const metadata = {
  title: "Báo cáo ngưng hoạt động | Admin",
};

export default async function AdminFacilityClosuresPage() {
  const reports = await getAdminFacilityClosureReports();

  return (
    <div className="mx-auto max-w-7xl">
      <FacilityClosureTable reports={reports} />
    </div>
  );
}
