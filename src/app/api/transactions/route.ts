import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { upsertRule } from "@/lib/categorize";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const month = searchParams.get("month"); // YYYY-MM

  let query = `
    SELECT t.*, c.name as category_name, c.type as category_type
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    WHERE 1 = 1
  `;
  const params: unknown[] = [];

  if (status) {
    query += " AND t.status = ?";
    params.push(status);
  }
  if (month) {
    query += " AND t.date LIKE ?";
    params.push(`${month}%`);
  }

  query += " ORDER BY t.date DESC, t.id DESC";

  const rows = db.prepare(query).all(...params);
  return NextResponse.json({ rows });
}

type PatchBody = {
  id: number;
  category_id: number;
  createRule?: boolean;
  ruleMatchText?: string;
};

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as PatchBody;
  const db = getDb();

  const txn = db
    .prepare("SELECT description FROM transactions WHERE id = ?")
    .get(body.id) as { description: string } | undefined;

  if (!txn) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }

  db.prepare(
    "UPDATE transactions SET category_id = ?, status = 'confirmed' WHERE id = ?"
  ).run(body.category_id, body.id);

  if (body.createRule) {
    const matchText = body.ruleMatchText?.trim() || txn.description;
    upsertRule(db, matchText, body.category_id);
  }

  return NextResponse.json({ ok: true });
}
