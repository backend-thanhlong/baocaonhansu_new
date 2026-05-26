export const REPORT_DRAFT_TYPES = [
  "PERSONNEL_CREATE",
  "PERSONNEL_RESIGNATION",
  "PERSONNEL_CERT_UPDATE",
  "FACILITY_CLOSURE",
] as const;

export const REPORT_DRAFT_ATTACHMENT_CATEGORIES = [
  "SIGNED_REPORT",
  "DIPLOMA",
  "CV",
  "HEALTH_CHECK",
  "CONTRACT",
  "TRAINING",
  "OTHER",
] as const;

export type ReportDraftAttachmentCategory = (typeof REPORT_DRAFT_ATTACHMENT_CATEGORIES)[number];

export const REPORT_DRAFT_ATTACHMENT_CATEGORY_LABELS: Record<ReportDraftAttachmentCategory, string> = {
  SIGNED_REPORT: "Báo cáo đã ký",
  DIPLOMA: "Văn bằng chuyên môn",
  CV: "Sơ yếu lý lịch",
  HEALTH_CHECK: "Giấy khám sức khỏe",
  CONTRACT: "Hợp đồng lao động",
  TRAINING: "Hồ sơ đào tạo/tập huấn",
  OTHER: "Tệp khác",
};

export const PERSONNEL_CREATE_REQUIRED_ATTACHMENT_CATEGORIES = [
  "SIGNED_REPORT",
  "DIPLOMA",
  "CV",
  "HEALTH_CHECK",
  "CONTRACT",
] as const satisfies readonly ReportDraftAttachmentCategory[];

export type ReportDraftType = (typeof REPORT_DRAFT_TYPES)[number];
export type ReportDraftStatus = "DRAFT" | "SUBMITTED";

export type ReportDraftAttachment = {
  objectName: string;
  name: string;
  category: ReportDraftAttachmentCategory;
};

export type PersonnelCreateDraftPayload = {
  fullName?: string;
  gender?: "MALE" | "FEMALE";
  dateOfBirth?: string;
  idCardNumber?: string;
  educationLevel?: string;
  graduationDate?: string;
  graduationPlace?: string;
  employmentDate?: string;
  hasTraining?: boolean | string;
  trainingDate?: string;
  trainingPlace?: string;
  hasPracticeCert?: boolean | string;
  practiceCertNumber?: string;
  practiceCertDate?: string;
  practiceCertPlace?: string;
};

export type PersonnelResignationDraftPayload = {
  personnelId?: string;
  resignationDate?: string;
  reason?: string;
};

export type PersonnelCertUpdateDraftPayload = {
  personnelId?: string;
  updateCCHN?: boolean | string;
  practiceCertNumber?: string;
  practiceCertDate?: string;
  practiceCertPlace?: string;
  updateCME?: boolean | string;
  trainingDate?: string;
  trainingPlace?: string;
};

export type FacilityClosureDraftPayload = {
  closureDate?: string;
  reason?: string;
  documentNumber?: string;
};

export type ReportDraftPayload =
  | PersonnelCreateDraftPayload
  | PersonnelResignationDraftPayload
  | PersonnelCertUpdateDraftPayload
  | FacilityClosureDraftPayload;

export type ReportDraftClient = {
  id: string;
  facilityId: string;
  createdBy: string;
  type: ReportDraftType;
  status: ReportDraftStatus;
  payload: ReportDraftPayload;
  attachments: ReportDraftAttachment[];
  createdAt: Date | string;
  updatedAt: Date | string;
  submittedAt: Date | string | null;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isReportDraftType(value: unknown): value is ReportDraftType {
  return typeof value === "string" && REPORT_DRAFT_TYPES.includes(value as ReportDraftType);
}

export function isReportDraftAttachmentCategory(value: unknown): value is ReportDraftAttachmentCategory {
  return typeof value === "string" && REPORT_DRAFT_ATTACHMENT_CATEGORIES.includes(value as ReportDraftAttachmentCategory);
}

export function getMissingPersonnelCreateAttachmentCategories(
  attachments: ReportDraftAttachment[]
): ReportDraftAttachmentCategory[] {
  return attachments.length > 0 ? [] : ["OTHER"];
}

export function parseReportDraftAttachments(value: unknown): ReportDraftAttachment[] {
  if (!value) return [];

  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value) as unknown;
    } catch {
      return [];
    }
  }

  if (!Array.isArray(parsed)) return [];

  return parsed.flatMap((item, index) => {
    if (!isRecord(item) || typeof item.objectName !== "string" || !item.objectName.trim()) {
      return [];
    }

    return [
      {
        objectName: item.objectName.trim(),
        name:
          typeof item.name === "string" && item.name.trim()
            ? item.name.trim()
            : `Hồ sơ đính kèm ${index + 1}`,
        category: isReportDraftAttachmentCategory(item.category) ? item.category : "OTHER",
      },
    ];
  });
}

export function getDraftPersonnelId(draft: ReportDraftClient) {
  const payload = isRecord(draft.payload) ? (draft.payload as Record<string, unknown>) : null;
  return typeof payload?.personnelId === "string"
    ? payload.personnelId
    : null;
}
