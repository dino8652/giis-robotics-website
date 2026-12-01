import { describe, it, expect, vi, beforeEach } from "vitest";

// The session comes from a signed cookie; here we stand it in directly.
const state: { email: string | null } = { email: null };
vi.mock("@/lib/auth", () => ({ session: async () => (state.email ? { email: state.email, iat: 0, exp: Date.now() + 1e6 } : null) }));

const { isAdminEmail, adminEmails, requireAdmin } = await import("@/lib/merch/admin");

describe("admin guard", () => {
  beforeEach(() => { process.env.MERCH_ADMIN_EMAILS = " Crew@Example.com, second@example.com ,not-an-email"; state.email = null; });

  it("parses the allowlist: trims, lowercases, drops junk", () => {
    expect([...adminEmails()].sort()).toEqual(["crew@example.com", "second@example.com"]);
  });
  it("matches emails case-insensitively and nothing else", () => {
    expect(isAdminEmail("crew@example.com")).toBe(true);
    expect(isAdminEmail("CREW@EXAMPLE.COM")).toBe(true);
    expect(isAdminEmail("crew@example.co")).toBe(false);
    expect(isAdminEmail("")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
  });
  it("an empty allowlist lets nobody in", () => {
    process.env.MERCH_ADMIN_EMAILS = "";
    expect(isAdminEmail("crew@example.com")).toBe(false);
  });
  it("blocks signed-out visitors with a 404", async () => {
    const r = await requireAdmin();
    expect(r).toBeInstanceOf(Response);
    expect((r as Response).status).toBe(404);
  });
  it("blocks signed-in members who aren't on the list", async () => {
    state.email = "member@example.com";
    expect(await requireAdmin()).toBeInstanceOf(Response);
  });
  it("lets listed crew through", async () => {
    state.email = "second@example.com";
    expect(await requireAdmin()).toEqual({ email: "second@example.com" });
  });
});
