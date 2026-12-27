"use client";
import { noteChange } from "@/lib/copyAge";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { play } from "@/utils/sound";
import Image from "next/image";
import SwipeCard from "./SwipeCard";
import { useFeedback } from "@/components/ui/Feedback";
import { logDeckReview } from "../services/flashcardService";
import { emitStreakUpdate } from "@/components/layout/StreakBadge";
import type { FlashcardItem } from "../types";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, RotateCcw, Shuffle } from "lucide-react";

export default function StudyDeck({ cards: initial, deckId }: { cards: FlashcardItem[]; deckId?: string }) {
  const [order, setOrder] = useState(initial);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [onlyLearning, setOnlyLearning] = useState(false);
  const [round, setRound] = useState(0); // bumps on restart so the card resets even on card 1
  const reviewedCardIds = useRef<Set<string>>(new Set());
  const { toast } = useFeedback();

  const flushReviewProgress = useCallback(
    (force = false) => {
      if (!deckId) return;
      const cardIds = Array.from(reviewedCardIds.current);
      if (cardIds.length === 0 || (!force && cardIds.length < 5)) return;
      reviewedCardIds.current.clear();
      void logDeckReview(deckId, cardIds)
        .then((res) => {
          if (res) {
            emitStreakUpdate({
              currentStreak: res.currentStreak,
              longestStreak: res.longestStreak,
              todayQualified: res.todayQualified,
              timezone: res.timezone,
            });
          }
        })
        .catch(() => {});
    },
    [deckId],
  );

  const deck = useMemo(() => (onlyLearning ? order.filter((c) => !known.has(c.id)) : order), [order, known, onlyLearning]);
  const card = deck[i];
  const done = i >= deck.length;

  const go = useCallback(
    (d: number) => {
      setFlipped(false);
      setI((x) => Math.max(0, Math.min(deck.length, x + d)));
    },
    [deck.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, [role=alertdialog]")) return;
      if ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement | null)?.closest("a, button:not(.flip)")) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        play("flip");
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        play("next");
        go(1);
      } else if (e.key === "ArrowLeft") {
        play("next");
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  function mark(isKnown: boolean) {
    if (!card) return;
    play(isKnown ? "know" : "learning");
    reviewedCardIds.current.add(card.id);
    flushReviewProgress(false);
    noteChange();
    setKnown((s) => {
      const n = new Set(s);
      if (isKnown) n.add(card.id);
      else n.delete(card.id);
      return n;
    });
    // when filtering "still learning", removing a known card shifts the list instead
    if (onlyLearning && isKnown) setFlipped(false);
    else go(1);
  }

  function shuffle() {
    const a = [...order];
    for (let k = a.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [a[k], a[j]] = [a[j], a[k]];
    }
    setOrder(a);
    setI(0);
    setFlipped(false);
  }

  /** Full restart: back to card 1, original order, and the Know / Learning counts cleared. */
  function restart() {
    flushReviewProgress(true);
    setOrder(initial);
    setKnown(new Set());
    setOnlyLearning(false);
    setI(0);
    setFlipped(false);
    setRound((r) => r + 1);
    toast({ kind: "info", title: "Deck restarted", body: "Counts cleared. Back to card 1." });
  }

  /** Go again with only the cards still being learned (keeps what you already know). */
  function studyLearning() {
    flushReviewProgress(true);
    setOnlyLearning(true);
    setI(0);
    setFlipped(false);
    setRound((r) => r + 1);
  }

  // little celebration when the deck is finished + flush any remaining reviewed cards
  const wasDone = useRef(false);
  useEffect(() => {
    if (done && !wasDone.current && deck.length > 0) {
      play("deckDone");
      flushReviewProgress(true);
    }
    wasDone.current = done;
  }, [done, deck.length, flushReviewProgress]);

  useEffect(() => {
    return () => {
      flushReviewProgress(true);
    };
  }, [flushReviewProgress]);

  const learningLeft = order.filter((c) => !known.has(c.id)).length;

  const position = Math.min(i, deck.length);

  if (done || !card) {
    const pct = order.length ? Math.round((known.size / order.length) * 100) : 0;
    return (
      <section className="mt-5 flex flex-col items-center rounded-sheet bg-sun-tint px-6 py-10 text-center">
        <Image src="/mascot/poses/jumping.webp" alt="" width={190} height={224} unoptimized className="pop h-52 w-auto" />
        <h2 className="mt-5 text-3xl">{learningLeft ? `${pct}% of the deck known` : "You know every card"}</h2>
        <p className="tnum mt-1.5 text-ink-soft">{known.size} of {order.length} cards marked as known</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {learningLeft > 0 && <button type="button" className="btn btn-primary" onClick={studyLearning}>Study the other {learningLeft}</button>}
          <button type="button" className={`btn ${learningLeft ? "btn-secondary" : "btn-primary"}`} onClick={restart}><RotateCcw size={18} /> Start over</button>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto mt-4 max-w-3xl">
      <div className="flex items-center gap-4">
        <p className="tnum shrink-0 font-bold">{position + 1} <span className="font-medium text-ink-soft">of {deck.length}</span></p>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-primary-tint" role="progressbar" aria-label="Cards seen" aria-valuemin={0} aria-valuemax={deck.length} aria-valuenow={position}>
          <div className="h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-[var(--ease-out)]" style={{ transform: `scaleX(${position / deck.length})` }} />
        </div>
        <div className="-mr-2 flex">
          <button type="button" className="icon-btn" onClick={shuffle} aria-label="Shuffle the cards" title="Shuffle"><Shuffle size={19} /></button>
          <button type="button" className="icon-btn" onClick={restart} aria-label="Start over" title="Start over"><RotateCcw size={19} /></button>
        </div>
      </div>

      <div className="relative mt-4 px-1 pb-4">
        {/* the rest of the pile */}
        {position + 2 < deck.length && <span aria-hidden className="absolute inset-x-7 bottom-0 top-10 rounded-sheet bg-canvas-deep" />}
        {position + 1 < deck.length && <span aria-hidden className="absolute inset-x-4 bottom-2 top-6 rounded-sheet bg-sun" />}
        <SwipeCard resetKey={`${card.id}-${i}-${round}`} onSwipe={(dir) => mark(dir === "right")} leftLabel="Still learning" rightLabel="I know this">
          <button
            type="button"
            className="flip block h-[22rem] w-full text-left sm:h-[26rem]"
            data-sfx="none"
            onClick={() => {
              play("flip");
              setFlipped((f) => !f);
            }}
            aria-label={flipped ? `Answer: ${card.back}. Show the question` : `Question: ${card.front}. Show the answer`}
          >
            <span className={`flip-inner block h-full ${flipped ? "flipped" : ""}`}>
              <span className="flip-face flex flex-col rounded-sheet border-2 border-line bg-surface p-6 sm:p-9">
                <span className="font-semibold text-ink-soft">Question</span>
                <span className="m-auto max-h-full overflow-y-auto text-center text-2xl font-bold leading-snug [overflow-wrap:anywhere] sm:text-[1.75rem]">{card.front}</span>
                <span className="text-center text-[0.9375rem] text-ink-soft">Tap to flip</span>
              </span>
              <span className="flip-face flip-back flex flex-col rounded-sheet bg-primary p-6 text-white sm:p-9">
                <span className="font-semibold">Answer</span>
                <span className="m-auto max-h-full overflow-y-auto text-center text-xl font-semibold leading-relaxed [overflow-wrap:anywhere]">{card.back}</span>
              </span>
            </span>
          </button>
        </SwipeCard>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" className="btn btn-secondary btn-lg !px-3 max-sm:text-base" data-sfx="none" onClick={() => mark(false)}><ArrowLeft size={20} /> Still learning</button>
        <button type="button" className="btn btn-sun btn-lg !px-3 max-sm:text-base" data-sfx="none" onClick={() => mark(true)}>I know this <ArrowRight size={20} /></button>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button type="button" className="btn btn-ghost" data-sfx="none" onClick={() => { play("next"); go(-1); }} disabled={i === 0}><ChevronLeft size={18} /> Back</button>
        <p className="text-center text-[0.9375rem] text-ink-soft">{`${known.size} known, ${learningLeft} to learn`}</p>
        <button type="button" className="btn btn-ghost" data-sfx="none" onClick={() => { play("next"); go(1); }}>Skip <ChevronRight size={18} /></button>
      </div>
      <p className="mt-2 text-center text-sm text-ink-soft [@media(hover:none)]:hidden">Space flips the card. Arrow keys move between cards.</p>
      <p className="mt-2 text-center text-sm text-ink-soft [@media(hover:hover)]:hidden">Swipe right if you know it, left if you&apos;re still learning.</p>
    </div>
  );
}
