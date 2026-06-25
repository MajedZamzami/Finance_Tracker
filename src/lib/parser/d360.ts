import { createWorker } from "tesseract.js";
import type { ParsedRow } from "./types";

const MONTHS: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

const DATE_LINE_RE = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\b\s*(.*)$/;
const AMOUNT_RE = /([+-]\s?[\d,]+\.\d{2})/;
const KNOWN_TYPES = ["Local Transfer", "SADAD", "Point of Sale"];

function ddMonYyyyToIso(day: string, mon: string, year: string): string | null {
  const month = MONTHS[mon.toLowerCase().slice(0, 3)];
  if (!month) return null;
  return `${year}-${month}-${day.padStart(2, "0")}`;
}

function extractTypeHint(text: string): string | undefined {
  return KNOWN_TYPES.find((t) => text.includes(t));
}

export function parseD360OcrText(rawText: string): ParsedRow[] {
  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: ParsedRow[] = [];
  let headerBuffer: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dateMatch = line.match(DATE_LINE_RE);

    if (!dateMatch) {
      headerBuffer.push(line);
      continue;
    }

    const [, day, mon, year, trailing] = dateMatch;
    const iso = ddMonYyyyToIso(day, mon, year);
    if (!iso) {
      headerBuffer.push(line);
      continue;
    }

    const headerText = headerBuffer.join(" ");
    headerBuffer = [];

    const amountMatch = headerText.match(AMOUNT_RE);
    let amount = 0;
    let description = headerText;
    if (amountMatch) {
      const raw = amountMatch[1].replace(/\s/g, "");
      amount = parseFloat(raw.replace(/,/g, ""));
      description = headerText.replace(AMOUNT_RE, "").trim();
    }

    let typeHint = extractTypeHint(trailing);
    if (!typeHint && i + 1 < lines.length) {
      typeHint = extractTypeHint(lines[i + 1]);
      if (typeHint) i++; // consume the type line
    }

    if (description) {
      rows.push({
        date: iso,
        description,
        amount,
        balance: null,
        typeHint,
      });
    }
  }

  return rows;
}

export async function ocrImageToText(imageBuffer: Buffer): Promise<string> {
  const worker = await createWorker("eng");
  try {
    const { data } = await worker.recognize(imageBuffer);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
