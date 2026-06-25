import type { ParsedRow } from "./types";

const NOISE_SUBSTRINGS = [
  "This statement would be considered",
  "Saudi National Bank",
  "البنك الأهلي",
  "Commercial Registration",
  "VAT Number",
  "Page |",
  "Page\t",
  "www.alahli.com",
  "السعودي الأهلي",
  "سجل العمليات",
  "Transactions History",
  "معلومات الحساب",
  "معلومات سجل العمليات",
  "Account Information",
  "Transactions Information",
  "Date of Transactions",
  "Account No.",
  "Account Type",
  "نوع الحساب",
  "Current Account",
  "TOTAL TRANSACTIONS",
  "NUMBER OF TRANSACTIONS",
  "إجمالي العمليات",
  "عدد العمليات",
];

function dmyToIso(d: string): string {
  const [dd, mm, yyyy] = d.split("/");
  return `${yyyy}-${mm}-${dd}`;
}

function toNumber(raw: string): number {
  return parseFloat(raw.replace(/,/g, ""));
}

function stripNoise(text: string): string {
  return text
    .split("\n")
    .filter((line) => !NOISE_SUBSTRINGS.some((noise) => line.includes(noise)))
    .join("\n");
}

const DATE_RE = "\\d{2}/\\d{2}/\\d{4}";
const NUM_RE = "-?[\\d,]+\\.\\d{2}";

// Single-line rows: "DD/MM/YYYY Description... balance amount"
// (the PDF's bilingual AR/EN header renders "Balance" before "Amount" in reading
// order, so the first number extracted is the running balance, not the amount)
const SINGLE_LINE_RE = new RegExp(
  `^(${DATE_RE})\\s+(.+?)\\s+(${NUM_RE})\\s+(${NUM_RE})\\s*$`
);

// Multi-line rows: "balance amount [Description...] DD/MM/YYYY" (description may
// start on the same line as the balance/amount or on following lines)
const MULTI_LINE_RE = new RegExp(
  `(${NUM_RE})\\s+(${NUM_RE})\\s+([\\s\\S]*?)(${DATE_RE})`,
  "g"
);

export function parseSnbPdfText(rawText: string): ParsedRow[] {
  const cleaned = stripNoise(rawText);
  const rows: ParsedRow[] = [];

  const lines = cleaned.split("\n");
  const remainingLines: string[] = [];

  for (const line of lines) {
    const m = line.trim().match(SINGLE_LINE_RE);
    if (m) {
      const [, date, description, balance, amount] = m;
      rows.push({
        date: dmyToIso(date),
        description: description.trim(),
        amount: toNumber(amount),
        balance: toNumber(balance),
      });
    } else {
      remainingLines.push(line);
    }
  }

  const remainingText = remainingLines.join("\n");
  let match: RegExpExecArray | null;
  while ((match = MULTI_LINE_RE.exec(remainingText)) !== null) {
    const [, balance, amount, descriptionBlock, date] = match;
    const description = descriptionBlock
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .join(" ");
    if (!description) continue;
    rows.push({
      date: dmyToIso(date),
      description,
      amount: toNumber(amount),
      balance: toNumber(balance),
    });
  }

  return rows;
}
