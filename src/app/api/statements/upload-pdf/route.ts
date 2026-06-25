import { NextRequest, NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { parseSnbPdfText } from "@/lib/parser/snb";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const rows = parseSnbPdfText(result.text);
    return NextResponse.json({
      filename: (file as File).name ?? "statement.pdf",
      rows,
    });
  } finally {
    await parser.destroy();
  }
}
