import { describe, expect, it } from "vitest";

import { highlightCode } from "./highlightCode";

describe("highlightCode", () => {
  it("colors a Rust keyword with the VS Code Dark+ keyword blue", async () => {
    const html = await highlightCode("fn main() {}", "rust");

    expect(html).toContain("fn");
    expect(html.toLowerCase()).toContain("#569cd6");
  });

  it("also carries the VS Code Light+ keyword blue for light appearance", async () => {
    const html = await highlightCode("fn main() {}", "rust");

    expect(html.toLowerCase()).toContain("#0000ff");
  });

  it("leaves an unknown language as escaped plain text", async () => {
    const html = await highlightCode("a < b && c > d", "not-a-real-lang");

    expect(html).toContain("a &lt; b &amp;&amp; c &gt; d");
    expect(html.toLowerCase()).not.toContain("#569cd6");
  });

  it("leaves an unlabeled text fence as escaped plain text", async () => {
    const html = await highlightCode("fn main() {}", "text");

    expect(html).toBe("fn main() {}");
  });

  it("escapes angle brackets inside highlighted Rust", async () => {
    const html = await highlightCode("fn main(x: &Vec<u8>) {}", "rust");

    expect(html).toMatch(/&#x3C;|&lt;/);
    expect(html).not.toContain("<u8>");
  });

  it("highlights the rs alias the same way as rust", async () => {
    const html = await highlightCode("fn main() {}", "rs");

    expect(html.toLowerCase()).toContain("#569cd6");
  });

  it("highlights a c++ fence label", async () => {
    const html = await highlightCode("int main() { return 0; }", "c++");

    expect(html.toLowerCase()).toContain("#569cd6");
  });

  it("keeps a newline between highlighted lines so Copy can recover the source", async () => {
    const html = await highlightCode("fn main() {\n    println!(\"hi\");\n}", "rust");

    expect(html).toContain("\n");
    expect(html).not.toMatch(/<br\s*\/?>/);
  });
});
