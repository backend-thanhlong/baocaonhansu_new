"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";

export type SiteSettings = {
  heroTitle?: string;
  heroSubtitle?: string;
  announcementText?: string;
  contactEmail?: string;
  contactPhone?: string;
};

// Map of keys used in the database
const SETTING_KEYS = {
  heroTitle: "HERO_TITLE",
  heroSubtitle: "HERO_SUBTITLE",
  announcementText: "ANNOUNCEMENT_TEXT",
  contactEmail: "CONTACT_EMAIL",
  contactPhone: "CONTACT_PHONE",
};

export async function getSiteSettings(): Promise<SiteSettings> {
  const settings = await db.siteSetting.findMany();
  
  const settingsMap = settings.reduce<Record<string, string>>((acc, setting) => {
    acc[setting.key] = setting.value;
    return acc;
  }, {} as Record<string, string>);

  return {
    heroTitle: settingsMap[SETTING_KEYS.heroTitle] || "",
    heroSubtitle: settingsMap[SETTING_KEYS.heroSubtitle] || "",
    announcementText: settingsMap[SETTING_KEYS.announcementText] || "",
    contactEmail: settingsMap[SETTING_KEYS.contactEmail] || "",
    contactPhone: settingsMap[SETTING_KEYS.contactPhone] || "",
  };
}

export async function updateSiteSettings(data: SiteSettings) {
  const operations: Prisma.PrismaPromise<unknown>[] = [];

  if (data.heroTitle !== undefined) {
    operations.push(
      db.siteSetting.upsert({
        where: { key: SETTING_KEYS.heroTitle },
        update: { value: data.heroTitle },
        create: { key: SETTING_KEYS.heroTitle, value: data.heroTitle },
      })
    );
  }

  if (data.heroSubtitle !== undefined) {
    operations.push(
      db.siteSetting.upsert({
        where: { key: SETTING_KEYS.heroSubtitle },
        update: { value: data.heroSubtitle },
        create: { key: SETTING_KEYS.heroSubtitle, value: data.heroSubtitle },
      })
    );
  }

  if (data.announcementText !== undefined) {
    operations.push(
      db.siteSetting.upsert({
        where: { key: SETTING_KEYS.announcementText },
        update: { value: data.announcementText },
        create: { key: SETTING_KEYS.announcementText, value: data.announcementText },
      })
    );
  }

  if (data.contactEmail !== undefined) {
    operations.push(
      db.siteSetting.upsert({
        where: { key: SETTING_KEYS.contactEmail },
        update: { value: data.contactEmail },
        create: { key: SETTING_KEYS.contactEmail, value: data.contactEmail },
      })
    );
  }

  if (data.contactPhone !== undefined) {
    operations.push(
      db.siteSetting.upsert({
        where: { key: SETTING_KEYS.contactPhone },
        update: { value: data.contactPhone },
        create: { key: SETTING_KEYS.contactPhone, value: data.contactPhone },
      })
    );
  }

  await db.$transaction(operations);

  // Revalidate the home page to show new changes
  revalidatePath("/");
  revalidatePath("/admin/settings");

  return { success: true };
}
