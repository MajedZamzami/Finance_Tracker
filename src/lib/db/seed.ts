import type Database from "better-sqlite3";

type CategorySeed = {
  name: string;
  type: "income" | "expense" | "transfer";
  monthly_budget: number | null;
};

const CATEGORIES: CategorySeed[] = [
  { name: "Salary", type: "income", monthly_budget: null },
  { name: "Rent", type: "expense", monthly_budget: 3000 },
  { name: "Food", type: "expense", monthly_budget: 3000 },
  { name: "Electric", type: "expense", monthly_budget: 300 },
  { name: "Internet", type: "expense", monthly_budget: 350 },
  { name: "General supplies", type: "expense", monthly_budget: 300 },
  { name: "Furniture/needed purchases saving", type: "expense", monthly_budget: 1450 },
  { name: "Cleaning", type: "expense", monthly_budget: 200 },
  { name: "Gas", type: "expense", monthly_budget: 400 },
  { name: "Savings", type: "expense", monthly_budget: 3500 },
  { name: "Transfer", type: "transfer", monthly_budget: null },
  { name: "Loan", type: "transfer", monthly_budget: null },
  { name: "Gift", type: "transfer", monthly_budget: null },
  { name: "Bank Fees", type: "expense", monthly_budget: null },
];

const TODAY = "2026-06-25";

export function seed(db: Database.Database) {
  const insertCategory = db.prepare(
    "INSERT INTO categories (name, type, monthly_budget) VALUES (?, ?, ?)"
  );
  const categoryIds: Record<string, number> = {};
  for (const c of CATEGORIES) {
    const result = insertCategory.run(c.name, c.type, c.monthly_budget);
    categoryIds[c.name] = Number(result.lastInsertRowid);
  }

  const insertBill = db.prepare(
    "INSERT INTO bills (name, amount, due_date, status, recurrence) VALUES (?, ?, ?, 'pending', 'one_time')"
  );
  insertBill.run("Rent H1 remainder", 6500, "2026-07-10");
  insertBill.run("Rent H2", 16500, "2026-12-10");

  const insertTxn = db.prepare(`
    INSERT INTO transactions (statement_id, source, date, description, raw_description, amount, balance, category_id, status, is_transfer)
    VALUES (NULL, 'manual', ?, ?, ?, ?, NULL, ?, 'confirmed', ?)
  `);
  insertTxn.run(TODAY, "Opening balance", "Opening balance", 3000, categoryIds["Transfer"], 1);
  insertTxn.run(TODAY, "Gift from dad", "Gift from dad", 10000, categoryIds["Gift"], 1);
  insertTxn.run(TODAY, "Loan from mum", "Loan from mum", 5000, categoryIds["Loan"], 1);
  insertTxn.run(TODAY, "Loan from dad", "Loan from dad", 2000, categoryIds["Loan"], 1);

  db.prepare(
    "INSERT INTO income_notes (note, expected_amount, day_of_month) VALUES (?, ?, ?)"
  ).run(
    "Started work 2026-06-14 — June salary will be prorated, not the full 12,500. Confirm actual amount when it lands.",
    12500,
    31
  );
}
