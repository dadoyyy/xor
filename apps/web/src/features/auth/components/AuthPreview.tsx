import Image from "next/image";
import { CardsThreeIcon, CheckIcon, FilePdfIcon, ListChecksIcon } from "@phosphor-icons/react/dist/ssr";

export type AuthSceneName = "den" | "door";

const FILES = [
  ["Lecture 4, Conditional probability.pdf", "38 pages"],
  ["Lecture 5, Bayes theorem.pdf", "26 pages"],
  ["Midterm reviewer.pdf", "12 pages"],
];
const OPTIONS = ["P(A and B) = P(A) × P(B)", "P(A or B) = 1", "They can never both happen"];
const RANKING: [name: string, points: number, color: string][] = [
  ["mika_reyes", 1240, "bg-sun"],
  ["You", 1185, "bg-primary"],
  ["paolo.v", 960, "bg-[#c9b6ff]"],
  ["jessdc", 715, "bg-[#c9b6ff]"],
];
const FACES: [letter: string, color: string][] = [["M", "bg-sun"], ["P", "bg-[#c9b6ff]"], ["J", "bg-[#ffb9a8]"]];

/** One small corgi, sitting on the edge of the panel. It is a detail here, never the main picture. */
function SmallCorgi() {
  return <Image src="/mascot/poses/sitting.webp" alt="" width={240} height={240} priority unoptimized draggable={false} className="preview-corgi" />;
}

/** Joining: class files on one side, the quiz they turn into on the other. */
function FilesToQuiz() {
  return (
    <>
      <section className="preview-panel preview-files">
        <SmallCorgi />
        <header className="flex items-center justify-between gap-[1em]">
          <p className="text-[1.75em] font-semibold leading-tight">Probability and Statistics</p>
          <span className="flex -space-x-[0.7em]">
            {FACES.map(([l, c]) => <span key={l} className={`grid size-[2.7em] place-items-center rounded-full border-[0.2em] border-surface font-semibold ${c}`}><span className="text-[1.15em]">{l}</span></span>)}
          </span>
        </header>
        <ul className="mt-[1.3em]">
          {FILES.map(([name, pages]) => (
            <li key={name} className="flex items-center gap-[1em] border-t border-line py-[1.05em]">
              <FilePdfIcon weight="fill" className="size-[2.2em] shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate"><span className="text-[1.4em]">{name}</span></span>
              <span className="text-ink-soft"><span className="text-[1.25em]">{pages}</span></span>
            </li>
          ))}
        </ul>
        <div className="mt-[0.6em] grid gap-[0.8em]">
          {([[CardsThreeIcon, "42 flashcards"], [ListChecksIcon, "15 questions"]] as const).map(([Icon, text]) => (
            <span key={text} className="flex w-[15em] items-center gap-[0.8em] rounded-[1.2em] bg-primary-tint px-[1.1em] py-[0.8em] font-semibold"><Icon weight="fill" className="size-[2em] text-primary" /><span className="text-[1.35em]">{text}</span></span>
          ))}
        </div>
      </section>
      <section className="preview-panel preview-front preview-quiz">
        <p className="flex justify-between text-ink-soft"><span className="text-[1.25em]">Question 6 of 15</span><span className="text-[1.25em]">4:12</span></p>
        <span className="mt-[0.8em] block h-[0.6em] rounded-full bg-primary-tint"><span className="preview-bar block h-full w-[40%] rounded-full bg-primary" /></span>
        <p className="mt-[0.9em] text-[1.6em] font-semibold leading-snug">Events A and B are independent when</p>
        <ul className="mt-[1.1em] grid gap-[0.7em]">
          {OPTIONS.map((text, i) => (
            <li key={text} className={`flex items-center gap-[0.9em] rounded-[1.1em] border-[0.15em] px-[1.1em] py-[0.8em] ${i ? "border-line" : "border-primary bg-primary-tint font-semibold"}`}>
              <span className={`grid size-[1.8em] shrink-0 place-items-center rounded-full ${i ? "border-[0.15em] border-line-strong" : "bg-primary text-white"}`}>{!i && <CheckIcon weight="bold" className="size-[1.1em]" />}</span>
              <span className="text-[1.35em]">{text}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** Coming back: how the group stands and how the week is going. */
function GroupStanding() {
  return (
    <>
      <section className="preview-panel preview-ranking">
        <SmallCorgi />
        <p className="text-[1.75em] font-semibold leading-tight">Human Anatomy</p>
        <p className="text-ink-soft"><span className="text-[1.3em]">Group ranking</span></p>
        <ol className="mt-[1.4em] grid gap-[0.5em]">
          {RANKING.map(([name, points, color], i) => (
            <li key={name} className={`flex items-center gap-[1.1em] rounded-[1.2em] px-[1em] py-[0.95em] ${name === "You" ? "bg-primary-tint font-semibold" : ""}`}>
              <span className="w-[1.2em] font-semibold"><span className="text-[1.4em]">{i + 1}</span></span>
              <span className="w-[9.5em] truncate"><span className="text-[1.4em]">{name}</span></span>
              <span className="h-[0.9em] flex-1"><span className={`preview-bar block h-full rounded-full ${color}`} style={{ width: `${(points / 1240) * 100}%`, animationDelay: `${0.35 + i * 0.08}s` }} /></span>
              <span className="w-[4em] text-right tabular-nums"><span className="text-[1.4em]">{points.toLocaleString("en-US")}</span></span>
            </li>
          ))}
        </ol>
      </section>
      <section className="preview-panel preview-front preview-week">
        <p className="text-[1.6em] font-semibold leading-tight">4 days in a row</p>
        <ul className="mt-[1.2em] flex justify-between">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <li key={i} className="grid justify-items-center gap-[0.6em]">
              <span className={`grid size-[2.7em] place-items-center rounded-full ${i < 4 ? "bg-primary text-white" : "bg-white/60"}`}>{i < 4 && <CheckIcon weight="bold" className="size-[1.4em]" />}</span>
              <span className="text-[1.2em]">{d}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** The picture side of the sign-in pages is the product itself. Sizes are in em, so it scales as one piece. */
export default function AuthPreview({ scene }: { scene: AuthSceneName }) {
  return (
    <div aria-hidden className="preview">
      <div hidden={scene !== "door"} className="preview-set"><FilesToQuiz /></div>
      <div hidden={scene !== "den"} className="preview-set"><GroupStanding /></div>
    </div>
  );
}
