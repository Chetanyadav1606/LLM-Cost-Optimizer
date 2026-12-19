import "server-only";
import { neon } from "@neondatabase/serverless";
import type { Stores, StoredReport } from "./types";

/**
 * Neon Postgres stores. Every statement is parameterised. Budget reservation
 * is a single conditional UPDATE, so concurrent requests can never push the
 * day's committed spend over the cap.
 */
export function createPostgresStores(databaseUrl: string): Stores {
  const sql = neon(databaseUrl);

  return {
    durable: true,
    rateLimits: {
      async hit(key, windowStart, windowMs) {
        const rows = await sql.query(
          `insert into rate_limits (key, window_start, count) values ($1, $2, 1)
           on conflict (key, window_start) do update set count = rate_limits.count + 1
           returning count`,
          [key, windowStart],
        );
        // Opportunistic cleanup of old windows (about 1 in 50 hits).
        if (Math.random() < 0.02) {
          await sql.query(`delete from rate_limits where window_start < $1`, [
            windowStart - Math.max(windowMs, 86_400_000) * 2,
          ]);
        }
        return Number(rows[0]?.count ?? 0);
      },
    },
    budget: {
      async reserve(day, amount, cap) {
        await sql.query(
          `insert into llm_budget (day, committed_usd) values ($1, 0) on conflict (day) do nothing`,
          [day],
        );
        const rows = await sql.query(
          `update llm_budget set committed_usd = committed_usd + $2
           where day = $1 and committed_usd + $2 <= $3
           returning committed_usd`,
          [day, amount, cap],
        );
        return rows.length === 1;
      },
      async settle(day, reserved, actual) {
        await sql.query(
          `update llm_budget set committed_usd = greatest(0, committed_usd - $2 + $3) where day = $1`,
          [day, reserved, actual],
        );
      },
      async spent(day) {
        const rows = await sql.query(`select committed_usd from llm_budget where day = $1`, [day]);
        return Number(rows[0]?.committed_usd ?? 0);
      },
    },
    reports: {
      async create(r) {
        await sql.query(
          `insert into reports (slug, created_at, workload, analysis) values ($1, $2, $3, $4)`,
          [r.slug, r.createdAt, JSON.stringify(r.workload), JSON.stringify(r.analysis)],
        );
      },
      async get(slug) {
        const rows = await sql.query(
          `select slug, created_at, workload, analysis from reports where slug = $1`,
          [slug],
        );
        const row = rows[0];
        if (!row) return null;
        return {
          slug: row.slug,
          createdAt: new Date(row.created_at).toISOString(),
          workload: row.workload,
          analysis: row.analysis,
        } as StoredReport;
      },
    },
    leads: {
      async create(l) {
        await sql.query(
          `insert into leads (id, report_slug, kind, email, company, role, spend_band, ip_hash, created_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            l.id,
            l.reportSlug,
            l.kind,
            l.email,
            l.company,
            l.role,
            l.spendBand,
            l.ipHash,
            l.createdAt,
          ],
        );
      },
      async setEmailStatus(id, status) {
        await sql.query(`update leads set email_status = $2 where id = $1`, [id, status]);
      },
    },
  };
}
