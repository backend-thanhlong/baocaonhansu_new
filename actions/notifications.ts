"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export type NotificationClientItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  href: string | null;
  severity: string;
  readAt: string | null;
  createdAt: string;
};

function serializeNotification(notification: {
  id: string;
  type: string;
  title: string;
  message: string;
  href: string | null;
  severity: string;
  readAt: Date | null;
  createdAt: Date;
}): NotificationClientItem {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    href: notification.href,
    severity: notification.severity,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.createdAt.toISOString(),
  };
}

async function getSessionUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

export async function getUnreadNotificationCount() {
  const userId = await getSessionUserId();

  return db.notification.count({
    where: {
      userId,
      readAt: null,
    },
  });
}

export async function getRecentNotifications(limit = 10) {
  const userId = await getSessionUserId();
  const take = Math.min(Math.max(limit, 1), 20);

  const notifications = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      type: true,
      title: true,
      message: true,
      href: true,
      severity: true,
      readAt: true,
      createdAt: true,
    },
  });

  return notifications.map(serializeNotification);
}

export async function markNotificationAsRead(id: string) {
  const userId = await getSessionUserId();

  await db.notification.updateMany({
    where: {
      id,
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return { success: true };
}

export async function markAllNotificationsAsRead() {
  const userId = await getSessionUserId();

  await db.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return { success: true };
}
