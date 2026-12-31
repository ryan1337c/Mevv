import { describe, expect, it } from "vitest";

import { normalizePremiumEmail, premiumEmailHash } from "./premiumEmail";

describe("normalizePremiumEmail", () => {
  it("lowercases and trims", () => {
    expect(normalizePremiumEmail("  Wendy@Example.COM ")).toBe(
      "wendy@example.com",
    );
  });

  it("treats Gmail dots and plus aliases as the same inbox", () => {
    expect(normalizePremiumEmail("Wendy+trial@gmail.com")).toBe(
      "wendy@gmail.com",
    );
    expect(normalizePremiumEmail("w.e.n.d.y@googlemail.com")).toBe(
      "wendy@gmail.com",
    );
  });

  it("keeps plus aliases on non-Gmail domains", () => {
    expect(normalizePremiumEmail("wendy+trial@outlook.com")).toBe(
      "wendy+trial@outlook.com",
    );
  });
});

describe("premiumEmailHash", () => {
  it("hashes equivalent Gmail addresses to the same value", () => {
    expect(premiumEmailHash("Wendy+one@gmail.com")).toBe(
      premiumEmailHash("w.endy@googlemail.com"),
    );
  });
});
