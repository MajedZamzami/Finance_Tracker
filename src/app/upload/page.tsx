"use client";

import { useState } from "react";
import EditableRowsTable from "@/components/EditableRowsTable";
import type { ParsedRow } from "@/lib/parser/types";

type Tab = "pdf" | "d360";

export default function UploadPage() {
  const [tab, setTab] = useState<Tab>("pdf");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [filename, setFilename] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ inserted: number; needsReview: number } | null>(
    null
  );

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/statements/upload-pdf", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Upload failed");
      const data = await res.json();
      setRows(data.rows);
      setFilename(data.filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleD360Upload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const formData = new FormData();
      for (const file of Array.from(files)) {
        formData.append("files", file);
      }
      const res = await fetch("/api/statements/upload-d360", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "OCR failed");
      const data = await res.json();
      setRows(data.rows);
      setFilename(`D360 screenshots (${files.length})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "OCR failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleCommit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/statements/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: tab === "pdf" ? "snb_pdf" : "d360_ocr",
          filename,
          rows,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Commit failed");
      const data = await res.json();
      setResult({ inserted: data.inserted, needsReview: data.needsReview });
      setRows([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Commit failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Upload Statement</h1>

      <div className="flex gap-2">
        <button
          onClick={() => {
            setTab("pdf");
            setRows([]);
            setResult(null);
          }}
          className={`px-4 py-2 rounded-t-lg text-sm ${
            tab === "pdf" ? "bg-neutral-800" : "bg-neutral-900 text-neutral-500"
          }`}
        >
          SNB PDF
        </button>
        <button
          onClick={() => {
            setTab("d360");
            setRows([]);
            setResult(null);
          }}
          className={`px-4 py-2 rounded-t-lg text-sm ${
            tab === "d360" ? "bg-neutral-800" : "bg-neutral-900 text-neutral-500"
          }`}
        >
          D360 Screenshots
        </button>
      </div>

      <div className="bg-neutral-900 rounded-lg p-4 space-y-4">
        {tab === "pdf" ? (
          <div>
            <label className="block text-sm text-neutral-400 mb-2">
              Upload the SNB &quot;Transactions History&quot; PDF
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={handlePdfUpload}
              disabled={busy}
              className="text-sm"
            />
          </div>
        ) : (
          <div>
            <label className="block text-sm text-neutral-400 mb-2">
              Upload one or more D360 transaction history screenshots (OCR is rough —
              review every row below)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleD360Upload}
              disabled={busy}
              className="text-sm"
            />
          </div>
        )}

        {busy && <p className="text-sm text-neutral-400">Processing…</p>}
        {error && <p className="text-sm text-red-400">{error}</p>}
        {result && (
          <p className="text-sm text-emerald-400">
            Committed {result.inserted} transactions — {result.needsReview} need
            review.{" "}
            <a href="/review" className="underline">
              Go to review queue
            </a>
          </p>
        )}
      </div>

      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-neutral-400">
              {rows.length} parsed rows — edit anything that looks wrong before
              committing.
            </p>
            <button
              onClick={handleCommit}
              disabled={busy}
              className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
            >
              Commit {rows.length} transactions
            </button>
          </div>
          <EditableRowsTable rows={rows} onChange={setRows} />
        </div>
      )}
    </div>
  );
}
