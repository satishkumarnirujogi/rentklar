import { describe, expect, it } from "vitest";
import { safeRelativePath } from "@/lib/auth/safe-redirect";

const origin = "https://rentklar.app";

describe("safeRelativePath", () => {
  it("keeps same-origin paths with query and hash", () => {
    expect(safeRelativePath("/en/auth/reset", origin)).toBe("/en/auth/reset");
    expect(safeRelativePath("/de/case/1?x=1#top", origin)).toBe("/de/case/1?x=1#top");
  });

  it("rejects external, protocol-relative and backslash paths", () => {
    expect(safeRelativePath("https://evil.com", origin)).toBeNull();
    expect(safeRelativePath("//evil.com", origin)).toBeNull();
    expect(safeRelativePath("/\\evil.com", origin)).toBeNull();
    expect(safeRelativePath("/\tevil.com", origin)).toBeNull();
  });

  it("rejects empty values", () => {
    expect(safeRelativePath(null, origin)).toBeNull();
    expect(safeRelativePath("", origin)).toBeNull();
  });
});
