import type { SupabaseClient } from '@supabase/supabase-js';

type Row = Record<string, unknown>;
type RpcResult = { data?: unknown; error?: { code?: string; message: string } | null };

/** Supabase giả trong bộ nhớ cho test: select/eq/gte/order/limit/maybeSingle và rpc. */
export function fakeSupabase(tables: Record<string, Row[]>, rpc: (name: string, args: Row) => RpcResult = () => ({ data: null })) {
  const calls: { rpc: [string, Row][] } = { rpc: [] };
  const client = {
    from(table: string) {
      let rows = [...(tables[table] ?? [])];
      let head = false;
      const query = {
        select(_cols?: string, opts?: { count?: string; head?: boolean }) {
          head = !!opts?.head;
          return query;
        },
        eq(col: string, value: unknown) {
          rows = rows.filter((r) => r[col] === value);
          return query;
        },
        gte(col: string, value: string) {
          rows = rows.filter((r) => String(r[col]) >= value);
          return query;
        },
        order(col: string, opts?: { ascending?: boolean }) {
          const dir = opts?.ascending === false ? -1 : 1;
          rows.sort((a, b) => (a[col]! < b[col]! ? -dir : a[col]! > b[col]! ? dir : 0));
          return query;
        },
        limit(n: number) {
          rows = rows.slice(0, n);
          return query;
        },
        maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }),
        then(resolve: (value: unknown) => unknown, reject?: (error: unknown) => unknown) {
          const value = head ? { data: null, count: rows.length, error: null } : { data: rows, count: rows.length, error: null };
          return Promise.resolve(value).then(resolve, reject);
        },
      };
      return query;
    },
    rpc(name: string, args: Row) {
      calls.rpc.push([name, args]);
      const result = rpc(name, args);
      return Promise.resolve({ data: result.data ?? null, error: result.error ?? null });
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}
