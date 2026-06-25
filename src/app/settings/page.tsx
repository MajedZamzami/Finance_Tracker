"use client";

import { useEffect, useState } from "react";

type Category = {
  id: number;
  name: string;
  type: "income" | "expense" | "transfer";
  monthly_budget: number | null;
};

type Bill = {
  id: number;
  name: string;
  amount: number;
  due_date: string;
  status: "pending" | "paid";
  recurrence: "one_time" | "monthly";
};

export default function SettingsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [newCategory, setNewCategory] = useState({ name: "", type: "expense", budget: "" });
  const [newBill, setNewBill] = useState({ name: "", amount: "", due_date: "" });

  async function load() {
    const [catRes, billRes] = await Promise.all([
      fetch("/api/categories"),
      fetch("/api/bills"),
    ]);
    setCategories((await catRes.json()).rows);
    setBills((await billRes.json()).rows);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateBudget(id: number, budget: string) {
    const value = budget === "" ? null : parseFloat(budget);
    await fetch("/api/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, monthly_budget: value }),
    });
    load();
  }

  async function addCategory() {
    if (!newCategory.name.trim()) return;
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newCategory.name,
        type: newCategory.type,
        monthly_budget: newCategory.budget ? parseFloat(newCategory.budget) : null,
      }),
    });
    setNewCategory({ name: "", type: "expense", budget: "" });
    load();
  }

  async function deleteCategory(id: number) {
    await fetch(`/api/categories?id=${id}`, { method: "DELETE" });
    load();
  }

  async function addBill() {
    if (!newBill.name.trim() || !newBill.amount || !newBill.due_date) return;
    await fetch("/api/bills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newBill.name,
        amount: parseFloat(newBill.amount),
        due_date: newBill.due_date,
      }),
    });
    setNewBill({ name: "", amount: "", due_date: "" });
    load();
  }

  async function toggleBillStatus(bill: Bill) {
    await fetch("/api/bills", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: bill.id,
        status: bill.status === "paid" ? "pending" : "paid",
      }),
    });
    load();
  }

  async function deleteBill(id: number) {
    await fetch(`/api/bills?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Categories &amp; budgets</h2>
        <div className="space-y-2">
          {categories.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-3 bg-neutral-900 rounded-lg px-4 py-2"
            >
              <span className="flex-1 text-sm">{c.name}</span>
              <span className="text-xs text-neutral-500 w-16">{c.type}</span>
              {c.type !== "transfer" && (
                <input
                  type="number"
                  defaultValue={c.monthly_budget ?? ""}
                  onBlur={(e) => updateBudget(c.id, e.target.value)}
                  placeholder="budget"
                  className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm w-28"
                />
              )}
              <button
                onClick={() => deleteCategory(c.id)}
                className="text-neutral-500 hover:text-red-400 text-sm"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 items-center pt-2">
          <input
            type="text"
            placeholder="New category (e.g. Gym membership)"
            value={newCategory.name}
            onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
            className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm flex-1"
          />
          <select
            value={newCategory.type}
            onChange={(e) =>
              setNewCategory((p) => ({ ...p, type: e.target.value as Category["type"] }))
            }
            className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm"
          >
            <option value="expense">expense</option>
            <option value="income">income</option>
          </select>
          <input
            type="number"
            placeholder="budget"
            value={newCategory.budget}
            onChange={(e) => setNewCategory((p) => ({ ...p, budget: e.target.value }))}
            className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm w-28"
          />
          <button
            onClick={addCategory}
            className="bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 rounded text-sm"
          >
            Add
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Bills / due payments</h2>
        <div className="space-y-2">
          {bills.map((b) => (
            <div
              key={b.id}
              className="flex items-center gap-3 bg-neutral-900 rounded-lg px-4 py-2"
            >
              <span className="flex-1 text-sm">{b.name}</span>
              <span className="text-xs text-neutral-500">{b.due_date}</span>
              <span className="font-mono text-sm w-24 text-right">
                {b.amount.toFixed(2)}
              </span>
              <button
                onClick={() => toggleBillStatus(b)}
                className={`text-xs px-2 py-1 rounded ${
                  b.status === "paid"
                    ? "bg-neutral-700 text-neutral-300"
                    : "bg-emerald-700 text-white"
                }`}
              >
                {b.status === "paid" ? "Paid" : "Mark paid"}
              </button>
              <button
                onClick={() => deleteBill(b.id)}
                className="text-neutral-500 hover:text-red-400 text-sm"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 items-center pt-2">
          <input
            type="text"
            placeholder="Bill name"
            value={newBill.name}
            onChange={(e) => setNewBill((p) => ({ ...p, name: e.target.value }))}
            className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm flex-1"
          />
          <input
            type="number"
            placeholder="amount"
            value={newBill.amount}
            onChange={(e) => setNewBill((p) => ({ ...p, amount: e.target.value }))}
            className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm w-28"
          />
          <input
            type="date"
            value={newBill.due_date}
            onChange={(e) => setNewBill((p) => ({ ...p, due_date: e.target.value }))}
            className="bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-sm"
          />
          <button
            onClick={addBill}
            className="bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 rounded text-sm"
          >
            Add
          </button>
        </div>
      </section>
    </div>
  );
}
