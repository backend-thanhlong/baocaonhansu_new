import { PersonnelForm } from "@/components/facility/personnel-form";
import { getFacilityReportDrafts } from "@/actions/report-drafts";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = {
  title: "Thêm nhân sự mới | Báo Cáo Y Tế",
};

export default async function CreatePersonnelPage() {
  const session = await auth();
  const facility = session?.user.facilityId
    ? await db.facility.findUnique({
        where: { id: session.user.facilityId },
        select: { status: true },
      })
    : null;

  if (facility?.status !== "ACTIVE") {
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        Cơ sở đã ngừng hoạt động nên không thể báo cáo nhân sự mới.
      </div>
    );
  }

  const drafts = await getFacilityReportDrafts("PERSONNEL_CREATE");

  return (
    <div className="max-w-4xl mx-auto py-2">
      <PersonnelForm initialDraft={drafts[0] ?? null} />
    </div>
  );
}
