"use client";
import { useEffect, useRef, useState } from "react";
import { FilePdfIcon } from "@phosphor-icons/react";
import CardArt, { type CardArtName } from "./CardArt";

type Card = [question: string, answer: string, art: CardArtName];
const FILES: { name: string; subject: string; made: string; cards: Card[] }[] = [
  { name: "Cell division.pdf", subject: "Cell Biology", made: "18 cards and a 10-question quiz", cards: [["Where does mitosis happen?", "In body cells", "body"], ["What happens in anaphase?", "Sister chromatids pull apart", "apart"], ["How many cells does meiosis make?", "Four", "four"]] },
  { name: "Noli Me Tangere.pdf", subject: "Philippine Literature", made: "24 cards and a 15-question quiz", cards: [["What year was it published?", "1887", "year"], ["Who wrote Noli Me Tangere?", "José Rizal", "book"], ["Where was it first printed?", "Berlin", "place"]] },
  { name: "Derivatives.pdf", subject: "Calculus", made: "16 cards and a 12-question quiz", cards: [["Derivative of a constant?", "0", "flat"], ["Derivative of sin x?", "cos x", "wave"], ["What is f′(x)?", "The slope at x", "slope"]] },
];

/** The whole idea in one move: a file drops into the folder and study cards come out. */
export default function HeroDemo() {
  const [file, setFile] = useState(0);
  const [run, setRun] = useState(0);
  const [closing, setClosing] = useState(false);
  const [flipped, setFlipped] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  // The folder leans toward the pointer. Phones and reduced motion keep it still.
  useEffect(() => {
    const hero = stage.current?.closest("section");
    if (!hero || !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const lean = (x: number, y: number) => {
      stage.current?.style.setProperty("--tx", x.toFixed(3));
      stage.current?.style.setProperty("--ty", y.toFixed(3));
    };
    const move = (e: PointerEvent) => lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const rest = () => lean(0, 0);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", rest);
    return () => { hero.removeEventListener("pointermove", move); hero.removeEventListener("pointerleave", rest); };
  }, []);
  const { subject, made, cards } = FILES[file];

  function pick(i: number) {
    clearTimeout(timer.current);
    setClosing(true);
    setFlipped(null);
    timer.current = setTimeout(() => {
      setFile(i);
      setRun((n) => n + 1);
      setClosing(false);
    }, 240);
  }

  return (
    <div className="hd">
      <div className="hd-room">
        <div ref={stage} className="hd-stage" data-closing={closing || undefined}>
          <span aria-hidden className="hd-back" />
          <span key={`paper-${run}`} aria-hidden className="hd-paper"><FilePdfIcon weight="fill" /><i /><i /><i /><i /></span>
          <ul key={`cards-${run}`}>
            {cards.map(([question, answer, art], i) => (
              <li key={question} className="hd-card" style={{ "--i": i } as React.CSSProperties}>
                <button type="button" className="flip" onClick={() => setFlipped(flipped === i ? null : i)} aria-label={flipped === i ? `Answer: ${answer}` : `${question} Show the answer`}>
                  <span className={`flip-inner block size-full ${flipped === i ? "flipped" : ""}`}>
                    <span className="flip-face hd-face">{question}<CardArt name={art} /></span>
                    <span className="flip-face flip-back hd-face hd-answer">{answer}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div key={`front-${run}`} className="hd-front" aria-live="polite"><strong>{subject}</strong><span>{made}</span></div>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Try a file">
        {FILES.map((f, i) => (
          <button key={f.name} type="button" aria-pressed={file === i} onClick={() => pick(i)} className="hd-chip"><FilePdfIcon size={20} weight="fill" aria-hidden /> {f.name}</button>
        ))}
      </div>
    </div>
  );
}
