import {
  CLAUDE_HAIKU_5_5_MODEL,
  DEEPSEEK_CHAT_MODEL_ID,
  GPT_6_LUNA_MODEL,
  GPT_6_LUNA_NAME,
} from "@/lib/chatModels";

import type { ChatModel } from "./types";

export const GENERATED_IMAGE_CONTENT = "Here is the generated image:";
export const MISSING_IMAGE_PLACEHOLDER_URL = "/image-placeholder.svg";
export const TEXTAREA_MAX_HEIGHT = 200;

export const MODELS: ChatModel[] = [
  {
    id: GPT_6_LUNA_MODEL,
    name: GPT_6_LUNA_NAME,
    description: "OpenAI's efficient multimodal model",
    tier: "luna",
  },
  {
    id: CLAUDE_HAIKU_5_5_MODEL,
    name: "Claude Haiku 5.5",
    description: "Fast, efficient model for everyday use",
    tier: "haiku",
  },
  {
    id: DEEPSEEK_CHAT_MODEL_ID,
    name: "DeepSeek v4 Flash",
    description: "Most capable model for complex tasks",
    tier: "deepseek",
  },
];

export const TOOLS = [
  { name: "Generate Image", icon: "", id: "image" },
  { name: "Reasoning", icon: "", id: "reasoning" },
];

export const UPLOAD_OPTION = {
  name: "Add photos & files",
  icon: "",
  id: "upload",
};
