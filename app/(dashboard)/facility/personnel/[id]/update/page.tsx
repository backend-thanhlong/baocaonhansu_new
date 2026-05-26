import { notFound } from "next/navigation";
import { getPersonnelById } from "@/actions/personnel";
import { getFacilityReportDrafts } from "@/actions/report-drafts";
import { PersonnelUpdateForm } from "@/components/facility/personnel-update-form";
import { getDraftPersonnelId } from "@/lib/report-drafts";

export const metadata = {
  title: "Cập nhật CCHN/CME | Cơ sở",
};

export default async function PersonnelUpdatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const personnel = await getPersonnelById(resolvedParams.id);

  if (!personnel) {
    notFound();
  }

  if (personnel.status === "RESIGNED") {
    notFound();
  }

  const drafts = await getFacilityReportDrafts("PERSONNEL_CERT_UPDATE");
  const draft = drafts.find((item) => getDraftPersonnelId(item) === personnel.id) ?? null;

  return (
    <div className="py-2">
      <PersonnelUpdateForm
        personnel={{
          id: personnel.id,
          fullName: personnel.fullName,
          hasPracticeCert: personnel.hasPracticeCert,
          practiceCertNumber: personnel.practiceCertNumber,
          practiceCertDate: personnel.practiceCertDate,
          practiceCertPlace: personnel.practiceCertPlace,
          hasTraining: personnel.hasTraining,
          trainingDate: personnel.trainingDate,
          trainingPlace: personnel.trainingPlace,
        }}
        initialDraft={draft}
      />
    </div>
  );
}
