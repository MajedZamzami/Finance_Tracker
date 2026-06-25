"use client";

import { useEffect, useState } from "react";

type Category = {
  id: number;
  name: string;
  type: string;
};

type Transaction = {
  id: number;
  date: string;
  description: string;
  amount: number;
  source: string;
};

export default function ReviewPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [createRule, setCreateRule] = useState<Record<number, boolean>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  async function load() {
    const [txRes, catRes] = await Promise.all([
      fetch("/api/transactions?status=needs_review"),
      fetch("/api/categories"),
    ]);
    const txData = await txRes.json();
    const catData = await catRes.json();
    setTransactions(txData.rows);
    setCategories(catData.rows.filter((c: Category) => c.type !== "transfer"));
  }

  useEffect(() => {
    load();
  }, []);

  async function confirm(tx: Transaction) {
    const categoryId = selected[tx.id];
    if (!categoryId) return;
    setBusyId(tx.id);
    try {
      await fetch("/api/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: tx.id,
          category_id: categoryId,
          createRule: createRule[tx.id] ?? true,
          ruleMatchText: tx.description,
        }),
      });
      setTransactions((prev) => prev.filter((t) => t.id !== tx.id));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Review Queue</h1>
      <p className="text-sm text-neutral-400">
        {transactions.length} transaction{transactions.length === 1 ? "" : "s"} need a
        category. Confirming one also teaches the system to auto-match similar
        transactions next time.
      </p>

      <div className="space-y-3">
        {transactions.map((tx) => (
          <div
            key={tx.id}
            className="bg-neutral-900 rounded-lg p-4 flex flex-wrap items-center gap-4"
          >
            <div className="flex-1 min-w-[16rem]">
              <p className="text-sm">{tx.description}</p>
              <p className="text-xs text-neutral-500">
                {tx.date} · {tx.source}
              </p>
            </div>
            <p
              className={`font-mono text-sm w-24 text-right ${
                tx.amount < 0 ? "text-red-400" : "text-emerald-400"
              }`}
            >
              {tx.amount.toFixed(2)}
            </p>
            <select
              value={selected[tx.id] ?? ""}
              onChange={(e) =>
                setSelected((prev) => ({ ...prev, [tx.id]: Number(e.target.value) }))
              }
              className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm"
            >
              <option value="">Select category…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1 text-xs text-neutral-400">
              <input
                type="checkbox"
                checked={createRule[tx.id] ?? true}
                onChange={(e) =>
                  setCreateRule((prev) => ({ ...prev, [tx.id]: e.target.checked }))
                }
              />
              remember this merchant
            </label>
            <button
              onClick={() => confirm(tx)}
              disabled={!selected[tx.id] || busyId === tx.id}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 px-3 py-1.5 rounded text-sm"
            >
              Confirm
            </button>
          </div>
        ))}
        {transactions.length === 0 && (
          <p className="text-sm text-neutral-500">Nothing to review.</p>
        )}
      </div>
    </div>
  );
}
