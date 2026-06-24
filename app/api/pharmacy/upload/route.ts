import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { createFile } from "../../../../lib/pharmacyDb";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const userId = formData.get("userId") as string;
    const transactionId = formData.get("transactionId") as string | null;
    const file = formData.get("file") as File;

    if (!userId || !file) {
      return NextResponse.json({ error: "userId ve dosya gerekli" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = path.extname(file.name).toLowerCase().replace(".", "");
    const fileType = ["pdf", "xlsx", "xls", "csv"].includes(ext) ? ext : "other";
    const safeFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "pharmacy");

    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, safeFileName), buffer);

    const filePath = `/uploads/pharmacy/${safeFileName}`;
    let parsedData = "";

    if (ext === "csv") {
      parsedData = await parseCSV(buffer);
    } else if (ext === "xlsx" || ext === "xls") {
      parsedData = await parseExcel(buffer);
    }

    const record = createFile({
      userId,
      transactionId: transactionId || null,
      fileName: file.name,
      fileType,
      fileSize: buffer.length,
      filePath,
      parsedData,
    });

    return NextResponse.json({ file: record }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

async function parseCSV(buffer: Buffer): Promise<string> {
  try {
    const Papa = (await import("papaparse")).default;
    const text = buffer.toString("utf-8");
    const result = Papa.parse(text, { header: true, skipEmptyLines: true });
    return JSON.stringify(result.data.slice(0, 100));
  } catch {
    return "";
  }
}

async function parseExcel(buffer: Buffer): Promise<string> {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    return JSON.stringify(data.slice(0, 100));
  } catch {
    return "";
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const fileId = searchParams.get("fileId");
    const userId = searchParams.get("userId");
    if (!fileId || !userId) return NextResponse.json({ error: "fileId ve userId gerekli" }, { status: 400 });

    const { deleteFile } = await import("../../../../lib/pharmacyDb");
    const deleted = deleteFile(fileId);
    if (!deleted) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
