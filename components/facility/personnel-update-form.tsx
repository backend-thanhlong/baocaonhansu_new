"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { saveReportDraft, submitReportDraft } from "@/actions/report-drafts";
import type { PersonnelCertUpdateDraftPayload, ReportDraftClient } from "@/lib/report-drafts";
import {
  ArrowLeft,
  ShieldCheck,
  BookOpen,
  Upload,
  FileCheck,
  Loader2,
  Save,
  Send,
} from "lucide-react";

interface UpdateFormProps {
  personnel: {
    id: string;
    fullName: string;
    hasPracticeCert: boolean;
    practiceCertNumber: string | null;
    practiceCertDate: Date | null;
    practiceCertPlace: string | null;
    hasTraining: boolean;
    trainingDate: Date | null;
    trainingPlace: string | null;
  };
  initialDraft?: ReportDraftClient | null;
}

function toBoolean(value: unknown) {
  return value === true || value === "true";
}

export function PersonnelUpdateForm({ personnel, initialDraft }: UpdateFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const initialPayload = (initialDraft?.payload ?? {}) as PersonnelCertUpdateDraftPayload;
  const initialAttachment = initialDraft?.attachments[0];
  const [draftId, setDraftId] = useState(initialDraft?.id ?? "");

  const [updateCCHN, setUpdateCCHN] = useState(toBoolean(initialPayload.updateCCHN));
  const [updateCME, setUpdateCME] = useState(toBoolean(initialPayload.updateCME));

  const [certNumber, setCertNumber] = useState(initialPayload.practiceCertNumber ?? "");
  const [certDate, setCertDate] = useState(initialPayload.practiceCertDate ?? "");
  const [certPlace, setCertPlace] = useState(initialPayload.practiceCertPlace ?? "");

  const [trainingDate, setTrainingDate] = useState(initialPayload.trainingDate ?? "");
  const [trainingPlace, setTrainingPlace] = useState(initialPayload.trainingPlace ?? "");

  const [proofFileObjectName, setProofFileObjectName] = useState(initialAttachment?.objectName ?? "");
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState(initialAttachment?.name ?? "");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setFileName(file.name);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const result = await res.json();

      if (result.success && result.objectName) {
        setProofFileObjectName(result.objectName);
        toast.success("Tải tệp thành công!");
      } else {
        toast.error(result.error || "Lỗi tải tệp");
        setFileName("");
      }
    } catch {
      toast.error("Lỗi kết nối khi tải tệp");
      setFileName("");
    } finally {
      setUploading(false);
    }
  };

  const buildPayload = () => ({
    personnelId: personnel.id,
    updateCCHN,
    practiceCertNumber: certNumber,
    practiceCertDate: certDate,
    practiceCertPlace: certPlace,
    updateCME,
    trainingDate,
    trainingPlace,
  } satisfies PersonnelCertUpdateDraftPayload);

  const saveCurrentDraft = async (showToast: boolean) => {
    const res = await saveReportDraft({
      draftId: draftId || undefined,
      type: "PERSONNEL_CERT_UPDATE",
      payload: buildPayload(),
      attachments: proofFileObjectName
        ? [{ objectName: proofFileObjectName, name: fileName || "Tệp chứng minh", category: "OTHER" as const }]
        : [],
    });

    if (res?.error || !res?.draft) {
      toast.error(res?.error || "Không thể lưu tạm bản cập nhật");
      return null;
    }

    setDraftId(res.draft.id);
    if (showToast) toast.success("Đã lưu tạm bản cập nhật CCHN/CME");
    router.refresh();
    return res.draft;
  };

  const handleSaveDraft = async () => {
    await saveCurrentDraft(true);
  };

  const handleSubmitDraft = async () => {
    if (!draftId) {
      toast.error("Vui lòng bấm Lưu tạm trước khi nộp báo cáo");
      return;
    }

    const savedDraft = await saveCurrentDraft(false);
    if (!savedDraft) return;

    startTransition(async () => {
      const result = await submitReportDraft(savedDraft.id);

      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Đã nộp cập nhật CCHN/CME đến Sở Y tế");
        router.push(`/facility/personnel/${personnel.id}`);
        router.refresh();
      }
    });
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm font-medium text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand/50 transition-all";
  const labelClass = "block text-sm font-semibold text-foreground mb-1.5";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href={`/facility/personnel/${personnel.id}`}
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-brand transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại hồ sơ
      </Link>

      <div className="bg-card rounded-3xl border border-border/60 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-border/40 bg-muted/20">
          <h1 className="font-heading text-xl font-extrabold tracking-tight">
            Cập nhật CCHN / CME
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Nhân sự: <strong className="text-foreground">{personnel.fullName}</strong>
          </p>
        </div>

        {draftId && (
          <div className="mx-8 mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Bản cập nhật đang được lưu tạm. Admin chưa tiếp nhận cho đến khi bạn nộp báo cáo.
          </div>
        )}

        <form onSubmit={(event) => event.preventDefault()} className="p-8 space-y-8">
          {/* CCHN Section */}
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={updateCCHN}
                onChange={(e) => setUpdateCCHN(e.target.checked)}
                className="h-5 w-5 rounded-md border-border text-brand focus:ring-brand/40"
              />
              <ShieldCheck className="h-5 w-5 text-brand" />
              <span className="font-heading font-bold text-base">
                Cập nhật Chứng chỉ Hành nghề (CCHN)
              </span>
              {personnel.hasPracticeCert && (
                <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                  Đã có
                </span>
              )}
            </label>

            {updateCCHN && (
              <div className="ml-8 grid grid-cols-1 md:grid-cols-2 gap-4 p-5 bg-muted/20 rounded-2xl border border-border/40">
                <div>
                  <label className={labelClass}>Số CCHN *</label>
                  <input
                    type="text"
                    required
                    value={certNumber}
                    onChange={(e) => setCertNumber(e.target.value)}
                    className={inputClass}
                    placeholder="VD: 001234/CCHN-HCM"
                  />
                </div>
                <div>
                  <label className={labelClass}>Ngày cấp *</label>
                  <input
                    type="date"
                    required
                    value={certDate}
                    onChange={(e) => setCertDate(e.target.value)}
                    className={`${inputClass} [color-scheme:light]`}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Nơi cấp *</label>
                  <input
                    type="text"
                    required
                    value={certPlace}
                    onChange={(e) => setCertPlace(e.target.value)}
                    className={inputClass}
                    placeholder="VD: Sở Y tế TP.HCM"
                  />
                </div>
              </div>
            )}
          </div>

          {/* CME Section */}
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={updateCME}
                onChange={(e) => setUpdateCME(e.target.checked)}
                className="h-5 w-5 rounded-md border-border text-brand focus:ring-brand/40"
              />
              <BookOpen className="h-5 w-5 text-amber-500" />
              <span className="font-heading font-bold text-base">
                Cập nhật Đào tạo Liên tục (CME)
              </span>
              {personnel.hasTraining && (
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                  Đã có
                </span>
              )}
            </label>

            {updateCME && (
              <div className="ml-8 grid grid-cols-1 md:grid-cols-2 gap-4 p-5 bg-muted/20 rounded-2xl border border-border/40">
                <div>
                  <label className={labelClass}>Ngày đào tạo *</label>
                  <input
                    type="date"
                    required
                    value={trainingDate}
                    onChange={(e) => setTrainingDate(e.target.value)}
                    className={`${inputClass} [color-scheme:light]`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Nơi đào tạo *</label>
                  <input
                    type="text"
                    required
                    value={trainingPlace}
                    onChange={(e) => setTrainingPlace(e.target.value)}
                    className={inputClass}
                    placeholder="VD: Đại học Y Dược TP.HCM"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Proof Upload (REQUIRED) */}
          <div className="space-y-3">
            <p className="font-heading font-bold text-base flex items-center gap-2">
              <Upload className="h-5 w-5 text-brand" />
              Tệp chứng minh
              <span className="text-destructive text-sm">*Bắt buộc</span>
            </p>
            <p className="text-xs text-muted-foreground ml-7">
              Scan hoặc ảnh chụp rõ ràng giấy tờ: CCHN, Chứng nhận CME, Quyết định cấp...
            </p>
            <div className="ml-7">
              {proofFileObjectName ? (
                <div className="flex items-center gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <FileCheck className="h-5 w-5" />
                  <span className="text-sm font-semibold truncate flex-1">{fileName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setProofFileObjectName("");
                      setFileName("");
                    }}
                    className="text-xs font-medium text-destructive hover:underline"
                  >
                    Xóa
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed border-brand/30 bg-brand/5 cursor-pointer hover:bg-brand/10 hover:border-brand/50 transition-all">
                  {uploading ? (
                    <Loader2 className="h-8 w-8 text-brand animate-spin" />
                  ) : (
                    <Upload className="h-8 w-8 text-brand/60" />
                  )}
                  <span className="text-sm font-semibold text-brand">
                    {uploading ? "Đang tải lên..." : "Bấm để chọn tệp hoặc kéo thả"}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-border/40">
            <Link
              href={`/facility/personnel/${personnel.id}`}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
            >
              Hủy bỏ
            </Link>
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isPending || uploading}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-6 text-sm font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              Lưu tạm
            </button>
            <button
              type="button"
              onClick={handleSubmitDraft}
              disabled={isPending || uploading || !draftId}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md hover:bg-brand/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Nộp báo cáo đến Sở Y tế
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
