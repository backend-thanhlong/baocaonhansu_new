"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { tryNotifyAdmins, type NotificationInput } from "@/lib/notifications";
import {
  isRecord,
  isReportDraftType,
  parseReportDraftAttachments,
  type ReportDraftAttachment,
  type ReportDraftClient,
  type ReportDraftPayload,
  type ReportDraftType,
} from "@/lib/report-drafts";

type SaveReportDraftInput = {
  draftId?: string | null;
  type: ReportDraftType;
  payload: ReportDraftPayload;
  attachments?: ReportDraftAttachment[] | null;
};

function normalizeOptional(value: unknown) {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > 0 ? text : null;
}

function requireText(payload: unknown, key: string, message: string) {
  const value = isRecord(payload) ? payload[key] : undefined;
  const text = normalizeOptional(value);
  if (!text) throw new Error(message);
  return text;
}

function getBoolean(payload: unknown, key: string) {
  const value = isRecord(payload) ? payload[key] : undefined;
  return value === true || value === "true";
}

function getPayloadValue(payload: unknown, key: string) {
  return isRecord(payload) ? (payload as Record<string, unknown>)[key] : undefined;
}

function parseDateValue(payload: unknown, key: string, message: string) {
  const text = requireText(payload, key, message);
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw new Error(`${message} không hợp lệ`);
  return date;
}

function sanitizePayload(payload: ReportDraftPayload) {
  return JSON.parse(JSON.stringify(payload ?? {})) as Prisma.InputJsonValue;
}

function serializeDraft(draft: {
  id: string;
  facilityId: string;
  createdBy: string;
  type: string;
  status: string;
  payload: Prisma.JsonValue;
  attachments: Prisma.JsonValue | null;
  createdAt: Date;
  updatedAt: Date;
  submittedAt: Date | null;
}): ReportDraftClient {
  return {
    id: draft.id,
    facilityId: draft.facilityId,
    createdBy: draft.createdBy,
    type: draft.type as ReportDraftType,
    status: draft.status as ReportDraftClient["status"],
    payload: (isRecord(draft.payload) ? draft.payload : {}) as ReportDraftPayload,
    attachments: parseReportDraftAttachments(draft.attachments),
    createdAt: draft.createdAt,
    updatedAt: draft.updatedAt,
    submittedAt: draft.submittedAt,
  };
}

function ensureAttachmentsBelongToFacility(facilityId: string, attachments: ReportDraftAttachment[]) {
  const invalid = attachments.find((attachment) => !attachment.objectName.startsWith(`${facilityId}/`));
  if (invalid) {
    throw new Error("Tệp đính kèm không thuộc cơ sở hiện tại");
  }
}

async function getFacilitySession() {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    throw new Error("Unauthorized");
  }
  return session;
}

async function ensureActiveFacility(facilityId: string) {
  const facility = await db.facility.findUnique({
    where: { id: facilityId },
    select: { status: true },
  });

  if (!facility) return "Không tìm thấy cơ sở";
  if (facility.status !== "ACTIVE") return "Cơ sở đã ngừng hoạt động nên không thể tạo hoặc nộp báo cáo mới";
  return null;
}

async function validateDraftTarget(type: ReportDraftType, facilityId: string, payload: ReportDraftPayload) {
  if (type !== "PERSONNEL_RESIGNATION" && type !== "PERSONNEL_CERT_UPDATE") return null;

  const personnelId = requireText(payload, "personnelId", "Không tìm thấy nhân sự cần báo cáo");
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    select: { facilityId: true },
  });

  if (!personnel || personnel.facilityId !== facilityId) {
    return "Nhân sự không thuộc cơ sở của bạn";
  }

  return null;
}

function revalidateDraftPaths(type: ReportDraftType, payload?: ReportDraftPayload) {
  revalidatePath("/facility");
  revalidatePath("/facility/personnel");
  revalidatePath("/facility/personnel/create");
  revalidatePath("/facility/closure");

  const payloadRecord = isRecord(payload) ? (payload as Record<string, unknown>) : null;
  if (typeof payloadRecord?.personnelId === "string") {
    revalidatePath(`/facility/personnel/${payloadRecord.personnelId}`);
  }

  if (type === "PERSONNEL_CREATE") {
    revalidatePath("/admin/reports");
  }
  if (type === "PERSONNEL_RESIGNATION") {
    revalidatePath("/admin/reports/resignations");
    revalidatePath("/admin/reports");
  }
  if (type === "PERSONNEL_CERT_UPDATE") {
    revalidatePath("/admin/personnel-logs");
  }
  if (type === "FACILITY_CLOSURE") {
    revalidatePath("/admin/reports/facility-closures");
  }
}

