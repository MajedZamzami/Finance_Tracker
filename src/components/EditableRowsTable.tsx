"use client";

import type { ParsedRow } from "@/lib/parser/types";

type Props = {
  rows: ParsedRow[];
  onChange: (rows: ParsedRow[]) => void;
};

export default function EditableRowsTable({ rows, onChange }: Props) {
  function updateRow(index: number, patch: Partial<ParsedRow>) {
    const next = rows.slice();
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }

  function removeRow(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  return (
    <div className="overflow-x-auto border border-neutral-800 rounded-lg">
      <table className="w-full text-sm">
        <thead className="bg-neutral-900 text-neutral-400">
          <tr>
            <th className="px-3 py-2 text-left">Date</th>
            <th className="px-3 py-2 text-left">Description</th>
            <th className="px-3 py-2 text-right">Amount</th>
            {rows.some((r) => r.typeHint) && (
              <th className="px-3 py-2 text-left">Type</th>
            )}
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-neutral-800">
              <td className="px-2 py-1">
                <input
                  type="date"
                  value={row.date}
                  onChange={(e) => updateRow(i, { date: e.target.value })}
                  className="bg-transparent border border-neutral-700 rounded px-1 py-0.5 w-32"
                />
              </td>
              <td className="px-2 py-1">
                <input
                  type="text"
                  value={row.description}
                  onChange={(e) => updateRow(i, { description: e.target.value })}
                  className="bg-transparent border border-neutral-700 rounded px-1 py-0.5 w-full min-w-[18rem]"
                />
              </td>
              <td className="px-2 py-1">
                <input
                  type="number"
                  step="0.01"
                  value={row.amount}
                  onChange={(e) =>
                    updateRow(i, { amount: parseFloat(e.target.value) || 0 })
                  }
                  className={`bg-transparent border border-neutral-700 rounded px-1 py-0.5 w-28 text-right ${
                    row.amount < 0 ? "text-red-400" : "text-emerald-400"
                  }`}
                />
              </td>
              {rows.some((r) => r.typeHint) && (
                <td className="px-2 py-1 text-neutral-400">{row.typeHint ?? ""}</td>
              )}
              <td className="px-2 py-1">
                <button
                  onClick={() => removeRow(i)}
                  className="text-neutral-500 hover:text-red-400"
                  title="Remove row"
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
