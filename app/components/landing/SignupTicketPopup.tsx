"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import supabase from "@/lib/supabaseClient";
import styles from "./SignupTicketPopup.module.css";

const DISMISS_KEY = "mevv-signup-ticket-dismissed";
// 11:59 PM Eastern on February 1, 2027. February is Eastern Standard Time (UTC-5).
const DEAL_ENDS_AT = Date.UTC(2027, 1, 2, 4, 59, 0);
const SHOW_DELAY_MS = 4000;
const SCROLL_TRIGGER_PX = 140;

function isPromoPath(pathname: string | null) {
  return pathname === "/" || pathname === "/pages/pricing";
}

function wasDismissed() {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberDismissal() {
  try {
    window.localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Ignore storage failures; the popup still closes for this view.
  }
}

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `ENDS IN ${days}D ${pad(hours)}H ${pad(minutes)}M ${pad(seconds)}S`;
}

function formatTabCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `ENDS IN ${days}D ${pad(hours)}H ${pad(minutes)}M`;
}

export default function SignupTicketPopup() {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const [signedOut, setSignedOut] = useState(false);
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  const [reopened, setReopened] = useState(false);
  const [readyToShow, setReadyToShow] = useState(false);
  const [entered, setEntered] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDismissed(wasDismissed());

    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setSignedOut(!data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedOut(!session);
    });
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  const onPromoPage = isPromoPath(pathname);
  const dealOpen = now < DEAL_ENDS_AT;
  const canPromote = mounted && onPromoPage && signedOut && dealOpen && dismissed !== null;
  const eligible = canPromote && dismissed === false;
  const tabVisible = canPromote && dismissed === true && !reopened;

  useEffect(() => {
    if (!eligible || readyToShow) return;

    const timer = window.setTimeout(() => setReadyToShow(true), SHOW_DELAY_MS);
    const onScroll = () => {
      if (window.scrollY >= SCROLL_TRIGGER_PX) setReadyToShow(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [eligible, readyToShow]);

  const visible = (eligible && readyToShow) || (canPromote && reopened);

  useEffect(() => {
    if (!mounted) return;
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, [mounted]);

  useEffect(() => {
    if (!visible) {
      setEntered(false);
      return;
    }
    const frame = window.requestAnimationFrame(() => setEntered(true));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        rememberDismissal();
        setDismissed(true);
        setReopened(false);
      }
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  const dark = resolvedTheme === "dark";
  const close = () => {
    rememberDismissal();
    setDismissed(true);
    setReopened(false);
  };

  if (!visible) {
    if (!tabVisible) return null;
    return (
      <button
        type="button"
        onClick={() => setReopened(true)}
        aria-label="Reopen the 500 free credits offer"
        className={`fixed bottom-4 right-4 z-[70] flex flex-col items-center justify-center gap-[3px] rounded-md px-6 py-2 text-white shadow-md ${styles.tabPulse}`}
        style={{
          backgroundColor: dark ? "#6366F1" : "#EE6B44",
          WebkitMaskImage:
            "radial-gradient(circle at 0 50%, transparent 7px, #000 7.5px), radial-gradient(circle at 100% 50%, transparent 7px, #000 7.5px)",
          WebkitMaskComposite: "source-in",
          maskImage:
            "radial-gradient(circle at 0 50%, transparent 7px, #000 7.5px), radial-gradient(circle at 100% 50%, transparent 7px, #000 7.5px)",
          maskComposite: "intersect",
        }}
      >
        <span className="text-sm font-bold italic leading-none">500 free credits</span>
        <span className="text-[12px] font-medium leading-none tracking-[0.08em] text-white/80">
          {formatTabCountdown(DEAL_ENDS_AT - now)}
        </span>
      </button>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-[80] flex items-center justify-center px-4 transition-opacity duration-300 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
      role="presentation"
    >
      <button
        type="button"
        aria-label="Dismiss signup offer"
        className="absolute inset-0 bg-black/60"
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="First time signup exclusive: 500 free credits"
        className={`relative w-[min(92vw,920px)] transition-transform duration-500 ease-out ${
          entered ? "translate-y-0" : "translate-y-10"
        }`}
        style={{ containerType: "inline-size" }}
      >
        <img
          src={dark ? "/signup-ticket-dark.png" : "/signup-ticket-light.png"}
          alt="Breaking news: first time signup exclusive, 500 free credits"
          className="block h-auto w-full select-none"
          draggable={false}
        />
        <p
          aria-live="off"
          className="pointer-events-none absolute m-0 whitespace-nowrap font-bold italic leading-none"
          style={{
            right: dark ? "6.8%" : "6.6%",
            top: dark ? "13.7%" : "14.1%",
            transform: "translateY(-50%)",
            fontSize: "2.15cqw",
            color: dark ? "#E4D7E7" : "#8E4129",
            letterSpacing: "0.01em",
          }}
        >
          {formatCountdown(DEAL_ENDS_AT - now)}
        </p>
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute rounded-full"
          style={
            dark
              ? { left: "95.4%", top: "0.1%", width: "4.4%", aspectRatio: "1 / 1" }
              : { left: "94.0%", top: "0%", width: "5.7%", aspectRatio: "1 / 1" }
          }
        />
        <Link
          href="/pages/register"
          aria-label="Claim 500 Credits"
          onClick={close}
          className={`${styles.claim} ${dark ? styles.dark : ""}`}
        >
          <span>Claim 500 Credits</span>
          <svg
            className={styles.arrow}
            viewBox="0 0 52 18"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M2 9 H46" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M38 3 L47 9 L38 15" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
