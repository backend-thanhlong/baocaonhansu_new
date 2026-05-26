"use server";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function getAdminDashboardStats() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  const [totalFacilities, activePersonnel, resignedPersonnel, recentFacilities] = await Promise.all([
    db.facility.count(),
    db.personnel.count({ where: { status: "ACTIVE" } }),
    db.personnel.count({ where: { status: "RESIGNED" } }),
    db.facility.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        businessName: true,
        licenseNumber: true,
        createdAt: true,
      }
    })
  ]);

  return {
    totalFacilities,
    activePersonnel,
    resignedPersonnel,
    recentFacilities,
  };
}
