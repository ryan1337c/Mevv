"use client";

import { useEffect, useState } from "react";

const PROGRESS_MESSAGES = [
  "Reading your material...",
  "Writing your questions...",
  "Adding answer choices...",
  "Writing explanations...",
  "Finishing up your quiz...",
];

const MESSAGE_INTERVAL_MS = 4000;

export default function QuizGenerationProgress() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setMessageIndex((index) =>
        Math.min(index + 1, PROGRESS_MESSAGES.length - 1),
      );
    }, MESSAGE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <span
      key={messageIndex}
      aria-live="polite"
      className="inline-block animate-fade-in-sm"
    >
      {PROGRESS_MESSAGES[messageIndex]}
    </span>
  );
}
