"use server";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

export async function getAccounts() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  return await db.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { facility: { select: { businessName: true } } },
  });
}

export async function resetPassword(userId: string, newPassword?: string) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") throw new Error("Unauthorized");

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "Không tìm thấy người dùng" };

  // Use the new password, or fallback to the username (common for reset)
  const passwordToSet = newPassword || user.username;
  const hashedPassword = await bcrypt.hash(passwordToSet, 10);

  await db.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  revalidatePath("/admin/accounts");
  return { success: true };
}

type ChangeOwnPasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export async function changeOwnPassword(input: ChangeOwnPasswordInput) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const currentPassword = input.currentPassword;
  const newPassword = input.newPassword;
  const confirmPassword = input.confirmPassword;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Vui lòng nhập đầy đủ thông tin mật khẩu" };
  }

  if (newPassword.length < 6) {
    return { error: "Mật khẩu mới phải có ít nhất 6 ký tự" };
  }

  if (newPassword !== confirmPassword) {
    return { error: "Mật khẩu nhập lại không khớp" };
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, password: true },
  });

  if (!user?.password) {
    return { error: "Không tìm thấy tài khoản" };
  }

  const passwordsMatch = await bcrypt.compare(currentPassword, user.password);
  if (!passwordsMatch) {
    return { error: "Mật khẩu hiện tại không đúng" };
  }

  const passwordUnchanged = await bcrypt.compare(newPassword, user.password);
  if (passwordUnchanged) {
    return { error: "Mật khẩu mới không được trùng mật khẩu hiện tại" };
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await db.user.update({
    where: { id: user.id },
    data: { password: hashedPassword },
  });

  return { success: true };
}
