import type Anthropic from "@anthropic-ai/sdk";

type ChatContentPart = {
  type?: string;
  text?: string;
  image_url?: { url?: string };
};

export type ChatCompletionLikeMessage = {
  role?: string;
  content?: unknown;
};

const ANTHROPIC_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

function normalizeImageMediaType(
  mediaType: string,
): Anthropic.Base64ImageSource["media_type"] | null {
  const normalized = mediaType === "image/jpg" ? "image/jpeg" : mediaType;
  return ANTHROPIC_IMAGE_TYPES.has(normalized)
    ? (normalized as Anthropic.Base64ImageSource["media_type"])
    : null;
}

function imageBlockFromUrl(url: string): Anthropic.ImageBlockParam | null {
  const dataUrl = /^data:([^;]+);base64,(.+)$/s.exec(url);
  if (dataUrl) {
    const mediaType = normalizeImageMediaType(dataUrl[1]);
    if (!mediaType) return null;
    return {
      type: "image",
      source: { type: "base64", media_type: mediaType, data: dataUrl[2] },
    };
  }

  if (/^https?:\/\//i.test(url)) {
    return { type: "image", source: { type: "url", url } };
  }

  return null;
}

function toAnthropicContent(
  content: ChatCompletionLikeMessage["content"],
): Anthropic.MessageParam["content"] {
  if (typeof content === "string") {
    return content;
  }
  if (!Array.isArray(content)) {
    return "";
  }

  const blocks: Anthropic.ContentBlockParam[] = [];
  for (const part of content as ChatContentPart[]) {
    if (part?.type === "text" && part.text) {
      blocks.push({ type: "text", text: part.text });
      continue;
    }
    if (part?.type === "image_url" && part.image_url?.url) {
      const image = imageBlockFromUrl(part.image_url.url);
      if (image) blocks.push(image);
    }
  }

  return blocks.length > 0 ? blocks : "";
}

function contentToBlocks(
  content: Anthropic.MessageParam["content"],
): Anthropic.ContentBlockParam[] {
  if (typeof content === "string") {
    return content ? [{ type: "text", text: content }] : [];
  }
  return [...content];
}

function mergeContent(
  left: Anthropic.MessageParam["content"],
  right: Anthropic.MessageParam["content"],
): Anthropic.MessageParam["content"] {
  if (typeof left === "string" && typeof right === "string") {
    return [left, right].filter(Boolean).join("\n\n");
  }
  return [...contentToBlocks(left), ...contentToBlocks(right)];
}

/** Convert OpenAI-style chat history into Anthropic Messages API turns. */
export function toAnthropicMessages(
  messages: ChatCompletionLikeMessage[],
): Anthropic.MessageParam[] {
  const converted: Anthropic.MessageParam[] = [];

  for (const message of messages) {
    if (message.role !== "user" && message.role !== "assistant") {
      continue;
    }

    const content = toAnthropicContent(message.content);
    const last = converted[converted.length - 1];
    if (last && last.role === message.role) {
      last.content = mergeContent(last.content, content);
      continue;
    }

    converted.push({ role: message.role, content });
  }

  return converted;
}

export function extractAnthropicText(message: Anthropic.Message): string {
  const parts: string[] = [];
  for (const block of message.content) {
    if (block.type === "text") {
      parts.push(block.text);
    }
  }
  return parts.join("").trim();
}