function getSubmittedReportNotification(
  type: ReportDraftType,
  facilityName: string
): NotificationInput {
  if (type === "PERSONNEL_CREATE") {
    return {
      type: "PERSONNEL_CREATE_SUBMITTED",
      title: "Có báo cáo nhân sự mới",
      message: `${facilityName} đã nộp báo cáo nhân sự mới.`,
      href: "/admin/reports",
      severity: "INFO",
    };
  }

  if (type === "PERSONNEL_RESIGNATION") {
    return {
      type: "PERSONNEL_RESIGNATION_SUBMITTED",
      title: "Có báo cáo nghỉ việc mới",
      message: `${facilityName} đã nộp báo cáo nghỉ việc.`,
      href: "/admin/reports/resignations",
      severity: "INFO",
    };
  }

  if (type === "PERSONNEL_CERT_UPDATE") {
    return {
      type: "PERSONNEL_CERT_UPDATED",
      title: "Có cập nhật CCHN/CME",
      message: `${facilityName} đã cập nhật thông tin CCHN/CME.`,
      href: "/admin/personnel-logs",
      severity: "INFO",
    };
  }

  return {
    type: "FACILITY_CLOSURE_SUBMITTED",
    title: "Có báo cáo ngưng hoạt động mới",
    message: `${facilityName} đã nộp báo cáo ngưng hoạt động.`,
    href: "/admin/reports/facility-closures",
    severity: "WARNING",
  };
}

export async function getFacilityReportDrafts(type?: ReportDraftType) {
  const session = await getFacilitySession();
  if (type && !isReportDraftType(type)) {
    throw new Error("Loại báo cáo không hợp lệ");
  }

  const drafts = await db.reportDraft.findMany({
    where: {
      facilityId: session.user.facilityId,
      status: "DRAFT",
      ...(type ? { type } : {}),
    },
    orderBy: { updatedAt: "desc" },
  });

  return drafts.map(serializeDraft);
}

export async function getFacilityReportDraftById(draftId: string, type?: ReportDraftType) {
  const session = await getFacilitySession();
  if (type && !isReportDraftType(type)) {
    throw new Error("Loại báo cáo không hợp lệ");
  }

  const draft = await db.reportDraft.findFirst({
    where: {
      id: draftId,
      facilityId: session.user.facilityId,
      ...(type ? { type } : {}),
    },
  });

  return draft ? serializeDraft(draft) : null;
}

export async function saveReportDraft(input: SaveReportDraftInput) {
  try {
    const session = await getFacilitySession();
    if (!isReportDraftType(input.type)) {
      return { error: "Loại báo cáo không hợp lệ" };
    }

    const facilityId = session.user.facilityId!;
    const facilityError = await ensureActiveFacility(facilityId);
    if (facilityError) return { error: facilityError };

    const targetError = await validateDraftTarget(input.type, facilityId, input.payload);
    if (targetError) return { error: targetError };

    const attachments = parseReportDraftAttachments(input.attachments);
    ensureAttachmentsBelongToFacility(facilityId, attachments);

    const data = {
      type: input.type,
      payload: sanitizePayload(input.payload),
      attachments: attachments as unknown as Prisma.InputJsonValue,
    };

    const draft = input.draftId
      ? await db.reportDraft.updateMany({
          where: {
            id: input.draftId,
            facilityId,
            status: "DRAFT",
          },
          data,
        }).then(async (result) => {
          if (result.count === 0) throw new Error("Không tìm thấy bản lưu tạm để cập nhật");
          return db.reportDraft.findUniqueOrThrow({ where: { id: input.draftId! } });
        })
      : await db.reportDraft.create({
          data: {
            facilityId,
            createdBy: session.user.id,
            ...data,
          },
        });

    revalidateDraftPaths(input.type, input.payload);
    return { success: true, draft: serializeDraft(draft) };
  } catch (error) {
    return { error: "Lỗi lưu tạm báo cáo: " + (error as Error).message };
  }
}

