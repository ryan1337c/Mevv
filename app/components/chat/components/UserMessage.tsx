"use client";

import chatStyles from "@/app/components/chatBubble.module.css";
import { memo } from "react";
import { isPdfAttachment, type ChatMessage, type MessageImage } from "../types";
import { PdfFileCard } from "./PdfFileCard";

type UserMessageProps = {
  chatMessage: ChatMessage;
  onOpenPdf?: (file: MessageImage) => void;
};

function UserMessageInner({ chatMessage, onOpenPdf }: UserMessageProps) {
  const hasAttachments =
    chatMessage.imagesData && chatMessage.imagesData.length > 0;
  const hasText = Boolean(chatMessage.content && chatMessage.content.trim());

  return (
    <div className="flex flex-col items-end gap-2 w-full mb-4">
      {hasAttachments && (
        <div className="flex flex-col items-end gap-2 max-w-[70%] md:max-w-[500px]">
          {chatMessage.imagesData?.map((image, i) =>
            isPdfAttachment(image) ? (
              <PdfFileCard key={i} file={image} onOpen={onOpenPdf} />
            ) : (
              <img
                key={i}
                src={image.public_url}
                alt="User upload"
                className="w-auto max-w-full h-auto max-h-80 rounded-2xl object-contain"
              />
            ),
          )}
        </div>
      )}

      {hasText && (
        <div
          className={`max-w-[70%] md:max-w-[500px] w-fit text-sm text-left rounded-lg p-3 bg-gray-200 dark:bg-userChatBg dark:text-textDark break-words ${chatStyles.talkBubbleUser}`}
        >
          <div className="whitespace-pre-wrap">{chatMessage.content}</div>
        </div>
      )}
    </div>
  );
}

export const UserMessage = memo(UserMessageInner);
