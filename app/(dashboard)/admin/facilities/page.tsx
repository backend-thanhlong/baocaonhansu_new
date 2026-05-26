import { getFacilities } from "@/actions/facility";
import { FacilityTable } from "@/components/admin/facility-table";

export const metadata = {
  title: "Quản lý Cơ sở | Admin Dashboard",
};

export default async function AdminFacilitiesPage() {
  const facilities = await getFacilities();

  return (
    <div className="space-y-6">
      <FacilityTable facilities={facilities} />
    </div>
  );
}
