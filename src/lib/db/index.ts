import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { seed } from "./seed";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "finance.db");

declare global {
  // eslint-disable-next-line no-var
  var __financeDb: Database.Database | undefined;
}

function createDb(): Database.Database {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const isNew = !fs.existsSync(DB_PATH);
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");

  const schema = fs.readFileSync(
    path.join(process.cwd(), "src", "lib", "db", "schema.sql"),
    "utf-8"
  );
  db.exec(schema);

  if (isNew) {
    seed(db);
  }

  return db;
}

export function getDb(): Database.Database {
  if (!global.__financeDb) {
    global.__financeDb = createDb();
  }
  return global.__financeDb;
}
