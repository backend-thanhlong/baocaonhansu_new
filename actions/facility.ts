"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { BUCKET_NAME, minioClient } from "@/lib/minio";
import type { BucketItem } from "minio";

const MINIO_REMOVE_BATCH_SIZE = 1000;

async function removeFacilityObjects(facilityId: string) {
  const exists = await minioClient.bucketExists(BUCKET_NAME);
  if (!exists) return 0;

  const objectNames = await new Promise<string[]>((resolve, reject) => {
    const names: string[] = [];
    const stream = minioClient.listObjectsV2(BUCKET_NAME, `${facilityId}/`, true);

    stream.on("data", (item: BucketItem) => {
      if (item.name) names.push(item.name);
    });
    stream.on("error", reject);
    stream.on("end", () => resolve(names));
  });

  for (let index = 0; index < objectNames.length; index += MINIO_REMOVE_BATCH_SIZE) {
    await minioClient.removeObjects(
      BUCKET_NAME,
      objectNames.slice(index, index + MINIO_REMOVE_BATCH_SIZE)
    );
  }

  return objectNames.length;
}

export async function getFacilities() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  return await db.facility.findMany({
    include: { user: { select: { id: true, username: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function createFacility(formData: FormData) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  const data = Object.fromEntries(formData);
  const licenseNumber = data.licenseNumber as string;
  const rawPassword = data.password as string;

  // Hash password
  const hashedPassword = await bcrypt.hash(rawPassword || licenseNumber, 10);

  try {
    await db.user.create({
      data: {
        username: licenseNumber,
        password: hashedPassword,
        role: "FACILITY",
        facility: {
          create: {
            businessName: data.businessName as string,
            businessType: data.businessType as string,
            businessAddress: data.businessAddress as string,
            businessScope: data.businessScope as string,
            licenseNumber: licenseNumber,
            licenseDate: new Date(data.licenseDate as string),
            licensePlace: data.licensePlace as string,
            managerName: data.managerName as string,
            managerCertNumber: data.managerCertNumber as string,
            managerCertDate: new Date(data.managerCertDate as string),
            managerCertPlace: data.managerCertPlace as string,
          },
        },
      },
    });

    revalidatePath("/admin/facilities");
    return { success: true };
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return { error: "Số giấy phép / Username đã tồn tại!" };
    }
    return { error: "Lỗi không xác định: " + (error as Error).message };
  }
}

export async function deleteFacility(userId: string) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  const facility = await db.facility.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!facility) throw new Error("Không tìm thấy cơ sở");

  await db.user.delete({
    where: { id: userId },
  });

  let deletedFiles = 0;
  try {
    deletedFiles = await removeFacilityObjects(facility.id);
  } catch (error) {
    console.error("Unable to remove facility files from MinIO:", error);
    revalidatePath("/admin/facilities");
    return {
      success: true,
      deletedFiles,
      warning: "Đã xóa cơ sở trong database nhưng chưa xóa được tệp trong MinIO.",
    };
  }

  revalidatePath("/admin/facilities");
  return { success: true, deletedFiles };
}

export async function getFacilityById(id: string) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  return await db.facility.findUnique({
    where: { id },
    include: {
      user: true,
    },
  });
}

export async function toggleFacilityStatus(id: string) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  const facility = await db.facility.findUnique({ where: { id } });
  if (!facility) throw new Error("Không tìm thấy cơ sở");

  if (facility.status === "ACTIVE") {
    throw new Error("Cơ sở đang hoạt động phải ngưng thông qua luồng báo cáo và phê duyệt");
  }

  await db.facility.update({
    where: { id },
    data: { status: "ACTIVE" },
  });

  revalidatePath("/admin/facilities");
  revalidatePath("/facility");
  revalidatePath("/facility/closure");
  return { success: true, status: "ACTIVE" };
}