async function submitPersonnelCreate(
  tx: Prisma.TransactionClient,
  facilityId: string,
  payload: ReportDraftPayload,
  attachments: ReportDraftAttachment[]
) {
  const hasTraining = getBoolean(payload, "hasTraining");
  const hasPracticeCert = getBoolean(payload, "hasPracticeCert");
  const gender = requireText(payload, "gender", "Vui lòng chọn giới tính");
  const trainingPlace = normalizeOptional(getPayloadValue(payload, "trainingPlace"));
  const practiceCertNumber = normalizeOptional(getPayloadValue(payload, "practiceCertNumber"));
  const practiceCertPlace = normalizeOptional(getPayloadValue(payload, "practiceCertPlace"));

  if (gender !== "MALE" && gender !== "FEMALE") {
    throw new Error("Giới tính không hợp lệ");
  }
  if (attachments.length === 0) {
    throw new Error("Vui lòng đính kèm hồ sơ PDF trước khi nộp báo cáo");
  }
  if (hasTraining && (!getPayloadValue(payload, "trainingDate") || !trainingPlace)) {
    throw new Error("Vui lòng nhập ngày và nơi đào tạo khi đánh dấu đã đào tạo");
  }
  if (hasPracticeCert && (!practiceCertNumber || !getPayloadValue(payload, "practiceCertDate") || !practiceCertPlace)) {
    throw new Error("Vui lòng nhập đầy đủ số, ngày cấp và nơi cấp CCHN khi đánh dấu có chứng chỉ hành nghề");
  }

  await tx.personnel.create({
    data: {
      facilityId,
      fullName: requireText(payload, "fullName", "Vui lòng nhập họ và tên"),
      gender,
      dateOfBirth: parseDateValue(payload, "dateOfBirth", "Ngày sinh"),
      idCardNumber: requireText(payload, "idCardNumber", "Vui lòng nhập số CCCD / CMND"),
      educationLevel: requireText(payload, "educationLevel", "Vui lòng nhập trình độ chuyên môn"),
      graduationDate: parseDateValue(payload, "graduationDate", "Ngày tốt nghiệp"),
      graduationPlace: requireText(payload, "graduationPlace", "Vui lòng nhập nơi tốt nghiệp"),
      employmentDate: parseDateValue(payload, "employmentDate", "Ngày bắt đầu làm việc"),
      hasTraining,
      trainingDate: hasTraining && getPayloadValue(payload, "trainingDate") ? new Date(getPayloadValue(payload, "trainingDate") as string) : null,
      trainingPlace: hasTraining ? trainingPlace : null,
      hasPracticeCert,
      practiceCertNumber: hasPracticeCert ? practiceCertNumber : null,
      practiceCertDate: hasPracticeCert && getPayloadValue(payload, "practiceCertDate") ? new Date(getPayloadValue(payload, "practiceCertDate") as string) : null,
      practiceCertPlace: hasPracticeCert ? practiceCertPlace : null,
      status: "ACTIVE",
      attachments: JSON.stringify(attachments),
    },
  });
}

async function submitPersonnelResignation(
  tx: Prisma.TransactionClient,
  sessionUserId: string,
  facilityId: string,
  payload: ReportDraftPayload
) {
  const personnelId = requireText(payload, "personnelId", "Không tìm thấy nhân sự cần báo cáo nghỉ việc");
  const personnel = await tx.personnel.findUnique({
    where: { id: personnelId },
    include: { facility: { select: { status: true } } },
  });

  if (!personnel || personnel.facilityId !== facilityId) {
    throw new Error("Không tìm thấy nhân sự");
  }
  if (personnel.facility.status !== "ACTIVE") {
    throw new Error("Cơ sở đã ngừng hoạt động nên không thể báo cáo nghỉ việc mới");
  }
  if (personnel.status === "RESIGNED") {
    throw new Error("Nhân sự này đã được báo cáo nghỉ việc trước đó");
  }

  await tx.personnel.update({
    where: { id: personnelId },
    data: { status: "RESIGNED" },
  });
  await tx.resignationRecord.create({
    data: {
      personnelId,
      resignationDate: parseDateValue(payload, "resignationDate", "Ngày nghỉ việc"),
      reason: requireText(payload, "reason", "Vui lòng nhập lý do nghỉ việc"),
      reportedBy: sessionUserId,
    },
  });
}

