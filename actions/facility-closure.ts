"use server";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { tryNotifyAdmins, tryNotifyFacilityUser } from "@/lib/notifications";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const AUTO_CLOSURE_RESIGNATION_REASON = "Cơ sở ngưng hoạt động";

function normalizeOptional(value: FormDataEntryValue | null) {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > 0 ? text : null;
}

export async function getFacilityClosureOverview() {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    throw new Error("Unauthorized");
  }

  const facilityId = session.user.facilityId;

  const [facility, activePersonnelCount, reports] = await Promise.all([
    db.facility.findUnique({
      where: { id: facilityId },
      select: {
        id: true,
        businessName: true,
        licenseNumber: true,
        status: true,
      },
    }),
    db.personnel.count({ where: { facilityId, status: "ACTIVE" } }),
    db.facilityClosureReport.findMany({
      where: { facilityId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!facility) {
    throw new Error("Không tìm thấy cơ sở");
  }

  return {
    facility,
    activePersonnelCount,
    latestReport: reports[0] ?? null,
    reports,
  };
}

export async function submitFacilityClosureReport(formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    throw new Error("Unauthorized");
  }

  const facility = await db.facility.findUnique({
    where: { id: session.user.facilityId },
    select: { id: true, status: true, businessName: true },
  });

  if (!facility) {
    return { error: "Không tìm thấy cơ sở" };
  }
  if (facility.status !== "ACTIVE") {
    return { error: "Cơ sở đã ngừng hoạt động nên không thể gửi báo cáo mới" };
  }

  const pendingReport = await db.facilityClosureReport.findFirst({
    where: { facilityId: facility.id, status: "PENDING" },
    select: { id: true },
  });

  if (pendingReport) {
    return { error: "Cơ sở đã có báo cáo ngưng hoạt động đang chờ xử lý" };
  }

  const closureDateValue = normalizeOptional(formData.get("closureDate"));
  const reason = normalizeOptional(formData.get("reason"));
  const documentNumber = normalizeOptional(formData.get("documentNumber"));
  const attachmentUrl = normalizeOptional(formData.get("attachmentUrl"));

  if (!closureDateValue) {
    return { error: "Vui lòng nhập ngày ngưng hoạt động" };
  }
  if (!reason) {
    return { error: "Vui lòng nhập lý do ngưng hoạt động" };
  }

  const closureDate = new Date(closureDateValue);
  if (Number.isNaN(closureDate.getTime())) {
    return { error: "Ngày ngưng hoạt động không hợp lệ" };
  }

  try {
    await db.facilityClosureReport.create({
      data: {
        facilityId: facility.id,
        closureDate,
        reason,
        documentNumber,
        attachmentUrl,
        reportedBy: session.user.id,
      },
    });

    revalidatePath("/facility");
    revalidatePath("/facility/closure");
    revalidatePath("/admin/reports/facility-closures");
    await tryNotifyAdmins({
      type: "FACILITY_CLOSURE_SUBMITTED",
      title: "Có báo cáo ngưng hoạt động mới",
      message: `${facility.businessName} đã nộp báo cáo ngưng hoạt động.`,
      href: "/admin/reports/facility-closures",
      severity: "WARNING",
    });
    return { success: true };
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return { error: "Cơ sở đã có báo cáo ngưng hoạt động đang chờ xử lý" };
    }
    return { error: "Lỗi gửi báo cáo ngưng hoạt động: " + (error as Error).message };
  }
}

export async function getAdminFacilityClosureReports() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/facility");
  }

  return await db.facilityClosureReport.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      facility: {
        select: {
          id: true,
          businessName: true,
          licenseNumber: true,
          status: true,
          personnels: {
            where: { status: "ACTIVE" },
            select: { id: true },
          },
        },
      },
    },
  });
}

export async function approveFacilityClosureReport(reportId: string, reviewNote?: string) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  try {
    const result = await db.$transaction(async (tx) => {
      const report = await tx.facilityClosureReport.findUnique({
        where: { id: reportId },
        include: {
          facility: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      });

      if (!report) {
        throw new Error("Không tìm thấy báo cáo");
      }
      if (report.status !== "PENDING") {
        throw new Error("Báo cáo này đã được xử lý trước đó");
      }
      if (report.facility.status !== "ACTIVE") {
        throw new Error("Cơ sở không còn ở trạng thái đang hoạt động");
      }

      const activePersonnel = await tx.personnel.findMany({
        where: { facilityId: report.facilityId, status: "ACTIVE" },
        select: { id: true },
      });

      if (activePersonnel.length > 0) {
        await tx.resignationRecord.createMany({
          data: activePersonnel.map((personnel) => ({
            personnelId: personnel.id,
            resignationDate: report.closureDate,
            reason: AUTO_CLOSURE_RESIGNATION_REASON,
            reportedBy: session.user.id,
          })),
          skipDuplicates: true,
        });

        await tx.personnel.updateMany({
          where: {
            facilityId: report.facilityId,
            status: "ACTIVE",
          },
          data: { status: "RESIGNED" },
        });
      }

      await tx.facility.update({
        where: { id: report.facilityId },
        data: { status: "INACTIVE" },
      });

      await tx.facilityClosureReport.update({
        where: { id: report.id },
        data: {
          status: "APPROVED",
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
          reviewNote: reviewNote?.trim() || null,
        },
      });

      return {
        facilityId: report.facilityId,
        resignedPersonnelCount: activePersonnel.length,
      };
    });

    revalidatePath("/admin/reports/facility-closures");
    revalidatePath("/admin/facilities");
    revalidatePath("/admin/reports/resignations");
    revalidatePath("/admin/reports");
    revalidatePath("/facility");
    revalidatePath("/facility/personnel");
    revalidatePath("/facility/closure");
    await tryNotifyFacilityUser(result.facilityId, {
      type: "FACILITY_CLOSURE_APPROVED",
      title: "Báo cáo ngưng hoạt động đã được duyệt",
      message: "Báo cáo ngưng hoạt động của cơ sở đã được duyệt.",
      href: "/facility/closure",
      severity: "SUCCESS",
    });
    return { success: true, ...result };
  } catch (error) {
    return { error: "Lỗi phê duyệt báo cáo: " + (error as Error).message };
  }
}

export async function rejectFacilityClosureReport(reportId: string, reviewNote: string) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const note = reviewNote.trim();
  if (!note) {
    return { error: "Vui lòng nhập lý do từ chối hoặc yêu cầu bổ sung" };
  }

  try {
    const report = await db.facilityClosureReport.findUnique({
      where: { id: reportId },
      select: { id: true, status: true, facilityId: true },
    });

    if (!report) {
      return { error: "Không tìm thấy báo cáo" };
    }
    if (report.status !== "PENDING") {
      return { error: "Báo cáo này đã được xử lý trước đó" };
    }

    await db.facilityClosureReport.update({
      where: { id: reportId },
      data: {
        status: "REJECTED",
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        reviewNote: note,
      },
    });

    revalidatePath("/admin/reports/facility-closures");
    revalidatePath("/facility/closure");
    await tryNotifyFacilityUser(report.facilityId, {
      type: "FACILITY_CLOSURE_REJECTED",
      title: "Báo cáo ngưng hoạt động bị từ chối",
      message: `Báo cáo ngưng hoạt động bị từ chối: ${note}`,
      href: "/facility/closure",
      severity: "WARNING",
    });
    return { success: true };
  } catch (error) {
    return { error: "Lỗi từ chối báo cáo: " + (error as Error).message };
  }
}
