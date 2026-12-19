import { describe, expect, it } from "vitest";

import { extractAnthropicText, toAnthropicMessages } from "./anthropicChat";

describe("toAnthropicMessages", () => {
  it("keeps alternating text turns and drops unsupported roles", () => {
    expect(
      toAnthropicMessages([
        { role: "system", content: "ignore me" },
        { role: "user", content: "Hello" },
        { role: "assistant", content: "Hi" },
        { role: "user", content: "How are you?" },
      ]),
    ).toEqual([
      { role: "user", content: "Hello" },
      { role: "assistant", content: "Hi" },
      { role: "user", content: "How are you?" },
    ]);
  });

  it("merges consecutive user turns from file uploads and converts image data URLs", () => {
    expect(
      toAnthropicMessages([
        { role: "user", content: "What is in this file?" },
        {
          role: "user",
          content: [
            { type: "text", text: "What is in this file?\n\n--- PDF File: notes.pdf ---\nAlpha" },
            {
              type: "image_url",
              image_url: { url: "data:image/png;base64,abc123" },
            },
          ],
        },
      ]),
    ).toEqual([
      {
        role: "user",
        content: [
          { type: "text", text: "What is in this file?" },
          {
            type: "text",
            text: "What is in this file?\n\n--- PDF File: notes.pdf ---\nAlpha",
          },
          {
            type: "image",
            source: { type: "base64", media_type: "image/png", data: "abc123" },
          },
        ],
      },
    ]);
  });
});

describe("extractAnthropicText", () => {
  it("joins text blocks and ignores thinking", () => {
    expect(
      extractAnthropicText({
        content: [
          { type: "thinking", thinking: "plan", signature: "sig" },
          { type: "text", text: "Hello " },
          { type: "text", text: "there" },
        ],
      } as never),
    ).toBe("Hello there");
  });
});
