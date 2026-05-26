"use server";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { tryNotifyAdmins } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

interface UpdateCertData {
  personnelId: string;
  updateCCHN: boolean;
  practiceCertNumber?: string;
  practiceCertDate?: string;
  practiceCertPlace?: string;
  updateCME: boolean;
  trainingDate?: string;
  trainingPlace?: string;
  proofFile: string; // Required MinIO object name
}

export async function updatePersonnelCertification(data: UpdateCertData) {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    return { error: "Không có quyền thực hiện thao tác này" };
  }

  if (!data.proofFile) {
    return { error: "Bắt buộc đính kèm tệp chứng minh" };
  }

  if (!data.updateCCHN && !data.updateCME) {
    return { error: "Vui lòng chọn ít nhất một mục cập nhật (CCHN hoặc CME)" };
  }

  if (
    data.updateCCHN &&
    (!data.practiceCertNumber?.trim() || !data.practiceCertDate || !data.practiceCertPlace?.trim())
  ) {
    return { error: "Vui lòng nhập đầy đủ số, ngày cấp và nơi cấp CCHN" };
  }

  if (data.updateCME && (!data.trainingDate || !data.trainingPlace?.trim())) {
    return { error: "Vui lòng nhập ngày và nơi đào tạo CME" };
  }

  // Find current personnel
  const personnel = await db.personnel.findUnique({
    where: { id: data.personnelId },
    include: { facility: true },
  });

  if (!personnel) {
    return { error: "Không tìm thấy nhân sự" };
  }
  if (personnel.facilityId !== session.user.facilityId) {
    return { error: "Nhân sự không thuộc cơ sở của bạn" };
  }
  if (personnel.facility.status !== "ACTIVE") {
    return { error: "Cơ sở đã ngừng hoạt động nên không thể cập nhật CCHN/CME" };
  }
  if (personnel.status === "RESIGNED") {
    return { error: "Không thể cập nhật nhân sự đã nghỉ việc" };
  }

  try {
    // Determine change type
    let changeType = "BOTH";
    if (data.updateCCHN && !data.updateCME) changeType = "CCHN";
    if (!data.updateCCHN && data.updateCME) changeType = "CME";

    // Build update payload for Personnel
    const updatePayload: Record<string, unknown> = {};

    if (data.updateCCHN) {
      updatePayload.hasPracticeCert = true;
      updatePayload.practiceCertNumber = data.practiceCertNumber?.trim() || null;
      updatePayload.practiceCertDate = data.practiceCertDate ? new Date(data.practiceCertDate) : null;
      updatePayload.practiceCertPlace = data.practiceCertPlace?.trim() || null;
    }

    if (data.updateCME) {
      updatePayload.hasTraining = true;
      updatePayload.trainingDate = data.trainingDate ? new Date(data.trainingDate) : null;
      updatePayload.trainingPlace = data.trainingPlace?.trim() || null;
    }

    // Transaction: update Personnel + create ChangeLog
    await db.$transaction([
      db.personnel.update({
        where: { id: data.personnelId },
        data: updatePayload,
      }),
      db.personnelChangeLog.create({
        data: {
          personnelId: data.personnelId,
          changeType,

          // Old values
          oldHasPracticeCert: data.updateCCHN ? personnel.hasPracticeCert : null,
          oldPracticeCertNumber: data.updateCCHN ? personnel.practiceCertNumber : null,
          oldPracticeCertDate: data.updateCCHN ? personnel.practiceCertDate : null,
          oldPracticeCertPlace: data.updateCCHN ? personnel.practiceCertPlace : null,
          oldHasTraining: data.updateCME ? personnel.hasTraining : null,
          oldTrainingDate: data.updateCME ? personnel.trainingDate : null,
          oldTrainingPlace: data.updateCME ? personnel.trainingPlace : null,

          // New values
          newHasPracticeCert: data.updateCCHN ? true : null,
          newPracticeCertNumber: data.updateCCHN ? (data.practiceCertNumber?.trim() || null) : null,
          newPracticeCertDate: data.updateCCHN && data.practiceCertDate ? new Date(data.practiceCertDate) : null,
          newPracticeCertPlace: data.updateCCHN ? (data.practiceCertPlace?.trim() || null) : null,
          newHasTraining: data.updateCME ? true : null,
          newTrainingDate: data.updateCME && data.trainingDate ? new Date(data.trainingDate) : null,
          newTrainingPlace: data.updateCME ? (data.trainingPlace?.trim() || null) : null,

          proofFile: data.proofFile,
          changedBy: session.user.id,
          facilityName: personnel.facility.businessName,
          personnelName: personnel.fullName,
        },
      }),
    ]);

    revalidatePath(`/facility/personnel/${data.personnelId}`);
    revalidatePath("/facility/personnel");
    await tryNotifyAdmins({
      type: "PERSONNEL_CERT_UPDATED",
      title: "Có cập nhật CCHN/CME",
      message: `${personnel.facility.businessName} đã cập nhật ${changeType === "BOTH" ? "CCHN/CME" : changeType} cho ${personnel.fullName}.`,
      href: "/admin/personnel-logs",
      severity: "INFO",
    });
    return { success: true };
  } catch (error) {
    return { error: "Lỗi cập nhật: " + (error as Error).message };
  }
}

export async function getChangeLogs(limit = 50) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  // Admin sees all, Facility sees only their own
  const where = session.user.role === "ADMIN"
    ? {}
    : { changedBy: session.user.id };

  return await db.personnelChangeLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getPersonnelChangeLogs(personnelId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  return await db.personnelChangeLog.findMany({
    where: { personnelId },
    orderBy: { createdAt: "desc" },
  });
}
