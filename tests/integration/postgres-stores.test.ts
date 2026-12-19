import { neon } from "@neondatabase/serverless";
import { afterAll, describe, expect, it } from "vitest";
import { createPostgresStores } from "@/server/store/postgres";

// Runs only with a real database:
//   node --env-file=.env.production.local node_modules/vitest/vitest.mjs run tests/integration
const url = process.env.DATABASE_URL;
const run = `itest-${Date.now()}`;
const day = "1999-01-01"; // a day no real traffic uses

describe.skipIf(!url)("Postgres stores (integration)", () => {
  const stores = url ? createPostgresStores(url) : null!;
  const sql = url ? neon(url) : null!;

  afterAll(async () => {
    if (!url) return;
    await sql.query("delete from leads where report_slug like $1", [`${run}%`]);
    await sql.query("delete from reports where slug like $1", [`${run}%`]);
    await sql.query("delete from rate_limits where key like $1", [`${run}%`]);
    await sql.query("delete from llm_budget where day = $1", [day]);
  });

  it("never reserves past the cap under 30 concurrent requests", async () => {
    await sql.query("delete from llm_budget where day = $1", [day]);
    const results = await Promise.all(
      Array.from({ length: 30 }, () => stores.budget.reserve(day, 0.2, 5)),
    );
    expect(results.filter(Boolean)).toHaveLength(25);
    expect(await stores.budget.spent(day)).toBeCloseTo(5, 6);
    await stores.budget.settle(day, 0.2, 0.05);
    expect(await stores.budget.spent(day)).toBeCloseTo(4.85, 6);
  });

  it("counts rate-limit hits atomically", async () => {
    const counts = await Promise.all(
      Array.from({ length: 10 }, () => stores.rateLimits.hit(`${run}:rl`, 1000, 60_000)),
    );
    expect([...counts].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("round-trips a report and stores a lead against it", async () => {
    const slug = `${run}`.slice(0, 16).padEnd(16, "x");
    const report = {
      slug,
      createdAt: "2026-12-19T12:00:00.000Z",
      workload: [],
      analysis: { lines: [], totals: { currentMonthly: 1 } },
    } as never;
    await stores.reports.create(report);
    expect(await stores.reports.get(slug)).toMatchObject({
      slug,
      createdAt: "2026-12-19T12:00:00.000Z",
    });
    const id = crypto.randomUUID();
    await stores.leads.create({
      id,
      reportSlug: slug,
      kind: "report",
      email: "test@example.com",
      company: null,
      role: null,
      spendBand: null,
      ipHash: "x",
      createdAt: "2026-12-19T12:00:00.000Z",
    });
    await stores.leads.setEmailStatus(id, "skipped");
    const rows = await sql.query("select email_status from leads where id = $1", [id]);
    expect(rows[0]?.email_status).toBe("skipped");
    await sql.query("delete from leads where id = $1", [id]);
    await sql.query("delete from reports where slug = $1", [slug]);
  });
});
