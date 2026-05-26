import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export type NotificationSeverity = "INFO" | "SUCCESS" | "WARNING";

export type NotificationInput = {
  type: string;
  title: string;
  message: string;
  href?: string | null;
  severity?: NotificationSeverity;
  metadata?: Prisma.InputJsonValue;
};

type NotificationClient = Prisma.TransactionClient | typeof db;

function buildNotificationData(userId: string, input: NotificationInput) {
  return {
    userId,
    type: input.type,
    title: input.title,
    message: input.message,
    href: input.href ?? null,
    severity: input.severity ?? "INFO",
    metadata: input.metadata ?? Prisma.JsonNull,
  };
}

export async function createNotification(
  userId: string,
  input: NotificationInput,
  client: NotificationClient = db
) {
  return client.notification.create({
    data: buildNotificationData(userId, input),
  });
}

export async function notifyAdmins(
  input: NotificationInput,
  client: NotificationClient = db
) {
  const admins = await client.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true },
  });

  if (admins.length === 0) return { count: 0 };

  return client.notification.createMany({
    data: admins.map((admin) => buildNotificationData(admin.id, input)),
  });
}

export async function notifyFacilityUser(
  facilityId: string,
  input: NotificationInput,
  client: NotificationClient = db
) {
  const facility = await client.facility.findUnique({
    where: { id: facilityId },
    select: { userId: true },
  });

  if (!facility) return null;
  return createNotification(facility.userId, input, client);
}

export async function tryNotifyAdmins(input: NotificationInput) {
  try {
    return await notifyAdmins(input);
  } catch (error) {
    console.error("Failed to create admin notifications", error);
    return null;
  }
}

export async function tryNotifyFacilityUser(
  facilityId: string,
  input: NotificationInput
) {
  try {
    return await notifyFacilityUser(facilityId, input);
  } catch (error) {
    console.error("Failed to create facility notification", error);
    return null;
  }
}
