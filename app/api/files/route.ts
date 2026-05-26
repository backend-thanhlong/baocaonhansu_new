import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { BUCKET_NAME, ensureMinioInitialized, minioClient } from "@/lib/minio";

const PRESIGNED_EXPIRY_SECONDS = 5 * 60;

function isValidObjectName(objectName: string) {
  return (
    objectName.length > 0 &&
    !objectName.startsWith("/") &&
    !objectName.includes("\\") &&
    !objectName.includes("..") &&
    !objectName.includes("\0") &&
    !objectName.includes("://")
  );
}

function getSafeFileName(name: string | null, objectName: string) {
  const fallback = objectName.split("/").pop() || "file";
  const value = name?.trim() || fallback;
  return value.replace(/[\r\n"]/g, "_");
}

function encodeContentDispositionValue(value: string) {
  return encodeURIComponent(value)
    .replace(/['()]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/\*/g, "%2A");
}

function getContentDisposition(fileName: string, download: boolean) {
  const asciiName = fileName.replace(/[^\x20-\x7E]/g, "_");
  return `${download ? "attachment" : "inline"}; filename="${asciiName}"; filename*=UTF-8''${encodeContentDispositionValue(fileName)}`;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const objectName = req.nextUrl.searchParams.get("objectName")?.trim() || "";
  if (!isValidObjectName(objectName)) {
    return NextResponse.json({ error: "File không hợp lệ" }, { status: 400 });
  }

  if (
    session.user.role !== "ADMIN" &&
    (!session.user.facilityId || !objectName.startsWith(`${session.user.facilityId}/`))
  ) {
    return NextResponse.json({ error: "Không có quyền xem file này" }, { status: 403 });
  }

  await ensureMinioInitialized();

  const fileName = getSafeFileName(req.nextUrl.searchParams.get("name"), objectName);
  const download = req.nextUrl.searchParams.get("download") === "1";
  const presignedUrl = await minioClient.presignedGetObject(
    BUCKET_NAME,
    objectName,
    PRESIGNED_EXPIRY_SECONDS
  );

  const response = await fetch(presignedUrl);
  if (!response.ok || !response.body) {
    return NextResponse.json({ error: "Không thể mở file" }, { status: response.status || 404 });
  }

  const headers = new Headers();
  headers.set("Content-Type", response.headers.get("content-type") || "application/octet-stream");
  headers.set("Content-Disposition", getContentDisposition(fileName, download));
  headers.set("Cache-Control", "private, no-store");

  const contentLength = response.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);

  return new NextResponse(response.body, { headers });
}
