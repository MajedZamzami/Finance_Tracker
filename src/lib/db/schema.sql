CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  monthly_budget REAL
);

CREATE TABLE IF NOT EXISTS rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_text TEXT NOT NULL UNIQUE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS statements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  period_from TEXT,
  period_to TEXT,
  uploaded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  statement_id INTEGER REFERENCES statements(id),
  source TEXT NOT NULL CHECK (source IN ('snb_pdf', 'd360_ocr', 'manual')),
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  raw_description TEXT,
  amount REAL NOT NULL,
  balance REAL,
  category_id INTEGER REFERENCES categories(id),
  status TEXT NOT NULL CHECK (status IN ('confirmed', 'needs_review')) DEFAULT 'needs_review',
  is_transfer INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  amount REAL NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid')) DEFAULT 'pending',
  paid_transaction_id INTEGER REFERENCES transactions(id),
  recurrence TEXT NOT NULL CHECK (recurrence IN ('one_time', 'monthly')) DEFAULT 'one_time'
);

CREATE TABLE IF NOT EXISTS income_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  note TEXT NOT NULL,
  expected_amount REAL,
  day_of_month INTEGER
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
