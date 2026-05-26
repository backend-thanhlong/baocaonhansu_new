import { getFacilityClosureOverview } from "@/actions/facility-closure";
import { getFacilityReportDrafts } from "@/actions/report-drafts";
import { ClosureReportPanel } from "@/components/facility/closure-report-panel";

export const metadata = {
  title: "Báo cáo ngưng hoạt động | Cơ sở",
};

export default async function FacilityClosurePage() {
  const [overview, drafts] = await Promise.all([
    getFacilityClosureOverview(),
    getFacilityReportDrafts("FACILITY_CLOSURE"),
  ]);

  return <ClosureReportPanel {...overview} initialDraft={drafts[0] ?? null} />;
}
