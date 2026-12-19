import { describe, expect, it } from "vitest";

import { parseContentSegments } from "./TypeWriter";

describe("parseContentSegments", () => {
  it("treats a c++ fence as a code block", () => {
    const segments = parseContentSegments(
      "See:\n```c++\nint main() { return 0; }\n```\n",
    );

    expect(segments).toEqual([
      { type: "text", content: "See:\n" },
      {
        type: "code",
        content: "```c++\nint main() { return 0; }\n```",
        language: "c++",
      },
      { type: "text", content: "\n" },
    ]);
  });
});
