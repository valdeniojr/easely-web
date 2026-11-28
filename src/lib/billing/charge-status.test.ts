import { describe, expect, it } from "vitest";
import { getBrazilDate, getChargeStatus } from "./charge-status";

describe("getChargeStatus", () => {
  it("marks a charge paid even when payment occurred after the due date", () => {
    expect(getChargeStatus("2026-11-28T12:00:00Z", "2026-11-27", "2026-11-29")).toBe("paid");
  });

  it("distinguishes overdue, due today, and upcoming unpaid charges", () => {
    expect(getChargeStatus(null, "2026-11-26", "2026-11-27")).toBe("overdue");
    expect(getChargeStatus(null, "2026-11-27", "2026-11-27")).toBe("due_today");
    expect(getChargeStatus(null, "2026-11-28", "2026-11-27")).toBe("upcoming");
  });
});

describe("getBrazilDate", () => {
  it("formats the day in America/Sao_Paulo, including UTC boundary crossings", () => {
    expect(getBrazilDate(new Date("2026-11-28T02:00:00.000Z"))).toBe("2026-11-27");
  });
});
