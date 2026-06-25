import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM bills ORDER BY due_date").all();
  return NextResponse.json({ rows });
}

type PostBody = {
  name: string;
  amount: number;
  due_date: string;
  recurrence?: "one_time" | "monthly";
};

export async function POST(req: NextRequest) {
  const body = (await req.json()) as PostBody;
  if (!body.name || !body.amount || !body.due_date) {
    return NextResponse.json(
      { error: "name, amount, due_date are required" },
      { status: 400 }
    );
  }
  const db = getDb();
  const result = db
    .prepare(
      "INSERT INTO bills (name, amount, due_date, status, recurrence) VALUES (?, ?, ?, 'pending', ?)"
    )
    .run(body.name.trim(), body.amount, body.due_date, body.recurrence ?? "one_time");
  return NextResponse.json({ id: Number(result.lastInsertRowid) });
}

type PatchBody = {
  id: number;
  status?: "pending" | "paid";
  paid_transaction_id?: number | null;
};

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as PatchBody;
  const db = getDb();
  db.prepare(
    "UPDATE bills SET status = COALESCE(?, status), paid_transaction_id = COALESCE(?, paid_transaction_id) WHERE id = ?"
  ).run(body.status ?? null, body.paid_transaction_id ?? null, body.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = getDb();
  db.prepare("DELETE FROM bills WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
