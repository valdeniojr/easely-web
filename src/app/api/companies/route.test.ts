import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

vi.mock("@/lib/supabase/authenticated", () => ({ getAuthenticatedSupabase: vi.fn() }));

const authMock = vi.mocked(getAuthenticatedSupabase);

describe("company collection API", () => {
  beforeEach(() => vi.resetAllMocks());

  it("rejects anonymous requests", async () => {
    authMock.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Não autenticado" });
  });

  it("creates a company for the authenticated owner and selects it", async () => {
    const company = { id: "33333333-3333-4333-8333-333333333333", name: "Studio A", logo_path: null, primary_color: "#6938ef", early_discount_percent: 0 };
    const single = vi.fn().mockResolvedValue({ data: company, error: null });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    const supabase = { from: vi.fn(() => ({ insert })) };
    authMock.mockResolvedValue({ supabase, ownerId: "11111111-1111-4111-8111-111111111111", companyId: null } as never);
    const response = await POST(new Request("http://localhost/api/companies", { method: "POST", body: JSON.stringify({ name: "Studio A" }) }));
    expect(response.status).toBe(201);
    expect((await response.json()).company).toEqual(company);
    expect(insert).toHaveBeenCalledWith({ owner_id: "11111111-1111-4111-8111-111111111111", name: "Studio A" });
    expect(response.headers.get("set-cookie")).toContain("easely-company-id=" + company.id);
  });

  it("does not write an invalid company name", async () => {
    const insert = vi.fn();
    authMock.mockResolvedValue({ supabase: { from: () => ({ insert }) }, ownerId: "11111111-1111-4111-8111-111111111111", companyId: null } as never);
    const response = await POST(new Request("http://localhost/api/companies", { method: "POST", body: JSON.stringify({ name: "x" }) }));
    expect(response.status).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });
});
