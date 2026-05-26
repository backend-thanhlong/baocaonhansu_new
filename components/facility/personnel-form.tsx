"use client";

import { useState, useTransition, type DragEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  FileText,
  Loader2,
  Printer,
  Send,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { saveReportDraft, submitReportDraft } from "@/actions/report-drafts";
import type {
  PersonnelCreateDraftPayload,
  ReportDraftAttachment,
  ReportDraftClient,
} from "@/lib/report-drafts";

type PersonnelFormValues = {
  fullName: string;
  gender: "MALE" | "FEMALE";
  dateOfBirth: string;
  idCardNumber: string;
  educationLevel: string;
  graduationDate: string;
  graduationPlace: string;
  employmentDate: string;
  hasTraining: boolean;
  hasPracticeCert: boolean;
  practiceCertNumber: string;
  practiceCertDate: string;
  practiceCertPlace: string;
  trainingDate: string;
  trainingPlace: string;
};

type UploadResponse = {
  objectName?: string;
  error?: string;
};

type UploadedAttachment = {
  objectName: string;
  name: string;
  category: ReportDraftAttachment["category"];
};

type WorkflowStep = "DETAILS" | "PRINT" | "ATTACH";

type RequiredField = {
  name: keyof PersonnelFormValues;
  label: string;
  when?: (values: Partial<PersonnelFormValues>) => boolean;
};

const PERSONNEL_CREATE_ATTACHMENT_CATEGORY = "OTHER" as const;
const PERSONNEL_CREATE_UPLOAD_SCOPE = "personnel-create";
const MAX_ATTACHMENT_SIZE_MB = 50;
const MAX_ATTACHMENT_SIZE_BYTES = MAX_ATTACHMENT_SIZE_MB * 1024 * 1024;

const REQUIRED_FIELDS: RequiredField[] = [
  { name: "fullName", label: "Họ và tên" },
  { name: "dateOfBirth", label: "Ngày sinh" },
  { name: "gender", label: "Giới tính" },
  { name: "idCardNumber", label: "Số CCCD / CMND" },
  { name: "employmentDate", label: "Ngày bắt đầu làm việc" },
  { name: "educationLevel", label: "Trình độ chuyên môn" },
  { name: "graduationDate", label: "Ngày tốt nghiệp" },
  { name: "graduationPlace", label: "Nơi tốt nghiệp" },
  {
    name: "practiceCertNumber",
    label: "Số CCHN",
    when: (values) => values.hasPracticeCert === true,
  },
  {
    name: "practiceCertDate",
    label: "Ngày cấp CCHN",
    when: (values) => values.hasPracticeCert === true,
  },
  {
    name: "practiceCertPlace",
    label: "Nơi cấp CCHN",
    when: (values) => values.hasPracticeCert === true,
  },
  {
    name: "trainingDate",
    label: "Ngày đào tạo",
    when: (values) => values.hasTraining === true,
  },
  {
    name: "trainingPlace",
    label: "Nơi đào tạo",
    when: (values) => values.hasTraining === true,
  },
];

function isPdfFile(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function toBoolean(value: unknown) {
  return value === true || value === "true";
}

function hasText(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function mergeFiles(current: File[], incoming: File[]) {
  const byKey = new Map(current.map((file) => [getFileKey(file), file]));
  incoming.forEach((file) => byKey.set(getFileKey(file), file));
  return Array.from(byKey.values());
}

function getMissingRequiredFields(values: Partial<PersonnelFormValues>) {
  return REQUIRED_FIELDS.filter((field) => {
    if (field.when && !field.when(values)) return false;
    if (field.name === "gender") return values.gender !== "MALE" && values.gender !== "FEMALE";
    return !hasText(values[field.name]);
  });
}

function fieldClass(hasError?: boolean) {
  return [
    "w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition",
    "placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60",
    hasError
      ? "border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-3 focus:ring-rose-100"
      : "border-slate-300 bg-slate-50/70 focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-100",
  ].join(" ");
}

function FieldError({ show }: { show?: boolean }) {
  if (!show) return null;
  return <p className="mt-1 text-xs font-medium text-rose-600">Bắt buộc</p>;
}

function StepBadge({
  step,
  activeStep,
  complete,
  title,
  description,
  icon: Icon,
  onClick,
}: {
  step: WorkflowStep;
  activeStep: WorkflowStep;
  complete: boolean;
  title: string;
  description: string;
  icon: typeof FileText;
  onClick: () => void;
}) {
  const isActive = step === activeStep;

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "group flex min-w-0 items-center gap-3 rounded-lg border px-3 py-3 text-left transition",
        isActive
          ? "border-blue-200 bg-blue-50 text-blue-800 shadow-sm"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
      ].join(" ")}
    >
      <span
        className={[
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
          complete
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : isActive
              ? "border-blue-200 bg-white text-blue-700"
              : "border-slate-200 bg-slate-50 text-slate-500",
        ].join(" ")}
      >
        {complete ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold">{title}</span>
        <span className="block truncate text-xs font-medium text-slate-500">{description}</span>
      </span>
    </button>
  );
}

export function PersonnelForm({ initialDraft }: { initialDraft?: ReportDraftClient | null }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeStep, setActiveStep] = useState<WorkflowStep>(() =>
    initialDraft?.id ? "ATTACH" : "DETAILS"
  );
  const [pendingAttachments, setPendingAttachments] = useState<File[]>([]);
  const [draftId, setDraftId] = useState(initialDraft?.id ?? "");
  const [savedAttachments, setSavedAttachments] = useState<ReportDraftAttachment[]>(
    initialDraft?.attachments ?? []
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileInputVersion, setFileInputVersion] = useState(0);
  const initialPayload = (initialDraft?.payload ?? {}) as PersonnelCreateDraftPayload;

  const form = useForm<PersonnelFormValues>({
    shouldUnregister: false,
    defaultValues: {
      fullName: initialPayload.fullName ?? "",
      gender: initialPayload.gender ?? "FEMALE",
      dateOfBirth: initialPayload.dateOfBirth ?? "",
      idCardNumber: initialPayload.idCardNumber ?? "",
      educationLevel: initialPayload.educationLevel ?? "",
      graduationDate: initialPayload.graduationDate ?? "",
      graduationPlace: initialPayload.graduationPlace ?? "",
      employmentDate: initialPayload.employmentDate ?? "",
      hasTraining: toBoolean(initialPayload.hasTraining),
      hasPracticeCert: toBoolean(initialPayload.hasPracticeCert),
      practiceCertNumber: initialPayload.practiceCertNumber ?? "",
      practiceCertDate: initialPayload.practiceCertDate ?? "",
      practiceCertPlace: initialPayload.practiceCertPlace ?? "",
      trainingDate: initialPayload.trainingDate ?? "",
      trainingPlace: initialPayload.trainingPlace ?? "",
    },
  });

  const watchedValues = useWatch({ control: form.control }) as Partial<PersonnelFormValues>;
  const hasPracticeCertValue = watchedValues.hasPracticeCert === true;
  const hasTrainingValue = watchedValues.hasTraining === true;
  const missingRequiredFields = getMissingRequiredFields(watchedValues);
  const isDetailsComplete = missingRequiredFields.length === 0;
  const pendingAttachmentList = pendingAttachments.map((file) => ({
    objectName: `pending:${file.lastModified}:${file.name}`,
    name: file.name,
    category: PERSONNEL_CREATE_ATTACHMENT_CATEGORY,
  }));
  const currentAttachments = [...savedAttachments, ...pendingAttachmentList];
  const isMissingAttachments = currentAttachments.length === 0;
  const hasPendingAttachments = pendingAttachments.length > 0;
  const canSubmit = isDetailsComplete && !isMissingAttachments && !isPending && !isUploading;
  const errors = form.formState.errors;

  const workflowSteps = [
    {
      id: "DETAILS" as const,
      title: "Thông tin",
      description: isDetailsComplete ? "Đã đủ dữ liệu" : `${missingRequiredFields.length} mục thiếu`,
      complete: isDetailsComplete,
      icon: FileText,
    },
    {
      id: "PRINT" as const,
      title: "In báo cáo",
      description: draftId ? "Bản nháp đã lưu" : "Cần lưu trước",
      complete: Boolean(draftId),
      icon: Printer,
    },
    {
      id: "ATTACH" as const,
      title: "Hồ sơ PDF",
      description: isMissingAttachments ? "Chưa có tệp" : `${currentAttachments.length} tệp`,
      complete: !isMissingAttachments,
      icon: Upload,
    },
  ];

  const uploadSelectedFiles = async () => {
    const uploadSingleFile = async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("scope", PERSONNEL_CREATE_UPLOAD_SCOPE);
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const data = (await response.json()) as UploadResponse;
      if (!response.ok || !data.objectName) {
        throw new Error(data.error || "Lỗi tải file");
      }
      return {
        objectName: data.objectName,
        name: file.name,
        category: PERSONNEL_CREATE_ATTACHMENT_CATEGORY,
      } satisfies UploadedAttachment;
    };

    return Promise.all(pendingAttachments.map((file) => uploadSingleFile(file)));
  };

  const buildPayload = () => {
    const values = form.getValues();
    return {
      ...values,
    } satisfies PersonnelCreateDraftPayload;
  };

  const saveCurrentDraft = async (showToast: boolean) => {
    setIsUploading(true);
    try {
      const uploadedAttachments = hasPendingAttachments ? await uploadSelectedFiles() : [];
      const attachments = [...savedAttachments, ...uploadedAttachments];
      const res = await saveReportDraft({
        draftId: draftId || undefined,
        type: "PERSONNEL_CREATE",
        payload: buildPayload(),
        attachments,
      });

      if (res?.error || !res?.draft) {
        toast.error(res?.error || "Không thể lưu tạm báo cáo");
        return null;
      }

      setDraftId(res.draft.id);
      setSavedAttachments(res.draft.attachments);
      setPendingAttachments([]);
      setFileInputVersion((current) => current + 1);
      if (showToast) toast.success("Đã lưu tạm báo cáo nhân sự mới");
      router.refresh();
      return res.draft;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const ensureDetailsComplete = () => {
    if (isDetailsComplete) return true;
    setActiveStep("DETAILS");
    toast.error(`Còn thiếu thông tin: ${missingRequiredFields[0]?.label}`);
    return false;
  };

  const handleMoveToPrintStep = async () => {
    if (!ensureDetailsComplete()) return;

    const isValid = await form.trigger();
    if (!isValid) {
      setActiveStep("DETAILS");
      toast.error("Vui lòng kiểm tra lại các trường bắt buộc");
      return;
    }

    const savedDraft = await saveCurrentDraft(false);
    if (!savedDraft) return;

    setActiveStep("PRINT");
    toast.success("Đã lưu thông tin. Có thể in báo cáo.");
  };

  const handlePrintDraft = async () => {
    if (!ensureDetailsComplete()) return;

    const isValid = await form.trigger();
    if (!isValid) {
      setActiveStep("DETAILS");
      toast.error("Vui lòng kiểm tra lại các trường bắt buộc trước khi in");
      return;
    }

    const savedDraft = await saveCurrentDraft(false);
    if (!savedDraft) return;

    router.push(`/facility/personnel/create/print?draftId=${encodeURIComponent(savedDraft.id)}`);
  };

  const handleMoveToAttachStep = async () => {
    if (!ensureDetailsComplete()) return;

    const savedDraft = await saveCurrentDraft(false);
    if (!savedDraft) return;

    setActiveStep("ATTACH");
  };

  const handleSubmitDraft = async () => {
    if (!ensureDetailsComplete()) return;

    const isValid = await form.trigger();
    if (!isValid) {
      setActiveStep("DETAILS");
      toast.error("Vui lòng kiểm tra lại thông tin nhân sự");
      return;
    }

    if (isMissingAttachments) {
      setActiveStep("ATTACH");
      toast.error("Vui lòng đính kèm hồ sơ PDF trước khi nộp báo cáo");
      return;
    }

    const savedDraft = await saveCurrentDraft(false);
    if (!savedDraft) return;

    startTransition(() => {
      submitReportDraft(savedDraft.id)
        .then((res) => {
          if (res?.error) {
            toast.error(res.error);
          } else {
            toast.success("Đã nộp báo cáo nhân sự mới đến Sở Y tế");
            router.push("/facility/personnel");
          }
        })
        .catch((error) => {
          toast.error(error instanceof Error ? error.message : String(error));
        });
    });
  };

  const addSelectedFiles = (files: File[]) => {
    if (files.length === 0) return;

    const invalidTypeFile = files.find((file) => !isPdfFile(file));
    if (invalidTypeFile) {
      toast.error(`Chỉ được đính kèm file PDF: ${invalidTypeFile.name}`);
      setFileInputVersion((current) => current + 1);
      return;
    }

    const oversizedFile = files.find((file) => file.size > MAX_ATTACHMENT_SIZE_BYTES);
    if (oversizedFile) {
      toast.error(`Mỗi file PDF không được quá ${MAX_ATTACHMENT_SIZE_MB}MB: ${oversizedFile.name}`);
      setFileInputVersion((current) => current + 1);
      return;
    }

    setPendingAttachments((current) => mergeFiles(current, files));
    setFileInputVersion((current) => current + 1);
    setActiveStep("ATTACH");
  };

  const removePendingAttachment = (fileToRemove: File) => {
    const key = getFileKey(fileToRemove);
    setPendingAttachments((current) => current.filter((file) => getFileKey(file) !== key));
  };

  const removeSavedAttachment = (attachment: ReportDraftAttachment) => {
    setSavedAttachments((current) =>
      current.filter((item) => item.objectName !== attachment.objectName)
    );
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    addSelectedFiles(Array.from(event.dataTransfer.files ?? []));
  };

  const renderDetailsStep = () => (
    <div className="space-y-7">
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
        <section className="space-y-4">
          <div className="border-b border-slate-200 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-blue-700">
              Thông tin cơ bản
            </h3>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Họ và tên *</label>
            <input
              {...form.register("fullName", { required: true })}
              aria-invalid={!!errors.fullName}
              className={fieldClass(!!errors.fullName)}
              placeholder="VD: Nguyễn Văn A"
            />
            <FieldError show={!!errors.fullName} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Ngày sinh *</label>
              <input
                type="date"
                {...form.register("dateOfBirth", { required: true })}
                aria-invalid={!!errors.dateOfBirth}
                className={`${fieldClass(!!errors.dateOfBirth)} [color-scheme:light]`}
              />
              <FieldError show={!!errors.dateOfBirth} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Giới tính *</label>
              <select
                {...form.register("gender", { required: true })}
                aria-invalid={!!errors.gender}
                className={fieldClass(!!errors.gender)}
              >
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
              </select>
              <FieldError show={!!errors.gender} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Số CCCD / CMND *
            </label>
            <input
              {...form.register("idCardNumber", { required: true })}
              aria-invalid={!!errors.idCardNumber}
              className={fieldClass(!!errors.idCardNumber)}
              placeholder="Số định danh cá nhân"
            />
            <FieldError show={!!errors.idCardNumber} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Ngày bắt đầu làm việc tại cơ sở *
            </label>
            <input
              type="date"
              {...form.register("employmentDate", { required: true })}
              aria-invalid={!!errors.employmentDate}
              className={`${fieldClass(!!errors.employmentDate)} [color-scheme:light]`}
            />
            <FieldError show={!!errors.employmentDate} />
          </div>
        </section>

        <section className="space-y-4">
          <div className="border-b border-slate-200 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-blue-700">
              Chuyên môn và đào tạo
            </h3>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Trình độ chuyên môn *
            </label>
            <input
              {...form.register("educationLevel", { required: true })}
              aria-invalid={!!errors.educationLevel}
              className={fieldClass(!!errors.educationLevel)}
              placeholder="VD: Dược sĩ đại học, Cao đẳng Dược..."
            />
            <FieldError show={!!errors.educationLevel} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Ngày tốt nghiệp *
              </label>
              <input
                type="date"
                {...form.register("graduationDate", { required: true })}
                aria-invalid={!!errors.graduationDate}
                className={`${fieldClass(!!errors.graduationDate)} [color-scheme:light]`}
              />
              <FieldError show={!!errors.graduationDate} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Nơi tốt nghiệp *
              </label>
              <input
                {...form.register("graduationPlace", { required: true })}
                aria-invalid={!!errors.graduationPlace}
                className={fieldClass(!!errors.graduationPlace)}
                placeholder="Tên trường..."
              />
              <FieldError show={!!errors.graduationPlace} />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 transition hover:bg-slate-100">
              <input
                type="checkbox"
                {...form.register("hasPracticeCert")}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-semibold text-slate-700">Đã có chứng chỉ hành nghề</span>
            </label>

            {hasPracticeCertValue && (
              <div className="space-y-4 border-l-2 border-blue-100 pl-4">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Số CCHN *
                  </label>
                  <input
                    {...form.register("practiceCertNumber", { required: hasPracticeCertValue })}
                    aria-invalid={!!errors.practiceCertNumber}
                    className={fieldClass(!!errors.practiceCertNumber)}
                    placeholder="Nhập số CCHN..."
                  />
                  <FieldError show={!!errors.practiceCertNumber} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Ngày cấp *
                    </label>
                    <input
                      type="date"
                      {...form.register("practiceCertDate", { required: hasPracticeCertValue })}
                      aria-invalid={!!errors.practiceCertDate}
                      className={`${fieldClass(!!errors.practiceCertDate)} [color-scheme:light]`}
                    />
                    <FieldError show={!!errors.practiceCertDate} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Nơi cấp *
                    </label>
                    <input
                      {...form.register("practiceCertPlace", { required: hasPracticeCertValue })}
                      aria-invalid={!!errors.practiceCertPlace}
                      className={fieldClass(!!errors.practiceCertPlace)}
                      placeholder="VD: Sở Y tế Hà Nội"
                    />
                    <FieldError show={!!errors.practiceCertPlace} />
                  </div>
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 transition hover:bg-slate-100">
              <input
                type="checkbox"
                {...form.register("hasTraining")}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm font-semibold text-slate-700">
                Đã tham gia đào tạo liên tục (CME)
              </span>
            </label>

            {hasTrainingValue && (
              <div className="grid grid-cols-1 gap-4 border-l-2 border-emerald-100 pl-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Ngày đào tạo *
                  </label>
                  <input
                    type="date"
                    {...form.register("trainingDate", { required: hasTrainingValue })}
                    aria-invalid={!!errors.trainingDate}
                    className={`${fieldClass(!!errors.trainingDate)} [color-scheme:light]`}
                  />
                  <FieldError show={!!errors.trainingDate} />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Nơi đào tạo *
                  </label>
                  <input
                    {...form.register("trainingPlace", { required: hasTrainingValue })}
                    aria-invalid={!!errors.trainingPlace}
                    className={fieldClass(!!errors.trainingPlace)}
                    placeholder="VD: Bệnh viện XYZ"
                  />
                  <FieldError show={!!errors.trainingPlace} />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );

  const renderPrintStep = () => (
    <section className="space-y-5">
      <div className="border-b border-slate-200 pb-3">
        <h3 className="text-base font-bold text-slate-900">In báo cáo để ký xác nhận</h3>
        <p className="mt-1 text-sm text-slate-500">
          Bản in dùng dữ liệu mới nhất trong form. Khi bấm in, hệ thống sẽ lưu bản nháp trước.
        </p>
      </div>

      {!isDetailsComplete && (
        <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Chưa đủ thông tin để in báo cáo.</p>
            <p className="mt-1">Mục cần bổ sung đầu tiên: {missingRequiredFields[0]?.label}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="border-t border-slate-200 pt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Bước 1</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">Kiểm tra thông tin</p>
        </div>
        <div className="border-t border-slate-200 pt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Bước 2</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">In và ký báo cáo</p>
        </div>
        <div className="border-t border-slate-200 pt-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Bước 3</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">Quay lại đính kèm PDF</p>
        </div>
      </div>
    </section>
  );

  const renderAttachStep = () => (
    <section className="space-y-5">
      <div className="border-b border-slate-200 pb-3">
        <h3 className="text-base font-bold text-slate-900">Hồ sơ đính kèm PDF</h3>
        <p className="mt-1 text-sm text-slate-500">
          Mỗi file tối đa {MAX_ATTACHMENT_SIZE_MB}MB. Có thể chọn nhiều file trong một lần.
        </p>
      </div>

      <label
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={[
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-5 py-10 text-center transition",
          isDragging
            ? "border-blue-400 bg-blue-50"
            : "border-slate-300 bg-slate-50/70 hover:border-blue-300 hover:bg-blue-50/40",
        ].join(" ")}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-white text-blue-700 ring-1 ring-slate-200">
          <Upload className="h-5 w-5" />
        </span>
        <span className="text-sm font-bold text-slate-800">Chọn hoặc thả file PDF vào đây</span>
        <span className="text-xs font-medium text-slate-500">
          Chỉ nhận PDF, tự loại tệp trùng khi chọn nhiều lần
        </span>
        <input
          key={fileInputVersion}
          type="file"
          multiple
          accept="application/pdf,.pdf"
          onChange={(event) => addSelectedFiles(Array.from(event.target.files ?? []))}
          className="hidden"
        />
      </label>

      {(pendingAttachments.length > 0 || savedAttachments.length > 0) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <p className="text-sm font-bold text-slate-800">Danh sách hồ sơ</p>
            <p className="text-xs font-semibold text-slate-500">{currentAttachments.length} tệp</p>
          </div>

          <ul className="space-y-2">
            {savedAttachments.map((attachment) => (
              <li
                key={attachment.objectName}
                className="flex items-center justify-between gap-3 rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-900"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <FileCheck2 className="h-4 w-4 shrink-0" />
                  <span className="truncate" title={attachment.name}>
                    {attachment.name}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="hidden text-xs font-bold text-emerald-700 sm:inline">Đã tải lên</span>
                  <button
                    type="button"
                    onClick={() => removeSavedAttachment(attachment)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-emerald-800 transition hover:bg-emerald-100"
                    aria-label={`Gỡ ${attachment.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </span>
              </li>
            ))}

            {pendingAttachments.map((selectedFile) => (
              <li
                key={getFileKey(selectedFile)}
                className="flex items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-sm text-blue-900"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate" title={selectedFile.name}>
                      {selectedFile.name}
                    </span>
                    <span className="block text-xs font-medium text-blue-700">
                      {formatFileSize(selectedFile.size)}
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="hidden text-xs font-bold text-blue-700 sm:inline">Chờ tải lên</span>
                  <button
                    type="button"
                    onClick={() => removePendingAttachment(selectedFile)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-blue-800 transition hover:bg-blue-100"
                    aria-label={`Gỡ ${selectedFile.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );

  const renderActiveStep = () => {
    if (activeStep === "PRINT") return renderPrintStep();
    if (activeStep === "ATTACH") return renderAttachStep();
    return renderDetailsStep();
  };

  const primaryDisabledReason = !isDetailsComplete
    ? "Còn thiếu thông tin nhân sự"
    : isMissingAttachments
      ? "Chưa có hồ sơ PDF"
      : undefined;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
      <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Báo cáo thêm nhân sự mới</h2>
          <p className="mt-1 text-sm text-slate-500">
            Hoàn tất thông tin, in báo cáo, đính kèm PDF rồi nộp đến Sở Y tế.
          </p>
        </div>
        <Link
          href="/facility/personnel"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Trở về
        </Link>
      </div>

      <div className="grid gap-3 border-b border-slate-200 bg-slate-50/70 p-4 md:grid-cols-3">
        {workflowSteps.map((step) => (
          <StepBadge
            key={step.id}
            step={step.id}
            activeStep={activeStep}
            complete={step.complete}
            title={step.title}
            description={step.description}
            icon={step.icon}
            onClick={() => setActiveStep(step.id)}
          />
        ))}
      </div>

      {draftId && (
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm font-medium text-amber-900">
          Báo cáo đang được lưu tạm. Admin chưa tiếp nhận cho đến khi bạn nộp báo cáo.
        </div>
      )}

      <form onSubmit={(event) => event.preventDefault()} className="p-5">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0">{renderActiveStep()}</div>

          <aside className="space-y-4 border-t border-slate-200 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Trạng thái
              </p>
              <div className="mt-3 space-y-3">
                <div className="flex items-start gap-2 text-sm">
                  {isDetailsComplete ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 text-amber-600" />
                  )}
                  <div>
                    <p className="font-bold text-slate-800">Thông tin nhân sự</p>
                    <p className="text-xs font-medium text-slate-500">
                      {isDetailsComplete ? "Đã đủ thông tin" : `${missingRequiredFields.length} mục còn thiếu`}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-sm">
                  {draftId ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 text-slate-400" />
                  )}
                  <div>
                    <p className="font-bold text-slate-800">Bản nháp</p>
                    <p className="text-xs font-medium text-slate-500">
                      {draftId ? "Đã lưu trên hệ thống" : "Chưa lưu"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-sm">
                  {!isMissingAttachments ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 text-amber-600" />
                  )}
                  <div>
                    <p className="font-bold text-slate-800">Hồ sơ PDF</p>
                    <p className="text-xs font-medium text-slate-500">
                      {isMissingAttachments ? "Chưa có tệp" : `${currentAttachments.length} tệp hợp lệ`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {missingRequiredFields.length > 0 && (
              <div className="border-t border-slate-200 pt-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Cần bổ sung
                </p>
                <ul className="mt-2 space-y-1 text-sm font-medium text-slate-700">
                  {missingRequiredFields.slice(0, 6).map((field) => (
                    <li key={field.name} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      {field.label}
                    </li>
                  ))}
                  {missingRequiredFields.length > 6 && (
                    <li className="text-xs text-slate-500">
                      +{missingRequiredFields.length - 6} mục khác
                    </li>
                  )}
                </ul>
              </div>
            )}
          </aside>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-slate-500">
            {activeStep === "ATTACH"
              ? primaryDisabledReason || "Đủ điều kiện nộp báo cáo."
              : activeStep === "PRINT"
                ? "In bản báo cáo, ký xác nhận, sau đó chuyển sang đính kèm PDF."
                : "Tiếp tục sang bước in sẽ tự lưu thông tin trước khi chuyển bước."}
          </p>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {activeStep === "DETAILS" && (
              <button
                type="button"
                onClick={handleMoveToPrintStep}
                disabled={isPending || isUploading}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:opacity-50 sm:w-auto"
              >
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                Tiếp tục sang bước in
              </button>
            )}

            {activeStep === "PRINT" && (
              <>
                <button
                  type="button"
                  onClick={handleMoveToAttachStep}
                  disabled={isPending || isUploading || !isDetailsComplete}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 sm:w-auto"
                >
                  <Upload className="h-4 w-4" />
                  Sang bước đính kèm
                </button>
                <button
                  type="button"
                  onClick={handlePrintDraft}
                  disabled={isPending || isUploading || !isDetailsComplete}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:opacity-50 sm:w-auto"
                >
                  {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                  In báo cáo
                </button>
              </>
            )}

            {activeStep === "ATTACH" && (
              <button
                type="button"
                onClick={handleSubmitDraft}
                disabled={!canSubmit}
                title={primaryDisabledReason}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:opacity-50 sm:w-auto"
              >
                {isPending || isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Nộp báo cáo đến Sở Y tế
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
