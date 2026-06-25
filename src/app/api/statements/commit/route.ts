import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { categorizeDescription } from "@/lib/categorize";
import type { ParsedRow } from "@/lib/parser/types";

export const runtime = "nodejs";

type CommitBody = {
  source: "snb_pdf" | "d360_ocr" | "manual";
  filename?: string;
  periodFrom?: string;
  periodTo?: string;
  rows: ParsedRow[];
};

export async function POST(req: NextRequest) {
  const body = (await req.json()) as CommitBody;
  const db = getDb();

  if (!body.rows || body.rows.length === 0) {
    return NextResponse.json({ error: "No rows to commit" }, { status: 400 });
  }

  let statementId: number | null = null;
  if (body.filename) {
    const result = db
      .prepare(
        `INSERT INTO statements (filename, period_from, period_to, uploaded_at)
         VALUES (?, ?, ?, datetime('now'))`
      )
      .run(body.filename, body.periodFrom ?? null, body.periodTo ?? null);
    statementId = Number(result.lastInsertRowid);
  }

  const insertTxn = db.prepare(`
    INSERT INTO transactions
      (statement_id, source, date, description, raw_description, amount, balance, category_id, status, is_transfer)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let needsReview = 0;
  let confirmed = 0;

  const insertMany = db.transaction((rows: ParsedRow[]) => {
    for (const row of rows) {
      const result = categorizeDescription(db, row.description);
      if (result.status === "needs_review") needsReview++;
      else confirmed++;

      insertTxn.run(
        statementId,
        body.source,
        row.date,
        row.description,
        row.description,
        row.amount,
        row.balance,
        result.category_id,
        result.status,
        result.is_transfer
      );
    }
  });

  insertMany(body.rows);

  return NextResponse.json({
    inserted: body.rows.length,
    needsReview,
    confirmed,
  });
}
