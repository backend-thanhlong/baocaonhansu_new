"use server";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function getFacilityStats() {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACILITY" || !session.user.facilityId) {
    throw new Error("Unauthorized");
  }

  const facilityId = session.user.facilityId;

  const [activeCount, resignedCount, facilityInfo] = await Promise.all([
    db.personnel.count({ where: { facilityId, status: "ACTIVE" } }),
    db.personnel.count({ where: { facilityId, status: "RESIGNED" } }),
    db.facility.findUnique({
      where: { id: facilityId },
      select: { businessName: true, licenseNumber: true, status: true }
    })
  ]);

  return { activeCount, resignedCount, facilityInfo };
}
