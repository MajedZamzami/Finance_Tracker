import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month") ?? new Date().toISOString().slice(0, 7);

  const categories = db
    .prepare("SELECT * FROM categories WHERE type != 'transfer' ORDER BY type, name")
    .all() as { id: number; name: string; type: string; monthly_budget: number | null }[];

  const spentRows = db
    .prepare(
      `SELECT category_id, SUM(amount) as total
       FROM transactions
       WHERE date LIKE ? AND is_transfer = 0 AND category_id IS NOT NULL
       GROUP BY category_id`
    )
    .all(`${month}%`) as { category_id: number; total: number }[];

  const spentByCategory = new Map(spentRows.map((r) => [r.category_id, r.total]));

  const categoryBreakdown = categories.map((c) => {
    const total = spentByCategory.get(c.id) ?? 0;
    return {
      id: c.id,
      name: c.name,
      type: c.type,
      monthly_budget: c.monthly_budget,
      actual: c.type === "income" ? total : Math.abs(Math.min(total, 0)),
    };
  });

  const incomeTotal = categoryBreakdown
    .filter((c) => c.type === "income")
    .reduce((sum, c) => sum + c.actual, 0);
  const expenseTotal = categoryBreakdown
    .filter((c) => c.type === "expense")
    .reduce((sum, c) => sum + c.actual, 0);

  const needsReviewCount = (
    db.prepare("SELECT COUNT(*) as n FROM transactions WHERE status = 'needs_review'").get() as {
      n: number;
    }
  ).n;

  const monthlyTrend = db
    .prepare(
      `SELECT substr(date, 1, 7) as month, c.name as category_name, c.type as category_type, SUM(t.amount) as total
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.is_transfer = 0 AND t.category_id IS NOT NULL
       GROUP BY month, c.id
       ORDER BY month`
    )
    .all();

  const bills = db.prepare("SELECT * FROM bills ORDER BY due_date").all();
  const incomeNotes = db.prepare("SELECT * FROM income_notes").all();

  return NextResponse.json({
    month,
    categoryBreakdown,
    incomeTotal,
    expenseTotal,
    needsReviewCount,
    monthlyTrend,
    bills,
    incomeNotes,
  });
}
