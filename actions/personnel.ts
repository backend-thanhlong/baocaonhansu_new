"use server";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { parsePersonnelAttachments } from "@/lib/personnel-attachments";

export async function getPersonnel(facilityId?: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  // If facilityId is not provided, use the current user's facilityId (for FACILITY role)
  const targetFacilityId = facilityId || session.user.facilityId;
  if (!targetFacilityId) throw new Error("Thao tác yêu cầu mã cơ sở");

  // Admin can view any facility's personnel, Facility can only view their own
  if (session.user.role !== "ADMIN" && session.user.facilityId !== targetFacilityId) {
    throw new Error("Không có quyền truy cập dữ liệu của cơ sở này");
  }

  return await db.personnel.findMany({
    where: { facilityId: targetFacilityId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fullName: true,
      gender: true,
      dateOfBirth: true,
      idCardNumber: true,
      educationLevel: true,
      graduationDate: true,
      graduationPlace: true,
      employmentDate: true,
      hasTraining: true,
      trainingDate: true,
      trainingPlace: true,
      hasPracticeCert: true,
      practiceCertNumber: true,
      practiceCertDate: true,
      practiceCertPlace: true,
      status: true,
      resignationRecord: {
        select: {
          resignationDate: true,
          reason: true,
        },
      },
    },
  });
}

export async function getFacilityPersonnelPrintReport() {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    throw new Error("Unauthorized");
  }

  const facility = await db.facility.findUnique({
    where: { id: session.user.facilityId },
    select: {
      businessName: true,
      businessType: true,
      businessAddress: true,
      businessScope: true,
      licenseNumber: true,
      licenseDate: true,
      licensePlace: true,
      managerName: true,
      managerCertNumber: true,
      managerCertDate: true,
      managerCertPlace: true,
      status: true,
      personnels: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          fullName: true,
          gender: true,
          dateOfBirth: true,
          idCardNumber: true,
          educationLevel: true,
          graduationDate: true,
          graduationPlace: true,
          employmentDate: true,
          hasTraining: true,
          trainingDate: true,
          trainingPlace: true,
          hasPracticeCert: true,
          practiceCertNumber: true,
          practiceCertDate: true,
          practiceCertPlace: true,
          status: true,
          resignationRecord: {
            select: {
              resignationDate: true,
              reason: true,
            },
          },
        },
      },
    },
  });

  if (!facility) throw new Error("Không tìm thấy cơ sở");

  return facility;
}

export async function getPersonnelById(id: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const personnel = await db.personnel.findUnique({
    where: { id },
    select: {
      id: true,
      facilityId: true,
      fullName: true,
      gender: true,
      dateOfBirth: true,
      idCardNumber: true,
      educationLevel: true,
      graduationDate: true,
      graduationPlace: true,
      employmentDate: true,
      hasTraining: true,
      trainingDate: true,
      trainingPlace: true,
      hasPracticeCert: true,
      practiceCertNumber: true,
      practiceCertDate: true,
      practiceCertPlace: true,
      status: true,
      attachments: true,
      createdAt: true,
      resignationRecord: true,
      facility: true,
    },
  });

  if (!personnel) return null;

  // Security: FACILITY role can only see their own facility's personnel
  if (
    session.user.role !== "ADMIN" &&
    personnel.facilityId !== session.user.facilityId
  ) {
    throw new Error("Không có quyền truy cập");
  }

  return personnel;
}


export async function createPersonnel(formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    throw new Error("Unauthorized");
  }

  const facility = await db.facility.findUnique({
    where: { id: session.user.facilityId },
    select: { status: true },
  });

  if (!facility) {
    return { error: "Không tìm thấy cơ sở" };
  }
  if (facility.status !== "ACTIVE") {
    return { error: "Cơ sở đã ngừng hoạt động nên không thể báo cáo nhân sự mới" };
  }

  const data = Object.fromEntries(formData);
  const hasTraining = data.hasTraining === "true";
  const trainingPlace = ((data.trainingPlace as string | undefined) || "").trim();
  const hasPracticeCert = data.hasPracticeCert === "true";
  const practiceCertNumber = ((data.practiceCertNumber as string | undefined) || "").trim();
  const practiceCertPlace = ((data.practiceCertPlace as string | undefined) || "").trim();
  const attachments = parsePersonnelAttachments(data.attachments as string | undefined);

  if (attachments.length === 0) {
    return { error: "Vui lòng đính kèm hồ sơ theo danh mục hướng dẫn" };
  }

  if (hasTraining && (!data.trainingDate || !trainingPlace)) {
    return { error: "Vui lòng nhập ngày và nơi đào tạo khi đánh dấu đã đào tạo" };
  }

  if (hasPracticeCert && (!practiceCertNumber || !data.practiceCertDate || !practiceCertPlace)) {
    return { error: "Vui lòng nhập đầy đủ số, ngày cấp và nơi cấp CCHN khi đánh dấu có chứng chỉ hành nghề" };
  }

  try {
    await db.personnel.create({
      data: {
        facilityId: session.user.facilityId,
        fullName: data.fullName as string,
        gender: data.gender as "MALE" | "FEMALE",
        dateOfBirth: new Date(data.dateOfBirth as string),
        idCardNumber: data.idCardNumber as string,
        educationLevel: data.educationLevel as string,
        graduationDate: new Date(data.graduationDate as string),
        graduationPlace: data.graduationPlace as string,
        employmentDate: new Date(data.employmentDate as string),
        hasTraining,
        trainingDate: hasTraining ? new Date(data.trainingDate as string) : null,
        trainingPlace: hasTraining ? trainingPlace : null,
        hasPracticeCert,
        practiceCertNumber: hasPracticeCert ? practiceCertNumber : null,
        practiceCertDate: hasPracticeCert ? new Date(data.practiceCertDate as string) : null,
        practiceCertPlace: hasPracticeCert ? practiceCertPlace : null,
        status: "ACTIVE",
        attachments: attachments.length > 0 ? JSON.stringify(attachments) : null,
      },
    });

    revalidatePath("/facility/personnel");
    return { success: true };
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return { error: "Số CCCD đã tồn tại trong hệ thống. Một nhân sự không thể báo cáo nhiều lần nếu chưa nghỉ việc." };
    }
    return { error: "Lỗi không xác định: " + (error as Error).message };
  }
}

export async function resignPersonnel(personnelId: string, reason: string, resignationDate: string) {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY") {
    throw new Error("Unauthorized");
  }

  // Ensure it's active and belongs to the facility
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    include: { facility: { select: { status: true } } },
  });
  if (!personnel || personnel.facilityId !== session.user.facilityId) {
    return { error: "Không tìm thấy nhân sự" };
  }
  if (personnel.facility.status !== "ACTIVE") {
    return { error: "Cơ sở đã ngừng hoạt động nên không thể báo cáo nghỉ việc mới" };
  }
  if (personnel.status === "RESIGNED") {
    return { error: "Nhân sự này đã được báo cáo nghỉ việc trước đó!" };
  }

  try {
    // Perform transaction: Change status to RESIGNED and create ResignationRecord
    await db.$transaction([
      db.personnel.update({
        where: { id: personnelId },
        data: { status: "RESIGNED" }
      }),
      db.resignationRecord.create({
        data: {
          personnelId,
          resignationDate: new Date(resignationDate),
          reason,
          reportedBy: session.user.id
        }
      })
    ]);

    revalidatePath("/facility/personnel");
    return { success: true };
  } catch (error) {
    return { error: "Lỗi trong quá trình báo cáo nghỉ việc: " + (error as Error).message };
  }
}