async function submitPersonnelCertUpdate(
  tx: Prisma.TransactionClient,
  sessionUserId: string,
  facilityId: string,
  payload: ReportDraftPayload,
  attachments: ReportDraftAttachment[]
) {
  const personnelId = requireText(payload, "personnelId", "Không tìm thấy nhân sự cần cập nhật");
  const updateCCHN = getBoolean(payload, "updateCCHN");
  const updateCME = getBoolean(payload, "updateCME");
  const proofFile = attachments[0]?.objectName;
  const practiceCertNumber = normalizeOptional(getPayloadValue(payload, "practiceCertNumber"));
  const practiceCertPlace = normalizeOptional(getPayloadValue(payload, "practiceCertPlace"));
  const trainingPlace = normalizeOptional(getPayloadValue(payload, "trainingPlace"));

  if (!proofFile) throw new Error("Bắt buộc đính kèm tệp chứng minh");
  if (!updateCCHN && !updateCME) throw new Error("Vui lòng chọn ít nhất một mục cập nhật (CCHN hoặc CME)");
  if (updateCCHN && (!practiceCertNumber || !getPayloadValue(payload, "practiceCertDate") || !practiceCertPlace)) {
    throw new Error("Vui lòng nhập đầy đủ số, ngày cấp và nơi cấp CCHN");
  }
  if (updateCME && (!getPayloadValue(payload, "trainingDate") || !trainingPlace)) {
    throw new Error("Vui lòng nhập ngày và nơi đào tạo CME");
  }

  const personnel = await tx.personnel.findUnique({
    where: { id: personnelId },
    include: { facility: true },
  });

  if (!personnel || personnel.facilityId !== facilityId) {
    throw new Error("Nhân sự không thuộc cơ sở của bạn");
  }
  if (personnel.facility.status !== "ACTIVE") {
    throw new Error("Cơ sở đã ngừng hoạt động nên không thể cập nhật CCHN/CME");
  }
  if (personnel.status === "RESIGNED") {
    throw new Error("Không thể cập nhật nhân sự đã nghỉ việc");
  }

  let changeType = "BOTH";
  if (updateCCHN && !updateCME) changeType = "CCHN";
  if (!updateCCHN && updateCME) changeType = "CME";

  const updatePayload: Record<string, unknown> = {};
  if (updateCCHN) {
    updatePayload.hasPracticeCert = true;
    updatePayload.practiceCertNumber = practiceCertNumber;
    updatePayload.practiceCertDate = getPayloadValue(payload, "practiceCertDate") ? new Date(getPayloadValue(payload, "practiceCertDate") as string) : null;
    updatePayload.practiceCertPlace = practiceCertPlace;
  }
  if (updateCME) {
    updatePayload.hasTraining = true;
    updatePayload.trainingDate = getPayloadValue(payload, "trainingDate") ? new Date(getPayloadValue(payload, "trainingDate") as string) : null;
    updatePayload.trainingPlace = trainingPlace;
  }

  await tx.personnel.update({
    where: { id: personnelId },
    data: updatePayload,
  });

  await tx.personnelChangeLog.create({
    data: {
      personnelId,
      changeType,
      oldHasPracticeCert: updateCCHN ? personnel.hasPracticeCert : null,
      oldPracticeCertNumber: updateCCHN ? personnel.practiceCertNumber : null,
      oldPracticeCertDate: updateCCHN ? personnel.practiceCertDate : null,
      oldPracticeCertPlace: updateCCHN ? personnel.practiceCertPlace : null,
      oldHasTraining: updateCME ? personnel.hasTraining : null,
      oldTrainingDate: updateCME ? personnel.trainingDate : null,
      oldTrainingPlace: updateCME ? personnel.trainingPlace : null,
      newHasPracticeCert: updateCCHN ? true : null,
      newPracticeCertNumber: updateCCHN ? practiceCertNumber : null,
      newPracticeCertDate: updateCCHN && getPayloadValue(payload, "practiceCertDate") ? new Date(getPayloadValue(payload, "practiceCertDate") as string) : null,
      newPracticeCertPlace: updateCCHN ? practiceCertPlace : null,
      newHasTraining: updateCME ? true : null,
      newTrainingDate: updateCME && getPayloadValue(payload, "trainingDate") ? new Date(getPayloadValue(payload, "trainingDate") as string) : null,
      newTrainingPlace: updateCME ? trainingPlace : null,
      proofFile,
      changedBy: sessionUserId,
      facilityName: personnel.facility.businessName,
      personnelName: personnel.fullName,
    },
  });
}

