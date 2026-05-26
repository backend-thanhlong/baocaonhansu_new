"use server";

import { signIn, signOut } from "@/lib/auth";
import { AuthError } from "next-auth";
import { isRedirectError } from "next/dist/client/components/redirect-error";

export async function loginAction(formData: FormData) {
  try {
    const data = Object.fromEntries(formData);
    await signIn("credentials", {
      username: data.username,
      password: data.password,
      redirectTo: "/", // the middleware or page will redirect based on role
    });
    return { success: true };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Thông tin đăng nhập không hợp lệ!" };
        default:
          return { error: "Đã có lỗi xảy ra. Vui lòng thử lại!" };
      }
    }
    throw error;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
