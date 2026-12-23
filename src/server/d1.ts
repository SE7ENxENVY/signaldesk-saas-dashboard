import type { SqlValue, Statement, Store } from "./store";

interface D1Statement {
  bind(...params: SqlValue[]): D1Statement;
  all<T>(): Promise<{ results: T[] }>;
}
export interface D1Database {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown[]>;
}
export function d1Store(db: D1Database): Store {
  return {
    async all<T>(sql: string, params: SqlValue[] = []) {
      const result = await db.prepare(sql).bind(...params).all<T>();
      return result.results;
    },
    async batch(statements: Statement[]) {
      await db.batch(statements.map(s => db.prepare(s.sql).bind(...s.params)));
    },
  };
}
