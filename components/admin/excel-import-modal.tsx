"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import { Upload, X, FileSpreadsheet, CheckCircle2, AlertCircle, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { importFacilities, type FacilityImportRow, type ImportResult } from "@/actions/facility-import";
import * as XLSX from "xlsx";

// Column mapping: Excel header (Vietnamese) -> field name
const COLUMN_MAP: Record<string, keyof FacilityImportRow> = {
  "tên cơ sở": "businessName",
  "ten co so": "businessName",
  "tên cơ sở kinh doanh": "businessName",

  "loại hình": "businessType",
  "loai hinh": "businessType",
  "loại hình kinh doanh": "businessType",

  "địa chỉ": "businessAddress",
  "dia chi": "businessAddress",
  "địa chỉ kinh doanh": "businessAddress",

  "phạm vi": "businessScope",
  "pham vi": "businessScope",
  "phạm vi kinh doanh": "businessScope",

  "số gđkkd": "licenseNumber",
  "so gdkkd": "licenseNumber",
  "số giấy phép": "licenseNumber",
  "so giay phep": "licenseNumber",
  "số giấy đủ điều kiện": "licenseNumber",
  "số giấy đủ điều kiện kinh doanh dược": "licenseNumber",

  "ngày cấp": "licenseDate",
  "ngay cap": "licenseDate",
  "ngày cấp gđkkd": "licenseDate",

  "nơi cấp": "licensePlace",
  "noi cap": "licensePlace",
  "nơi cấp gđkkd": "licensePlace",

  "người phụ trách": "managerName",
  "nguoi phu trach": "managerName",
  "người phụ trách chuyên môn": "managerName",
  "họ tên người phụ trách": "managerName",

  "số cchn": "managerCertNumber",
  "so cchn": "managerCertNumber",
  "số chứng chỉ hành nghề": "managerCertNumber",

  "ngày cấp cchn": "managerCertDate",
  "ngay cap cchn": "managerCertDate",

  "nơi cấp cchn": "managerCertPlace",
  "noi cap cchn": "managerCertPlace",
};

function normalizeHeader(header: string): string {
  return header.toLowerCase().trim().replace(/\s+/g, " ");
}

function parseExcelFile(file: File): Promise<FacilityImportRow[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Get raw rows with headers
        const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
          defval: "",
          raw: false, // Get formatted strings for dates
        });

        if (rawRows.length === 0) {
          reject(new Error("File Excel không có dữ liệu"));
          return;
        }

        // Map headers
        const firstRowKeys = Object.keys(rawRows[0]);
        const headerMapping: Record<string, keyof FacilityImportRow> = {};

        for (const key of firstRowKeys) {
          const normalized = normalizeHeader(key);
          if (COLUMN_MAP[normalized]) {
            headerMapping[key] = COLUMN_MAP[normalized];
          }
        }

        // Check minimum required columns
        const mappedFields = new Set(Object.values(headerMapping));
        const required: (keyof FacilityImportRow)[] = ["businessName", "licenseNumber"];
        const missingFields = required.filter((f) => !mappedFields.has(f));

        if (missingFields.length > 0) {
          reject(
            new Error(
              `Không tìm thấy cột bắt buộc: ${missingFields.join(", ")}. Vui lòng kiểm tra tiêu đề cột trong file Excel.`
            )
          );
          return;
        }

        // Convert rows
        const rows: FacilityImportRow[] = rawRows.map((rawRow) => {
          const mapped: Partial<FacilityImportRow> = {};
          for (const [excelKey, fieldName] of Object.entries(headerMapping)) {
            const val = rawRow[excelKey];
            mapped[fieldName] = val != null ? String(val).trim() : "";
          }
          return mapped as FacilityImportRow;
        });

        // Filter out completely empty rows
        const nonEmptyRows = rows.filter((r) =>
          Object.values(r).some((v) => v && v.trim().length > 0)
        );

        resolve(nonEmptyRows);
      } catch (err) {
        reject(new Error("Không thể đọc file Excel: " + (err as Error).message));
      }
    };
    reader.onerror = () => reject(new Error("Lỗi đọc file"));
    reader.readAsArrayBuffer(file);
  });
}

