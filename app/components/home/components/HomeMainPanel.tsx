"use client";

import { Menu, Pencil } from "lucide-react";

import {
  PdfViewerPanel,
} from "@/app/components/chat/components/PdfViewerPanel";
import {
  PdfPreviewProvider,
  usePdfPreview,
} from "@/app/components/chat/PdfPreviewContext";

import Chat from "@/app/components/chat";
import ChatsView from "@/app/components/ChatsView";
import FlashcardsView from "@/app/components/flashcards-view";
import QuizView from "@/app/components/QuizView";
import ResumeBuild from "@/app/components/resume-build";

import type { RecentChat } from "../types";
import { memo, useEffect, useRef, useState } from "react";

type HomeMainPanelProps = {
  chatMode: string;
  isProcessing: boolean;
  setIsProcessing: React.Dispatch<React.SetStateAction<boolean>>;
  currentChatTitle: string;
  recents: RecentChat[];
  currChatId: string | null;
  setCurrChatId: (id: string | null) => void;
  setRecents: React.Dispatch<React.SetStateAction<RecentChat[]>>;
  openMenuId: string | null;
  setOpenMenuId: (id: string | null) => void;
  onMobileSidebarOpen: () => void;
  onOpenRenameModal: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDelete: (id: string) => void;
};

function ChatTitle({ title }: { title: string }) {
  const titleRef = useRef<HTMLSpanElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const element = titleRef.current;
    if (!element) return;
    const checkTruncation = () => {
      setIsTruncated(element.scrollWidth > element.clientWidth);
    };
    checkTruncation();
    const observer = new ResizeObserver(checkTruncation);
    observer.observe(element);
    return () => observer.disconnect();
  }, [title]);

  return (
    <span className="group/title relative min-w-0">
      <span ref={titleRef} className="block truncate">
        {title}
      </span>
      {isTruncated && (
        <span
          role="tooltip"
          className="pointer-events-none absolute left-0 top-full z-40 mt-2 max-w-[min(20rem,80vw)] break-words rounded-md bg-gray-900 px-2 py-1 text-xs font-normal text-white opacity-0 shadow-md transition-opacity group-hover/title:opacity-100 dark:bg-gray-100 dark:text-gray-900"
        >
          {title}
        </span>
      )}
    </span>
  );
}

function HomeMainPanel(props: HomeMainPanelProps) {
  return (
    <PdfPreviewProvider>
      <HomeMainPanelContent {...props} />
    </PdfPreviewProvider>
  );
}

function HomeMainPanelContent({
  chatMode,
  isProcessing,
  setIsProcessing,
  currentChatTitle,
  recents,
  currChatId,
  setCurrChatId,
  setRecents,
  openMenuId,
  setOpenMenuId,
  onMobileSidebarOpen,
  onOpenRenameModal,
  onNewChat,
  onSelectChat,
  onDelete,
}: HomeMainPanelProps) {
  const { selectedPdfState, isPdfExpanded, closePdf, togglePdfExpand } =
    usePdfPreview();
  const isChatView =
    chatMode !== "chats" &&
    chatMode !== "resume" &&
    chatMode !== "quiz" &&
    chatMode !== "flashcards";
  const selectedPdf =
    isChatView && selectedPdfState && selectedPdfState.chatId === currChatId
      ? selectedPdfState.pdf
      : null;
  const isPdfFullView = Boolean(selectedPdf) && isPdfExpanded;

  return (
    <div className="flex-1 flex min-w-0 bg-white dark:bg-chatDark transition-transform duration-300 ease-in-out z-10">
    <div
      className={
        "flex flex-1 flex-col min-w-0" + (isPdfFullView ? " md:hidden" : "")
      }
    >
      <header
        className={`flex-shrink-0 flex items-center p-4 relative z-30 ${chatMode !== "recents" ? "md:hidden" : ""}`}
      >
        <div className="md:hidden mr-2 sm:mr-4">
          <button
            onClick={onMobileSidebarOpen}
            className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 dark:text-textDark hover:dark:bg-gray-50/5"
          >
            <Menu size={24} />
          </button>
        </div>

        {chatMode === "recents" && (
          <div className="flex-1 flex items-center animate-fade-in-sm min-w-0">
            <button
              disabled={isProcessing}
              onClick={() => onOpenRenameModal()}
              className="flex min-w-0 max-w-full items-center gap-2 text-lg font-semibold text-gray-800 dark:text-textDark group disabled:cursor-not-allowed"
            >
              <ChatTitle title={currentChatTitle} />
              <Pencil
                size={16}
                className="text-gray-400 opacity-100 transition-opacity flex-shrink-0"
              />
            </button>
          </div>
        )}
      </header>

      {chatMode === "chats" ? (
        <ChatsView
          recents={recents}
          onNewChat={onNewChat}
          onSelectChat={onSelectChat}
          isProcessing={isProcessing}
          onDeleteChat={onDelete}
        />
      ) : chatMode === "resume" ? (
        <ResumeBuild
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
        />
      ) : chatMode === "quiz" ? (
        <QuizView
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
        />
      ) : chatMode === "flashcards" ? (
        <FlashcardsView
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
        />
      ) : (
        <Chat
          setRecents={setRecents}
          currChatId={currChatId}
          setCurrChatId={setCurrChatId}
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
        />
      )}

      {openMenuId && (
        <div
          className="absolute inset-0 z-20 md:left-64"
          onClick={() => setOpenMenuId(null)}
        ></div>
      )}
    </div>
    {selectedPdf && (
      <aside
        className={
          "hidden md:flex md:flex-shrink-0 border-l border-gray-200 dark:border-white/10" +
          (isPdfExpanded ? " md:w-full md:border-l-0" : " md:w-1/2")
        }
      >
        <PdfViewerPanel
          key={selectedPdf.url}
          pdf={selectedPdf}
          onClose={closePdf}
          isExpanded={isPdfExpanded}
          onToggleExpand={togglePdfExpand}
        />
      </aside>
    )}
    </div>
  );
}

export default memo(HomeMainPanel);
