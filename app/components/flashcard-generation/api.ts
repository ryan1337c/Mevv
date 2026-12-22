import { AuthServices } from "@/lib/authServices";
import {
  readGenerationResponse,
  requestStaleCreditRefund,
} from "@/app/components/shared/generation/readGenerationResponse";

import type { GenerationSourceState } from "./generationSource";

const authServices = new AuthServices();

function generationSourceFields(state: GenerationSourceState) {
  switch (state.selected) {
    case "fromScratch":
      return { text: state.inputs.fromScratch.text, file: null };
    case "notes":
      return { text: state.inputs.notes.focus, file: state.inputs.notes.file };
  }
}

export async function generateDeckRequest(
  title: string,
  generationSource: GenerationSourceState,
  count: number | string,
) {
  const { text, file } = generationSourceFields(generationSource);
  const body = new FormData();
  body.append("title", title);
  body.append("source", generationSource.selected);
  body.append("cardCount", String(Number(count)));
  body.append("text", text);
  if (file) {
    body.append("file", file, file.name);
  }

  const session = await authServices.getSession();
  const result = await fetch(`/api/generateDeck`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
    body,
  });

  const data = await readGenerationResponse(
    result,
    "Deck generation took too long. Please try again.",
  );
  if (!result.ok) {
    await requestStaleCreditRefund(session.access_token);
  }
  return { result, data };
}
