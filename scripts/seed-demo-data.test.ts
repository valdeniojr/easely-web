import { describe, expect, it, vi } from "vitest";
import { buildDemoRows, runSeed } from "./seed-demo-data.mjs";

describe("demo seed generator", () => {
  it("creates 12 deterministic students and 72 charges with four current statuses", () => {
    const input = { companyId: "a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1", ownerId: "b2b2b2b2-b2b2-42b2-82b2-b2b2b2b2b2b2", today: "2026-11-27" };
    const first = buildDemoRows(input);
    const second = buildDemoRows(input);
    expect(first.students).toHaveLength(12);
    expect(first.charges).toHaveLength(72);
    expect(first).toEqual(second);
    const current = first.charges.filter((charge) => charge.reference_month === "2026-11-01");
    const statuses = new Set(current.map((charge) => charge.paid_at ? "paid" : charge.due_date < input.today ? "overdue" : charge.due_date === input.today ? "due_today" : "upcoming"));
    expect(statuses).toEqual(new Set(["paid", "overdue", "due_today", "upcoming"]));
  });

  it("requires explicit confirmation and a valid company before creating a client", async () => {
    const clientFactory = vi.fn();
    await expect(runSeed({ argv: ["--company-id", "bad"], env: { NODE_ENV: "test" }, clientFactory })).rejects.toThrow("--confirm-demo-data");
    await expect(runSeed({ argv: ["--confirm-demo-data", "--company-id", "bad"], env: { NODE_ENV: "test" }, clientFactory })).rejects.toThrow("UUID válido");
    expect(clientFactory).not.toHaveBeenCalled();
  });
});
