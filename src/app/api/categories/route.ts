import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM categories ORDER BY type, name")
    .all();
  return NextResponse.json({ rows });
}

type PostBody = {
  name: string;
  type: "income" | "expense" | "transfer";
  monthly_budget?: number | null;
};

export async function POST(req: NextRequest) {
  const body = (await req.json()) as PostBody;
  if (!body.name || !body.type) {
    return NextResponse.json({ error: "name and type are required" }, { status: 400 });
  }
  const db = getDb();
  const result = db
    .prepare("INSERT INTO categories (name, type, monthly_budget) VALUES (?, ?, ?)")
    .run(body.name.trim(), body.type, body.monthly_budget ?? null);
  return NextResponse.json({ id: Number(result.lastInsertRowid) });
}

type PatchBody = {
  id: number;
  monthly_budget?: number | null;
  name?: string;
};

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as PatchBody;
  const db = getDb();

  if (body.monthly_budget !== undefined) {
    db.prepare("UPDATE categories SET monthly_budget = ? WHERE id = ?").run(
      body.monthly_budget,
      body.id
    );
  }
  if (body.name) {
    db.prepare("UPDATE categories SET name = ? WHERE id = ?").run(body.name.trim(), body.id);
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = getDb();
  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
