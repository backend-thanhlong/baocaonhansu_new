"use server";

import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";

type AdminPersonnelReportOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: "ALL" | "ACTIVE" | "RESIGNED";
  cert?: "ALL" | "YES" | "NO";
};

const ADMIN_REPORT_PAGE_SIZES = [20, 50, 100];

function normalizePageSize(value: unknown) {
  const pageSize = Number(value);
  return ADMIN_REPORT_PAGE_SIZES.includes(pageSize) ? pageSize : 20;
}

function normalizePage(value: unknown) {
  const page = Number(value);
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.floor(page);
}

function buildPersonnelWhere(options: AdminPersonnelReportOptions) {
  const conditions: Prisma.PersonnelWhereInput[] = [];
  const search = options.search?.trim();

  if (search) {
    conditions.push({
      OR: [
        { fullName: { contains: search, mode: "insensitive" } },
        { idCardNumber: { contains: search } },
        {
          facility: {
            is: {
              businessName: { contains: search, mode: "insensitive" },
            },
          },
        },
      ],
    });
  }

  if (options.status === "ACTIVE" || options.status === "RESIGNED") {
    conditions.push({ status: options.status });
  }

  if (options.cert === "YES" || options.cert === "NO") {
    conditions.push({ hasPracticeCert: options.cert === "YES" });
  }

  return conditions.length > 0 ? { AND: conditions } : undefined;
}

export async function getAdminPersonnelReports(options: AdminPersonnelReportOptions = {}) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  const where = buildPersonnelWhere(options);
  const pageSize = normalizePageSize(options.pageSize);
  const requestedPage = normalizePage(options.page);

  const [total, totalPersonnel, totalActive, totalResigned, totalCert] = await db.$transaction([
    db.personnel.count({ where }),
    db.personnel.count(),
    db.personnel.count({ where: { status: "ACTIVE" } }),
    db.personnel.count({ where: { status: "RESIGNED" } }),
    db.personnel.count({ where: { hasPracticeCert: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const items = await db.personnel.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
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
      attachments: true,
      createdAt: true,
      facility: {
        select: { businessName: true }
      }
    },
  });

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    stats: {
      total: totalPersonnel,
      active: totalActive,
      resigned: totalResigned,
      cert: totalCert,
    },
  };
}

export async function getAdminResignationReports() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  return await db.resignationRecord.findMany({
    orderBy: { reportedAt: "desc" },
    include: { 
      personnel: {
        include: { facility: { select: { businessName: true } } }
      }
    },
  });
}
