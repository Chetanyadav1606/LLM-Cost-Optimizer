// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WorkloadBuilder, type AnalyzeFn } from "@/features/workloads/workload-builder";
import { toCatalogSummary } from "@/lib/catalog";
import { analyzeWorkload } from "@/lib/cost-engine";
import { catalog as engineCatalog, tiers } from "../cost-engine/fixtures";

// The fictional engine fixtures: providers "alpha" (Alpha Big / Alpha Small) and "beta".
const catalog = toCatalogSummary(engineCatalog);
const realEngine: AnalyzeFn = async (lines) => analyzeWorkload({ lines }, engineCatalog, tiers);

beforeEach(() => localStorage.clear());
afterEach(cleanup);

async function fillFirstLine(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText("Provider"), "alpha");
  await user.selectOptions(screen.getByLabelText("Current model"), "alpha-big");
  await user.type(screen.getByLabelText("Requests per month"), "40k");
  await user.type(screen.getByLabelText("Avg. input tokens"), "3000");
  await user.type(screen.getByLabelText("Avg. output tokens"), "400");
}

describe("WorkloadBuilder", () => {
  it("restores the draft after a remount (simulated page reload)", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<WorkloadBuilder catalog={catalog} />);
    await user.type(await screen.findByLabelText("Requests per month"), "40k");
    await user.click(screen.getByRole("button", { name: "+ Add another workload" }));
    expect(screen.getAllByRole("region")).toHaveLength(2);
    unmount();

    render(<WorkloadBuilder catalog={catalog} />);
    expect(await screen.findAllByRole("region")).toHaveLength(2);
    expect(screen.getAllByLabelText("Requests per month")[0]).toHaveProperty("value", "40k");
  });

  it("shows field errors and focuses the first invalid field on submit", async () => {
    const user = userEvent.setup();
    render(<WorkloadBuilder catalog={catalog} />);
    await user.click(await screen.findByRole("button", { name: "Calculate savings" }));

    expect(screen.getByRole("alert").textContent).toMatch(/needs attention/);
    expect(screen.getByText("Choose a provider.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Provider"));
    expect(screen.getByLabelText("Provider").getAttribute("aria-invalid")).toBe("true");
  });

  it("calculates and shows the estimate for a fully filled workload", async () => {
    const user = userEvent.setup();
    const analyze = vi.fn(realEngine);
    render(<WorkloadBuilder catalog={catalog} analyze={analyze} />);
    await screen.findByLabelText("Provider");
    await fillFirstLine(user);
    await user.click(screen.getByRole("button", { name: "Calculate savings" }));

    expect(analyze).toHaveBeenCalledOnce();
    expect(analyze.mock.calls[0][0][0]).toMatchObject({ requestsPerMonth: 40_000 });
    expect(await screen.findByRole("heading", { name: "Your estimate" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the inputs and shows a clear error when the calculation fails", async () => {
    const user = userEvent.setup();
    const failing: AnalyzeFn = async () => {
      throw new Error("Network down.");
    };
    render(<WorkloadBuilder catalog={catalog} analyze={failing} />);
    await screen.findByLabelText("Provider");
    await fillFirstLine(user);
    await user.click(screen.getByRole("button", { name: "Calculate savings" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/Network down/);
    expect(screen.getByLabelText("Requests per month")).toHaveProperty("value", "40k");
  });

  it("duplicates and removes a workload by its name", async () => {
    const user = userEvent.setup();
    render(<WorkloadBuilder catalog={catalog} />);
    await user.type(await screen.findByLabelText("Name (optional)"), "Support bot");
    await user.click(screen.getByRole("button", { name: "Duplicate Support bot" }));
    const regions = screen.getAllByRole("region");
    expect(within(regions[1]).getByRole("heading").textContent).toContain("Support bot (copy)");

    await user.click(screen.getByRole("button", { name: "Remove Support bot (copy)" }));
    expect(screen.getAllByRole("region")).toHaveLength(1);
    // The last remaining workload can't be removed.
    expect(screen.getByRole("button", { name: "Remove Support bot" })).toHaveProperty(
      "disabled",
      true,
    );
  });
});
