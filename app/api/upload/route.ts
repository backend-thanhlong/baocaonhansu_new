import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { minioClient, BUCKET_NAME, ensureMinioInitialized } from "@/lib/minio";

const PERSONNEL_CREATE_UPLOAD_SCOPE = "personnel-create";
const MAX_PERSONNEL_CREATE_FILE_SIZE_BYTES = 50 * 1024 * 1024;

function isPdfFile(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureMinioInitialized();

    if (session.user.role === "FACILITY" && session.user.facilityId) {
      const facility = await db.facility.findUnique({
        where: { id: session.user.facilityId },
        select: { status: true },
      });

      if (facility?.status !== "ACTIVE") {
        return NextResponse.json({ error: "Cơ sở đã ngừng hoạt động nên không thể tải tệp mới" }, { status: 403 });
      }
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const scope = formData.get("scope");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Chưa chọn file lưu trữ" }, { status: 400 });
    }

    if (scope === PERSONNEL_CREATE_UPLOAD_SCOPE) {
      if (!isPdfFile(file)) {
        return NextResponse.json({ error: "Hồ sơ đính kèm chỉ hỗ trợ file PDF" }, { status: 400 });
      }

      if (file.size > MAX_PERSONNEL_CREATE_FILE_SIZE_BYTES) {
        return NextResponse.json({ error: "Mỗi file PDF không được quá 50MB" }, { status: 400 });
      }
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const fileExt = file.name.split(".").pop() || "";
    const uniqueFileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${fileExt}`;
    const prefix = session.user.facilityId ? `${session.user.facilityId}/` : "admin/";
    const objectName = `${prefix}${uniqueFileName}`;

    await minioClient.putObject(BUCKET_NAME, objectName, buffer, file.size, {
      "Content-Type": file.type,
    });

    return NextResponse.json({
      success: true,
      objectName,
      name: file.name,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Không thể tải lên file" }, { status: 500 });
  }
}
