import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { SqlValue, Statement, Store } from "./store";

export function sqliteStore(path = ".data/signaldesk.sqlite"): Store {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  const version = db.prepare("PRAGMA user_version").get() as { user_version: number };
  if (version.user_version === 0) {
    const migration = readFileSync("drizzle/0001_initial.sql", "utf8").replace(/--> statement-breakpoint/g, "");
    db.exec("BEGIN");
    try { db.exec(migration); db.exec("PRAGMA user_version = 1; COMMIT;"); }
    catch (error) { db.exec("ROLLBACK"); throw error; }
  }
  return {
    async all<T>(sql: string, params: SqlValue[] = []) {
      return db.prepare(sql).all(...params) as T[];
    },
    async batch(statements: Statement[]) {
      db.exec("BEGIN");
      try {
        for (const s of statements) db.prepare(s.sql).run(...s.params);
        db.exec("COMMIT");
      } catch (error) { db.exec("ROLLBACK"); throw error; }
    },
  };
}
