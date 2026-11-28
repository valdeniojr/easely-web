import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

vi.mock("@/lib/supabase/authenticated", () => ({ getAuthenticatedSupabase: vi.fn() }));

const authMock = vi.mocked(getAuthenticatedSupabase);

describe("student profile API", () => {
  beforeEach(() => vi.resetAllMocks());

  it("returns not found when the student is outside the active company", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    const eq = vi.fn(() => ({ eq, maybeSingle }));
    const select = vi.fn(() => ({ eq }));
    const from = vi.fn(() => ({ select }));
    authMock.mockResolvedValue({ supabase: { from }, ownerId: "owner-a", companyId: "company-a" } as never);

    const response = await GET(new Request("http://localhost/api/students/student-b"), { params: Promise.resolve({ id: "student-b" }) });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Aluno não encontrado." });
    expect(from).toHaveBeenCalledTimes(1);
    expect(eq).toHaveBeenCalledWith("company_id", "company-a");
  });
});
