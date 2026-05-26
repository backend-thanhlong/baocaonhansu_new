"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";

export interface FacilityImportRow {
  businessName: string;
  businessType: string;
  businessAddress: string;
  businessScope: string;
  licenseNumber: string;
  licenseDate: string;
  licensePlace: string;
  managerName: string;
  managerCertNumber: string;
  managerCertDate: string;
  managerCertPlace: string;
}

export interface ImportResult {
  success: boolean;
  totalRows: number;
  imported: number;
  errors: { row: number; licenseNumber: string; message: string }[];
}

export async function importFacilities(
  rows: FacilityImportRow[]
): Promise<ImportResult> {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  const result: ImportResult = {
    success: false,
    totalRows: rows.length,
    imported: 0,
    errors: [],
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // +2 because row 1 is header in Excel

    // Validate required fields
    if (!row.businessName?.trim()) {
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber || "", message: "Thiếu Tên cơ sở" });
      continue;
    }
    if (!row.licenseNumber?.trim()) {
      result.errors.push({ row: rowNum, licenseNumber: "", message: "Thiếu Số GĐKKD" });
      continue;
    }
    if (!row.licenseDate?.trim()) {
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber, message: "Thiếu Ngày cấp GĐKKD" });
      continue;
    }
    if (!row.managerName?.trim()) {
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber, message: "Thiếu tên Người phụ trách" });
      continue;
    }
    if (!row.managerCertNumber?.trim()) {
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber, message: "Thiếu Số CCHN" });
      continue;
    }
    if (!row.managerCertDate?.trim()) {
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber, message: "Thiếu Ngày cấp CCHN" });
      continue;
    }

    // Parse dates
    let licenseDateParsed: Date;
    let managerCertDateParsed: Date;
    try {
      licenseDateParsed = parseFlexibleDate(row.licenseDate);
    } catch {
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber, message: `Ngày cấp GĐKKD không hợp lệ: "${row.licenseDate}"` });
      continue;
    }
    try {
      managerCertDateParsed = parseFlexibleDate(row.managerCertDate);
    } catch {
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber, message: `Ngày cấp CCHN không hợp lệ: "${row.managerCertDate}"` });
      continue;
    }

    // Hash password (default = license number)
    const hashedPassword = await bcrypt.hash(row.licenseNumber.trim(), 10);

    try {
      await db.user.create({
        data: {
          username: row.licenseNumber.trim(),
          password: hashedPassword,
          role: "FACILITY",
          facility: {
            create: {
              businessName: row.businessName.trim(),
              businessType: (row.businessType || "").trim(),
              businessAddress: (row.businessAddress || "").trim(),
              businessScope: (row.businessScope || "").trim(),
              licenseNumber: row.licenseNumber.trim(),
              licenseDate: licenseDateParsed,
              licensePlace: (row.licensePlace || "").trim(),
              managerName: row.managerName.trim(),
              managerCertNumber: row.managerCertNumber.trim(),
              managerCertDate: managerCertDateParsed,
              managerCertPlace: (row.managerCertPlace || "").trim(),
            },
          },
        },
      });
      result.imported++;
    } catch (error) {
      const errMsg =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
          ? "Số GĐKKD đã tồn tại trong hệ thống"
          : error instanceof Error
            ? error.message
            : String(error);
      result.errors.push({ row: rowNum, licenseNumber: row.licenseNumber, message: errMsg });
    }
  }

  result.success = result.errors.length === 0;
  revalidatePath("/admin/facilities");
  return result;
}

/**
 * Parse date from various formats: dd/MM/yyyy, dd-MM-yyyy, yyyy-MM-dd, Excel serial number
 */
function parseFlexibleDate(value: string): Date {
  if (!value || !value.trim()) throw new Error("Empty date");

  const trimmed = value.trim();

  // Excel serial number (a plain number like 45000)
  if (/^\d{4,5}$/.test(trimmed)) {
    const serial = parseInt(trimmed);
    // Excel date serial: days since 1900-01-01 (with the 1900 leap year bug)
    const utcDays = serial - 25569; // convert to Unix epoch days
    const date = new Date(utcDays * 86400000);
    if (isNaN(date.getTime())) throw new Error("Invalid serial date");
    return date;
  }

  // dd/MM/yyyy or dd-MM-yyyy
  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    if (isNaN(date.getTime())) throw new Error("Invalid date");
    return date;
  }

  // yyyy-MM-dd (ISO)
  const isoMatch = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    if (isNaN(date.getTime())) throw new Error("Invalid date");
    return date;
  }

  // Fallback: try native parsing
  const fallback = new Date(trimmed);
  if (isNaN(fallback.getTime())) throw new Error("Invalid date format");
  return fallback;
}
