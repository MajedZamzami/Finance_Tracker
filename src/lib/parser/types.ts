export type ParsedRow = {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // signed
  balance: number | null;
  typeHint?: string;
};
