import OpenAI from "openai";

import { GPT_6_LUNA_MODEL } from "@/lib/chatModels";

import type { DeckAiClient } from "./generateDeck";

const DECK_MODEL = GPT_6_LUNA_MODEL;

export function createOpenAiDeckClient(
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY }),
): DeckAiClient {
  return {
    async complete({ system, user }) {
      const completion = await openai.chat.completions.create({
        model: DECK_MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      });
      return completion.choices[0]?.message.content ?? null;
    },
  };
}
