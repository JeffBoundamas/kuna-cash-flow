import { describe, it, expect } from "vitest";
import { normalize, isValidE164 } from "@/lib/phone";

describe("phone", () => {
  it("normalizes separators and 00 prefix", () => {
    expect(normalize("00241 (77) 12-34.56")).toBe("+24177123456");
  });
  it("validates E.164", () => {
    expect(isValidE164("+24177123456")).toBe(true);
    expect(isValidE164("+241")).toBe(false);
    expect(isValidE164("077123456")).toBe(false);
  });
});