async function submitFacilityClosure(
  tx: Prisma.TransactionClient,
  sessionUserId: string,
  facilityId: string,
  payload: ReportDraftPayload,
  attachments: ReportDraftAttachment[]
) {
  const pendingReport = await tx.facilityClosureReport.findFirst({
    where: { facilityId, status: "PENDING" },
    select: { id: true },
  });

  if (pendingReport) {
    throw new Error("Cơ sở đã có báo cáo ngưng hoạt động đang chờ xử lý");
  }

  await tx.facilityClosureReport.create({
    data: {
      facilityId,
      closureDate: parseDateValue(payload, "closureDate", "Ngày ngưng hoạt động"),
      reason: requireText(payload, "reason", "Vui lòng nhập lý do ngưng hoạt động"),
      documentNumber: normalizeOptional(getPayloadValue(payload, "documentNumber")),
      attachmentUrl: attachments[0]?.objectName || null,
      reportedBy: sessionUserId,
    },
  });
}

export async function submitReportDraft(draftId: string) {
  const session = await getFacilitySession();
  const facilityId = session.user.facilityId!;
  let submittedType: ReportDraftType | null = null;
  let submittedPayload: ReportDraftPayload | undefined;

  try {
    const facilityError = await ensureActiveFacility(facilityId);
    if (facilityError) return { error: facilityError };

    const facility = await db.facility.findUnique({
      where: { id: facilityId },
      select: { businessName: true },
    });
    const facilityName = facility?.businessName ?? "Cơ sở";

    await db.$transaction(async (tx) => {
      const draft = await tx.reportDraft.findFirst({
        where: { id: draftId, facilityId, status: "DRAFT" },
      });

      if (!draft) throw new Error("Không tìm thấy bản lưu tạm để nộp");

      submittedType = draft.type as ReportDraftType;
      submittedPayload = (isRecord(draft.payload) ? draft.payload : {}) as ReportDraftPayload;
      const attachments = parseReportDraftAttachments(draft.attachments);
      ensureAttachmentsBelongToFacility(facilityId, attachments);

      if (submittedType === "PERSONNEL_CREATE") {
        await submitPersonnelCreate(tx, facilityId, submittedPayload, attachments);
      } else if (submittedType === "PERSONNEL_RESIGNATION") {
        await submitPersonnelResignation(tx, session.user.id, facilityId, submittedPayload);
      } else if (submittedType === "PERSONNEL_CERT_UPDATE") {
        await submitPersonnelCertUpdate(tx, session.user.id, facilityId, submittedPayload, attachments);
      } else if (submittedType === "FACILITY_CLOSURE") {
        await submitFacilityClosure(tx, session.user.id, facilityId, submittedPayload, attachments);
      } else {
        throw new Error("Loại báo cáo không hợp lệ");
      }

      await tx.reportDraft.update({
        where: { id: draft.id },
        data: {
          status: "SUBMITTED",
          submittedAt: new Date(),
        },
      });
    });

    if (submittedType) {
      revalidateDraftPaths(submittedType, submittedPayload);
      await tryNotifyAdmins(getSubmittedReportNotification(submittedType, facilityName));
    }
    return { success: true };
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      if (submittedType === "PERSONNEL_CREATE") {
        return { error: "Số CCCD đã tồn tại trong hệ thống. Một nhân sự không thể báo cáo nhiều lần nếu chưa nghỉ việc." };
      }
      if (submittedType === "FACILITY_CLOSURE") {
        return { error: "Cơ sở đã có báo cáo ngưng hoạt động đang chờ xử lý" };
      }
      if (submittedType === "PERSONNEL_RESIGNATION") {
        return { error: "Nhân sự này đã được báo cáo nghỉ việc trước đó" };
      }
    }
    return { error: "Lỗi nộp báo cáo: " + (error as Error).message };
  }
}
