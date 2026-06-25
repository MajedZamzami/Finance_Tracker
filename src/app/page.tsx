"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type CategoryBreakdown = {
  id: number;
  name: string;
  type: string;
  monthly_budget: number | null;
  actual: number;
};

type Bill = {
  id: number;
  name: string;
  amount: number;
  due_date: string;
  status: "pending" | "paid";
};

type IncomeNote = {
  id: number;
  note: string;
  expected_amount: number | null;
  day_of_month: number | null;
};

type TrendRow = {
  month: string;
  category_name: string | null;
  category_type: string | null;
  total: number;
};

type DashboardData = {
  month: string;
  categoryBreakdown: CategoryBreakdown[];
  incomeTotal: number;
  expenseTotal: number;
  needsReviewCount: number;
  monthlyTrend: TrendRow[];
  bills: Bill[];
  incomeNotes: IncomeNote[];
};

const COLORS = [
  "#34d399",
  "#60a5fa",
  "#f59e0b",
  "#f87171",
  "#a78bfa",
  "#fb923c",
  "#22d3ee",
  "#facc15",
  "#4ade80",
  "#f472b6",
];

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function daysUntil(dateStr: string): number {
  const due = new Date(dateStr);
  const today = new Date();
  return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export default function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch(`/api/dashboard?month=${month}`)
      .then((r) => r.json())
      .then(setData);
  }, [month]);

  const trendChartData = useMemo(() => {
    if (!data) return { rows: [], categoryNames: [] as string[] };
    const expenseTrend = data.monthlyTrend.filter((r) => r.category_type === "expense");
    const months = Array.from(new Set(expenseTrend.map((r) => r.month))).sort();
    const categoryNames = Array.from(
      new Set(expenseTrend.map((r) => r.category_name).filter(Boolean) as string[])
    );

    const rows = months.map((m) => {
      const row: Record<string, number | string> = { month: m };
      for (const name of categoryNames) {
        const match = expenseTrend.find((r) => r.month === m && r.category_name === name);
        row[name] = match ? Math.abs(Math.min(match.total, 0)) : 0;
      }
      return row;
    });

    return { rows, categoryNames };
  }, [data]);

  if (!data) {
    return <p className="text-neutral-400">Loading…</p>;
  }

  const expenseCategories = data.categoryBreakdown.filter((c) => c.type === "expense");
  const totalBudget = expenseCategories.reduce((s, c) => s + (c.monthly_budget ?? 0), 0);

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm"
        />
      </div>

      {data.needsReviewCount > 0 && (
        <a
          href="/review"
          className="block bg-amber-900/40 border border-amber-700 rounded-lg px-4 py-3 text-sm text-amber-300"
        >
          {data.needsReviewCount} transaction{data.needsReviewCount === 1 ? "" : "s"}{" "}
          need a category — review them
        </a>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-neutral-900 rounded-lg p-4">
          <p className="text-xs text-neutral-500">Income this month</p>
          <p className="text-2xl font-semibold text-emerald-400">
            {data.incomeTotal.toFixed(2)}
          </p>
        </div>
        <div className="bg-neutral-900 rounded-lg p-4">
          <p className="text-xs text-neutral-500">Spent this month</p>
          <p className="text-2xl font-semibold text-red-400">
            {data.expenseTotal.toFixed(2)}
          </p>
        </div>
        <div className="bg-neutral-900 rounded-lg p-4">
          <p className="text-xs text-neutral-500">Total monthly budget</p>
          <p className="text-2xl font-semibold">{totalBudget.toFixed(2)}</p>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-medium mb-3">Budget vs actual</h2>
        <div className="space-y-3">
          {expenseCategories.map((c) => {
            const budget = c.monthly_budget ?? 0;
            const pct = budget > 0 ? Math.min((c.actual / budget) * 100, 100) : 0;
            const over = budget > 0 && c.actual > budget;
            return (
              <div key={c.id}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{c.name}</span>
                  <span className={over ? "text-red-400" : "text-neutral-400"}>
                    {c.actual.toFixed(2)} / {budget.toFixed(2)}
                  </span>
                </div>
                <div className="h-2 bg-neutral-800 rounded overflow-hidden">
                  <div
                    className={`h-full ${over ? "bg-red-500" : "bg-emerald-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-medium mb-3">Month-over-month</h2>
        <div className="bg-neutral-900 rounded-lg p-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendChartData.rows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
              <XAxis dataKey="month" stroke="#a3a3a3" fontSize={12} />
              <YAxis stroke="#a3a3a3" fontSize={12} />
              <Tooltip
                contentStyle={{ background: "#171717", border: "1px solid #404040" }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {trendChartData.categoryNames.map((name, i) => (
                <Bar
                  key={name}
                  dataKey={name}
                  stackId="spend"
                  fill={COLORS[i % COLORS.length]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-medium mb-3">Due payments</h2>
        <div className="space-y-2">
          {data.bills.map((bill) => {
            const days = daysUntil(bill.due_date);
            const overdue = bill.status === "pending" && days < 0;
            return (
              <div
                key={bill.id}
                className={`flex items-center justify-between rounded-lg px-4 py-3 ${
                  bill.status === "paid"
                    ? "bg-neutral-900 opacity-50"
                    : overdue
                    ? "bg-red-950/40 border border-red-800"
                    : "bg-neutral-900"
                }`}
              >
                <div>
                  <p className="text-sm">{bill.name}</p>
                  <p className="text-xs text-neutral-500">
                    Due {bill.due_date}
                    {bill.status === "pending" &&
                      (overdue ? ` · overdue by ${-days} days` : ` · in ${days} days`)}
                  </p>
                </div>
                <p className="font-mono text-sm">{bill.amount.toFixed(2)}</p>
              </div>
            );
          })}
          {data.bills.length === 0 && (
            <p className="text-sm text-neutral-500">No bills tracked yet.</p>
          )}
        </div>
      </section>

      {data.incomeNotes.length > 0 && (
        <section>
          <h2 className="text-lg font-medium mb-3">Income notes</h2>
          <div className="space-y-2">
            {data.incomeNotes.map((n) => (
              <div key={n.id} className="bg-neutral-900 rounded-lg px-4 py-3 text-sm">
                {n.note}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
