import { FacilityForm } from "@/components/admin/facility-form";

export const metadata = {
  title: "Thêm cơ sở mới | Admin",
};

export default function CreateFacilityPage() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <FacilityForm />
    </div>
  );
}
