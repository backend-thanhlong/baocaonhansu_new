import { getPersonnel } from "@/actions/personnel";
import { getFacilityReportDrafts } from "@/actions/report-drafts";
import { PersonnelTable } from "@/components/facility/personnel-table";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = {
  title: "Quản lý nhân sự | Cơ sở",
};

export default async function FacilityPersonnelPage() {
  const [personnel, resignationDrafts] = await Promise.all([
    getPersonnel(),
    getFacilityReportDrafts("PERSONNEL_RESIGNATION"),
  ]);
  const session = await auth();
  const facility = session?.user.facilityId
    ? await db.facility.findUnique({
        where: { id: session.user.facilityId },
        select: { status: true },
      })
    : null;
  const canMutate = facility?.status === "ACTIVE";

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {!canMutate && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Cơ sở đã ngừng hoạt động. Danh sách nhân sự chỉ còn chế độ xem.
        </div>
      )}
      <PersonnelTable
        personnel={personnel}
        canMutate={canMutate}
        resignationDrafts={resignationDrafts}
      />
    </div>
  );
}
