import { NextRequest, NextResponse } from "next/server";
import { ocrImageToText, parseD360OcrText } from "@/lib/parser/d360";
import type { ParsedRow } from "@/lib/parser/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const files = formData.getAll("files");

  if (files.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 });
  }

  const allRows: ParsedRow[] = [];
  for (const file of files) {
    if (!(file instanceof Blob)) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    const text = await ocrImageToText(buffer);
    allRows.push(...parseD360OcrText(text));
  }

  return NextResponse.json({ rows: allRows });
}