const EXPECTED_COLUMNS = [
  "Tên cơ sở",
  "Loại hình kinh doanh",
  "Địa chỉ kinh doanh",
  "Phạm vi kinh doanh",
  "Số GĐKKD",
  "Ngày cấp",
  "Nơi cấp",
  "Người phụ trách chuyên môn",
  "Số CCHN",
  "Ngày cấp CCHN",
  "Nơi cấp CCHN",
];

export function ExcelImportModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<FacilityImportRow[]>([]);
  const [parseError, setParseError] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const reset = useCallback(() => {
    setFile(null);
    setPreviewRows([]);
    setParseError("");
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const handleFile = useCallback(async (selectedFile: File) => {
    setParseError("");
    setResult(null);

    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];
    if (
      !validTypes.includes(selectedFile.type) &&
      !selectedFile.name.match(/\.(xlsx|xls)$/i)
    ) {
      setParseError("Chỉ chấp nhận file Excel (.xlsx, .xls)");
      return;
    }

    setFile(selectedFile);

    try {
      const rows = await parseExcelFile(selectedFile);
      setPreviewRows(rows);
    } catch (err) {
      setParseError((err as Error).message);
      setPreviewRows([]);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile]
  );

  const handleImport = () => {
    if (previewRows.length === 0) return;

    startTransition(async () => {
      try {
        const res = await importFacilities(previewRows);
        setResult(res);
        if (res.imported > 0) {
          toast.success(`Đã import thành công ${res.imported}/${res.totalRows} cơ sở!`);
        }
        if (res.errors.length > 0) {
          toast.error(`${res.errors.length} dòng bị lỗi, xem chi tiết bên dưới.`);
        }
      } catch (err) {
        toast.error("Lỗi import: " + (err as Error).message);
      }
    });
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      EXPECTED_COLUMNS,
      [
        "Nhà Thuốc Phúc An",
        "Nhà thuốc",
        "123 Nguyễn Huệ, Q.1, TP.HCM",
        "Thuốc thành phẩm",
        "GP-12345",
        "01/01/2024",
        "Sở Y tế TP.HCM",
        "Nguyễn Văn A",
        "CCHN-001",
        "15/06/2023",
        "Bộ Y tế",
      ],
    ]);

    // Set column widths
    ws["!cols"] = EXPECTED_COLUMNS.map((col) => ({ wch: Math.max(col.length + 5, 20) }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mẫu Import");
    XLSX.writeFile(wb, "mau_import_coso.xlsx");
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-emerald-50 to-blue-50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Import cơ sở từ Excel</h3>
              <p className="text-xs text-slate-500">
                Tải lên file Excel (.xlsx) chứa danh sách cơ sở cần thêm
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Template download */}
          <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-blue-500" />
              <span className="text-sm text-blue-700">
                Chưa có mẫu? Tải file Excel mẫu để sử dụng đúng định dạng.
              </span>
            </div>
            <button
              onClick={downloadTemplate}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 bg-white border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition"
            >
              Tải mẫu Excel
            </button>
          </div>

          {/* Drop zone */}
          {!result && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200
                ${isDragging
                  ? "border-emerald-400 bg-emerald-50 scale-[1.01]"
                  : file
                    ? "border-emerald-300 bg-emerald-50/50"
                    : "border-slate-300 hover:border-blue-400 hover:bg-blue-50/30"
                }
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileSpreadsheet className="h-8 w-8 text-emerald-500" />
                  <div className="text-left">
                    <p className="font-semibold text-slate-700">{file.name}</p>
                    <p className="text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB &middot; {previewRows.length} dòng dữ liệu
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      reset();
                    }}
                    className="ml-4 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-10 w-10 text-slate-400 mx-auto" />
                  <p className="text-sm text-slate-500">
                    <span className="font-semibold text-blue-600">Nhấn để chọn file</span> hoặc kéo
                    thả file Excel vào đây
                  </p>
                  <p className="text-xs text-slate-400">Hỗ trợ .xlsx, .xls</p>
                </div>
              )}
            </div>
          )}

          {/* Parse error */}
          {parseError && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{parseError}</p>
            </div>
          )}

          {/* Preview table */}
          {previewRows.length > 0 && !result && (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-600">
                Xem trước dữ liệu ({previewRows.length} dòng)
              </h4>
              <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-64">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-medium whitespace-nowrap">#</th>
                      <th className="px-3 py-2 font-medium whitespace-nowrap">Tên cơ sở</th>
                      <th className="px-3 py-2 font-medium whitespace-nowrap">Loại hình</th>
                      <th className="px-3 py-2 font-medium whitespace-nowrap">Số GĐKKD</th>
                      <th className="px-3 py-2 font-medium whitespace-nowrap">Ngày cấp</th>
                      <th className="px-3 py-2 font-medium whitespace-nowrap">Người phụ trách</th>
                      <th className="px-3 py-2 font-medium whitespace-nowrap">Số CCHN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewRows.slice(0, 20).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                        <td className="px-3 py-2 font-medium text-slate-700 whitespace-nowrap">{row.businessName}</td>
                        <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{row.businessType}</td>
                        <td className="px-3 py-2 text-blue-500 font-mono whitespace-nowrap">{row.licenseNumber}</td>
                        <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{row.licenseDate}</td>
                        <td className="px-3 py-2 text-slate-700 whitespace-nowrap">{row.managerName}</td>
                        <td className="px-3 py-2 text-slate-600 font-mono whitespace-nowrap">{row.managerCertNumber}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {previewRows.length > 20 && (
                  <div className="px-3 py-2 bg-slate-50 text-xs text-slate-500 text-center border-t">
                    ... và {previewRows.length - 20} dòng nữa
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Import result */}
          {result && (
            <div className="space-y-4">
              {/* Summary */}
              <div
                className={`flex items-center gap-3 rounded-xl px-4 py-4 ${
                  result.errors.length === 0
                    ? "bg-emerald-50 border border-emerald-200"
                    : "bg-amber-50 border border-amber-200"
                }`}
              >
                {result.errors.length === 0 ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="h-6 w-6 text-amber-500 shrink-0" />
                )}
                <div>
                  <p className="font-semibold text-slate-700">
                    Import hoàn tất: {result.imported}/{result.totalRows} cơ sở thành công
                  </p>
                  {result.errors.length > 0 && (
                    <p className="text-sm text-slate-500 mt-0.5">
                      {result.errors.length} dòng bị lỗi (xem chi tiết bên dưới)
                    </p>
                  )}
                </div>
              </div>

              {/* Error details */}
              {result.errors.length > 0 && (
                <div className="border border-red-200 rounded-xl overflow-hidden">
                  <div className="bg-red-50 px-4 py-2 border-b border-red-200">
                    <h4 className="text-sm font-semibold text-red-700">Chi tiết lỗi</h4>
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-red-50/50 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 font-medium text-red-600">Dòng</th>
                          <th className="px-3 py-2 font-medium text-red-600">Số GĐKKD</th>
                          <th className="px-3 py-2 font-medium text-red-600">Lỗi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-100">
                        {result.errors.map((err, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 text-slate-600">{err.row}</td>
                            <td className="px-3 py-2 font-mono text-slate-600">{err.licenseNumber || "-"}</td>
                            <td className="px-3 py-2 text-red-600">{err.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          {result ? (
            <button
              onClick={handleClose}
              className="px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition"
            >
              Đóng
            </button>
          ) : (
            <>
              <button
                onClick={handleClose}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleImport}
                disabled={isPending || previewRows.length === 0}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang import...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Import {previewRows.length} cơ sở
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
