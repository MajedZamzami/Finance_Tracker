import type Database from "better-sqlite3";

const TRANSFER_KEYWORDS = [
  "ips local transfer",
  "internal transfer",
  "transfer to family or friends",
  "transfer from snbc",
  "my account in other bank",
  "annual bonus deposit",
];

const FEE_KEYWORDS = ["vat charge", "transfer fees"];

function getCategoryIdByName(db: Database.Database, name: string): number | null {
  const row = db
    .prepare("SELECT id FROM categories WHERE name = ?")
    .get(name) as { id: number } | undefined;
  return row?.id ?? null;
}

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((n) => haystack.includes(n));
}

export type CategorizeResult = {
  category_id: number | null;
  status: "confirmed" | "needs_review";
  is_transfer: number;
};

export function categorizeDescription(
  db: Database.Database,
  description: string
): CategorizeResult {
  const lower = description.toLowerCase();

  if (includesAny(lower, TRANSFER_KEYWORDS)) {
    return {
      category_id: getCategoryIdByName(db, "Transfer"),
      status: "confirmed",
      is_transfer: 1,
    };
  }

  if (includesAny(lower, FEE_KEYWORDS)) {
    return {
      category_id: getCategoryIdByName(db, "Bank Fees"),
      status: "confirmed",
      is_transfer: 0,
    };
  }

  const rules = db
    .prepare("SELECT match_text, category_id FROM rules")
    .all() as { match_text: string; category_id: number }[];

  for (const rule of rules) {
    if (lower.includes(rule.match_text.toLowerCase())) {
      return { category_id: rule.category_id, status: "confirmed", is_transfer: 0 };
    }
  }

  return { category_id: null, status: "needs_review", is_transfer: 0 };
}

const NOISE_TOKENS = new Set([
  "city",
  "mcc",
  "mc6751",
  "mc",
  "vat",
  "chrg",
  "charges",
  "pos",
  "purchase",
  "international",
  "local",
  "internet",
  "transaction",
  "international",
  "intl",
  "online",
]);

export function suggestMerchantToken(description: string): string {
  const words = description
    .replace(/CITY:\S+/gi, " ")
    .replace(/MCC-\d+/gi, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => !NOISE_TOKENS.has(w.toLowerCase()))
    .filter((w) => !/^\d+$/.test(w));

  return words.slice(0, 3).join(" ").trim();
}

export function upsertRule(
  db: Database.Database,
  matchText: string,
  categoryId: number
): void {
  const normalized = matchText.trim().toLowerCase();
  if (!normalized) return;
  db.prepare(
    `INSERT INTO rules (match_text, category_id, created_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(match_text) DO UPDATE SET category_id = excluded.category_id`
  ).run(normalized, categoryId);
}
