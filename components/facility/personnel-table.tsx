"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, UserMinus, Eye, Printer, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { saveReportDraft, submitReportDraft } from "@/actions/report-drafts";
import {
  getDraftPersonnelId,
  type PersonnelResignationDraftPayload,
  type ReportDraftClient,
} from "@/lib/report-drafts";
import { toast } from "sonner";

type PersonnelRow = {
  id: string;
  fullName: string;
  gender: "MALE" | "FEMALE";
  dateOfBirth: Date | string;
  idCardNumber: string;
  educationLevel: string;
  graduationDate: Date | string;
  graduationPlace: string;
  employmentDate: Date | string;
  hasTraining: boolean;
  trainingDate: Date | string | null;
  trainingPlace: string | null;
  hasPracticeCert: boolean;
  practiceCertNumber: string | null;
  practiceCertDate: Date | string | null;
  practiceCertPlace: string | null;
  status: "ACTIVE" | "RESIGNED";
  resignationRecord: {
    resignationDate: Date | string;
    reason: string;
  } | null;
};

export function PersonnelTable({
  personnel,
  canMutate = true,
  resignationDrafts = [],
}: {
  personnel: PersonnelRow[];
  canMutate?: boolean;
  resignationDrafts?: ReportDraftClient[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"ACTIVE" | "RESIGNED">("ACTIVE");
  const filteredPersonnel = personnel.filter(p => p.status === activeTab);

  const draftByPersonnelId = useMemo(() => {
    const map = new Map<string, ReportDraftClient>();
    resignationDrafts.forEach((draft) => {
      const personnelId = getDraftPersonnelId(draft);
      if (personnelId) map.set(personnelId, draft);
    });
    return map;
  }, [resignationDrafts]);

  const [resignData, setResignData] = useState<{id: string, name: string, draftId?: string} | null>(null);
  const [reason, setReason] = useState("");
  const [resignDate, setResignDate] = useState("");
  const [isPending, startTransition] = useTransition();

  const openResignDialog = (person: PersonnelRow) => {
    const draft = draftByPersonnelId.get(person.id);
    const payload = draft?.payload as PersonnelResignationDraftPayload | undefined;
    setResignData({ id: person.id, name: person.fullName, draftId: draft?.id });
    setReason(payload?.reason ?? "");
    setResignDate(payload?.resignationDate ?? "");
  };

  const closeResignDialog = () => {
    setResignData(null);
    setReason("");
    setResignDate("");
  };

  const saveResignationDraft = async (showToast: boolean) => {
    if (!resignData) return;

    const res = await saveReportDraft({
      draftId: resignData.draftId,
      type: "PERSONNEL_RESIGNATION",
      payload: {
        personnelId: resignData.id,
        resignationDate: resignDate,
        reason,
      },
      attachments: [],
    });

    if (res?.error || !res?.draft) {
      toast.error(res?.error || "Không thể lưu tạm báo cáo nghỉ việc");
      return null;
    }

    setResignData((current) => current ? { ...current, draftId: res.draft.id } : current);
    if (showToast) toast.success("Đã lưu tạm báo cáo nghỉ việc");
    router.refresh();
    return res.draft;
  };

  const handleSaveResignationDraft = async () => {
    await saveResignationDraft(true);
  };

  const handleSubmitResignationDraft = async () => {
    if (!resignData?.draftId) {
      toast.error("Vui lòng bấm Lưu tạm trước khi nộp báo cáo");
      return;
    }

    const savedDraft = await saveResignationDraft(false);
    if (!savedDraft) return;

    startTransition(() => {
      submitReportDraft(savedDraft.id).then((res) => {
        if (res?.error) {
          toast.error(res.error);
        } else {
          toast.success("Đã nộp báo cáo nghỉ việc đến Sở Y tế");
          closeResignDialog();
          router.refresh();
        }
      });
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold">Danh sách nhân sự</h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={`/facility/personnel/print?status=${activeTab}`}
            className="flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-700 transition hover:bg-slate-50"
          >
            <Printer className="w-5 h-5 mr-2" /> In báo cáo
          </Link>
          {canMutate && (
            <Link
              href="/facility/personnel/create"
              className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Plus className="w-5 h-5 mr-2" /> Báo cáo Thêm mới
            </Link>
          )}
        </div>
      </div>

      <div className="flex space-x-1 bg-white border border-slate-200 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("ACTIVE")}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${activeTab === 'ACTIVE' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}
        >
          Đang làm việc
        </button>
        <button
          onClick={() => setActiveTab("RESIGNED")}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${activeTab === 'RESIGNED' ? 'bg-rose-600 text-white' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}
        >
          Đã nghỉ việc
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium whitespace-nowrap text-center w-12">STT</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Họ và tên</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Giới tính</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Ngày sinh</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Số CCCD</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Trình độ CM</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Ngày TN</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Nơi TN</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap text-center">Có CCHN</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Số CCHN</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Cấp ngày</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Nơi cấp</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap text-center">Đào tạo LS</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Ngày ĐT</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Nơi ĐT</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Ngày vào làm</th>
              {activeTab === "RESIGNED" && (
                <>
                  <th className="px-4 py-3 font-medium whitespace-nowrap text-rose-600">Ngày nghỉ</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap text-rose-600">Lý do</th>
                </>
              )}
              <th className="px-4 py-3 font-medium text-right sticky right-0 bg-slate-100 z-10 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)]">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredPersonnel.length === 0 ? (
              <tr>
                <td colSpan={activeTab === "ACTIVE" ? 12 : 14} className="px-6 py-8 text-center text-slate-500">
                  Chưa có nhân sự nào trong danh sách
                </td>
              </tr>
            ) : (
              filteredPersonnel.map((p, index) => (
                <tr key={p.id} className="hover:bg-slate-50 transition group">
                  <td className="px-4 py-4 whitespace-nowrap text-center font-medium text-slate-500 w-12">{index + 1}</td>
                  <td className="px-4 py-4 font-medium text-slate-700 whitespace-nowrap">{p.fullName}</td>
                  <td className="px-4 py-4 whitespace-nowrap">{p.gender === 'MALE' ? 'Nam' : 'Nữ'}</td>
                  <td className="px-4 py-4 whitespace-nowrap">{format(new Date(p.dateOfBirth), "dd/MM/yyyy")}</td>
                  <td className="px-4 py-4 text-blue-500 font-mono whitespace-nowrap">{p.idCardNumber}</td>
                  <td className="px-4 py-4 whitespace-nowrap truncate max-w-[200px]" title={p.educationLevel}>{p.educationLevel}</td>
                  <td className="px-4 py-4 whitespace-nowrap">{format(new Date(p.graduationDate), "dd/MM/yyyy")}</td>
                  <td className="px-4 py-4 whitespace-nowrap truncate max-w-[150px]" title={p.graduationPlace}>{p.graduationPlace}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-center">
                    {p.hasPracticeCert ? (
                      <span className="text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md text-xs font-medium border border-emerald-200">Có</span>
                    ) : (
                      <span className="text-slate-500 bg-slate-50 px-2 py-1 rounded-md text-xs font-medium border border-slate-200">Không</span>
                    )}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-slate-600">{p.practiceCertNumber || "-"}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-slate-600">{p.practiceCertDate ? format(new Date(p.practiceCertDate), "dd/MM/yyyy") : "-"}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-slate-600 truncate max-w-[150px]" title={p.practiceCertPlace || ""}>{p.practiceCertPlace || "-"}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-center">
                    {p.hasTraining ? (
                      <span className="text-amber-600 bg-amber-50 px-2 py-1 rounded-md text-xs font-medium border border-amber-200">Có</span>
                    ) : (
                      <span className="text-slate-500 bg-slate-50 px-2 py-1 rounded-md text-xs font-medium border border-slate-200">Không</span>
                    )}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-slate-600">{p.trainingDate ? format(new Date(p.trainingDate), "dd/MM/yyyy") : "-"}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-slate-600 truncate max-w-[150px]" title={p.trainingPlace || ""}>{p.trainingPlace || "-"}</td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    {format(new Date(p.employmentDate), "dd/MM/yyyy")}
                  </td>
                  {activeTab === "RESIGNED" && (
                    <>
                      <td className="px-4 py-4 whitespace-nowrap text-rose-600 font-medium">
                        {p.resignationRecord ? format(new Date(p.resignationRecord.resignationDate), "dd/MM/yyyy") : "N/A"}
                      </td>
                      <td className="px-4 py-4 truncate max-w-[150px] text-slate-500" title={p.resignationRecord?.reason || ""}>
                        {p.resignationRecord?.reason || "N/A"}
                      </td>
                    </>
                  )}
                  <td className="px-4 py-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50 transition shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)]">
                    <Link
                      href={`/facility/personnel/${p.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:text-brand/80 border border-brand/30 rounded-lg px-2.5 py-1.5 bg-brand/5 hover:bg-brand/10 transition mr-2"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Chi tiết
                    </Link>
                    {activeTab === "ACTIVE" && canMutate && (
                      <button
                        onClick={() => openResignDialog(p)}
                        className="text-xs font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 px-2 py-1 rounded transition bg-white"
                      >
                        {draftByPersonnelId.has(p.id) ? "Nháp nghỉ việc" : "Nghỉ việc"}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {resignData && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded-xl max-w-md w-full p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold text-rose-400">Báo cáo nghỉ việc</h3>
              <p className="text-slate-500 text-sm mt-1">Xác nhận báo cáo nghỉ việc cho nhân sự: <strong className="text-slate-700">{resignData.name}</strong></p>
              <p className="text-rose-500 text-xs font-medium mt-2 bg-rose-500/10 p-2 rounded">
                Lưu tạm sẽ chưa gửi đến admin. Nhân sự chỉ chuyển sang &quot;Đã nghỉ việc&quot; sau khi bạn nộp báo cáo đến Sở Y tế.
              </p>
            </div>
            
            <form onSubmit={(event) => event.preventDefault()} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-600">Ngày nghỉ việc thực tế *</label>
                <input 
                  type="date" 
                  required 
                  value={resignDate} 
                  onChange={(e) => setResignDate(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none [color-scheme:light]" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-600">Lý do nghỉ việc *</label>
                <textarea 
                  required 
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none min-h-[80px]" 
                  placeholder="Ghi rõ lý do nghỉ việc..."
                />
              </div>
              
              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={closeResignDialog}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Hủy bỏ
                </button>
                <button 
                  type="button"
                  onClick={handleSaveResignationDraft}
                  disabled={isPending}
                  className="flex items-center px-4 py-2 text-sm font-medium border border-slate-300 bg-white text-slate-700 rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Lưu tạm
                </button>
                <button
                  type="button"
                  onClick={handleSubmitResignationDraft}
                  disabled={isPending || !resignData.draftId}
                  className="flex items-center px-4 py-2 text-sm font-medium bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition disabled:opacity-50"
                >
                  {isPending ? "Đang nộp..." : <><UserMinus className="w-4 h-4 mr-2"/> Nộp báo cáo đến Sở Y tế</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
