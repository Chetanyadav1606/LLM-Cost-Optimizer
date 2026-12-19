import { describe, expect, it, vi } from "vitest";
import { handleLead, type LeadDeps } from "@/server/leads/handle-lead";
import {
  getPublicReport,
  handleCreateReport,
  type ReportDeps,
} from "@/server/reports/handle-reports";
import { createMemoryStores } from "@/server/store/memory";
import { catalog, line, tiers } from "../cost-engine/fixtures";

const NOW = Date.UTC(2026, 11, 19, 12);
let slugN = 0;
const nextSlug = () => `slug${String(++slugN).padStart(12, "0")}`;

function reportDeps(stores = createMemoryStores(), over: Partial<ReportDeps> = {}): ReportDeps {
  return {
    stores,
    persistent: true,
    catalog,
    tiers,
    subject: "ip-1",
    now: () => NOW,
    newSlug: nextSlug,
    baseUrl: "https://tokenwise.test",
    ...over,
  };
}
const workload = () => ({ lines: [line({ id: "client-line-uuid-1", label: "Support bot" })] });

async function createReport(stores: ReturnType<typeof createMemoryStores>) {
  const r = await handleCreateReport(JSON.stringify(workload()), reportDeps(stores));
  if (r.status !== 201) throw new Error("expected 201");
  return r.body.slug;
}

function leadDeps(
  stores: ReturnType<typeof createMemoryStores>,
  over: Partial<LeadDeps> = {},
): LeadDeps {
  return {
    stores,
    persistent: true,
    email: { send: vi.fn(async () => {}) },
    subject: "ip-1",
    now: () => NOW,
    newId: () => crypto.randomUUID(),
    baseUrl: "https://tokenwise.test",
    ...over,
  };
}

describe("reports", () => {
  it("stores a report with server-computed numbers and returns its public URL", async () => {
    const stores = createMemoryStores();
    const forged = { ...workload(), analysis: { totals: { savingsAnnual: 1e9 } } };
    const r = await handleCreateReport(JSON.stringify(forged), reportDeps(stores));
    expect(r.status).toBe(201);
    if (r.status !== 201) return;
    expect(r.body.url).toBe(`https://tokenwise.test/r/${r.body.slug}`);
    const stored = await stores.reports.get(r.body.slug);
    // 100k requests × 4000 input tokens × $10/M = $4,000 baseline (fixture), not the forged figure.
    expect(stored?.analysis.totals.currentMonthly).toBe(4000);
  });

  it("refuses to save when no persistent storage is configured", async () => {
    const r = await handleCreateReport(
      JSON.stringify(workload()),
      reportDeps(undefined, { persistent: false }),
    );
    expect(r).toMatchObject({ status: 503, body: { error: "storage_unavailable" } });
  });

  it("returns a public report without internal ids or any lead details", async () => {
    const stores = createMemoryStores();
    const slug = await createReport(stores);
    await handleLead(
      JSON.stringify({
        reportSlug: slug,
        kind: "report",
        email: "cto@acme.example",
        company: "Acme Secret Corp",
      }),
      leadDeps(stores),
    );
    const report = await getPublicReport(stores, slug);
    expect(report).not.toBeNull();
    const json = JSON.stringify(report);
    expect(json).not.toContain("cto@acme.example");
    expect(json).not.toContain("Acme Secret Corp");
    expect(json).not.toContain("client-line-uuid-1");
    expect(json).not.toContain("ip-1");
    expect(report!.analysis.lines[0]).toMatchObject({ lineId: "w1", label: "Support bot" });
    expect(report!.inputs.w1).toEqual({
      inputTokensPerRequest: 4000,
      outputTokensPerRequest: 0,
      repeatedPrefixPercent: 0,
      batchEligiblePercent: 0,
    });
    expect(Object.keys(report!).sort()).toEqual(["analysis", "createdAt", "inputs", "slug"]);
  });

  it("returns null for unknown or malformed slugs", async () => {
    const stores = createMemoryStores();
    expect(await getPublicReport(stores, "doesnotexist0000")).toBeNull();
    expect(await getPublicReport(stores, "../../etc/passwd")).toBeNull();
  });
});

describe("leads", () => {
  it("saves a valid lead and sends the report link", async () => {
    const stores = createMemoryStores();
    const slug = await createReport(stores);
    const deps = leadDeps(stores);
    const r = await handleLead(
      JSON.stringify({
        reportSlug: slug,
        kind: "report",
        email: " Dev@Example.com ",
        spendBand: "1k_10k",
      }),
      deps,
    );
    expect(r).toEqual({ status: 201, body: { ok: true, emailSent: true } });
    const [saved] = [...stores._leads.values()];
    expect(saved).toMatchObject({
      email: "dev@example.com",
      spendBand: "1k_10k",
      emailStatus: "sent",
    });
    expect(deps.email!.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "dev@example.com",
        text: expect.stringContaining(`/r/${slug}`),
      }),
    );
  });

  it("rejects invalid emails, unknown reports and oversized fields", async () => {
    const stores = createMemoryStores();
    const slug = await createReport(stores);
    const send = (body: object) => handleLead(JSON.stringify(body), leadDeps(stores));
    expect((await send({ reportSlug: slug, kind: "report", email: "not-an-email" })).status).toBe(
      422,
    );
    expect(
      (await send({ reportSlug: slug, kind: "report", email: "a@b.co", company: "x".repeat(121) }))
        .status,
    ).toBe(422);
    expect(
      (await send({ reportSlug: "nosuchreport0000", kind: "report", email: "a@b.co" })).status,
    ).toBe(404);
  });

  it("keeps the lead when the email provider fails", async () => {
    const stores = createMemoryStores();
    const slug = await createReport(stores);
    const r = await handleLead(
      JSON.stringify({ reportSlug: slug, kind: "price_alert", email: "a@b.co" }),
      leadDeps(stores, { email: { send: async () => Promise.reject(new Error("smtp down")) } }),
    );
    expect(r).toEqual({ status: 201, body: { ok: true, emailSent: false } });
    expect([...stores._leads.values()][0]).toMatchObject({
      kind: "price_alert",
      emailStatus: "failed",
    });
  });

  it("silently drops honeypot submissions", async () => {
    const stores = createMemoryStores();
    const slug = await createReport(stores);
    const deps = leadDeps(stores);
    const r = await handleLead(
      JSON.stringify({
        reportSlug: slug,
        kind: "report",
        email: "bot@spam.co",
        website: "http://spam",
      }),
      deps,
    );
    expect(r.status).toBe(201);
    expect(stores._leads.size).toBe(0);
    expect(deps.email!.send).not.toHaveBeenCalled();
  });

  it("rate-limits lead submissions per client", async () => {
    const stores = createMemoryStores();
    const slug = await createReport(stores);
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await handleLead(
        JSON.stringify({ reportSlug: slug, kind: "report", email: `u${i}@b.co` }),
        leadDeps(stores),
      );
      statuses.push(r.status);
    }
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });
});
