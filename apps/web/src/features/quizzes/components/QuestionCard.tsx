"use client";
import { memo } from "react";
import { CheckIcon, XIcon } from "@phosphor-icons/react";
import Select from "@/components/ui/Select";
import { hasAnswer, isOpenQuestion } from "@/utils/gradeAnswer";
import { qtypeLabel, type AnswerKey, type Response } from "@/utils/questions";
import { showKey, showResponse } from "../utils";
import type { Resp, Reveal, TakeQuestion } from "../types";

const LETTERS = "ABCDEFGHIJ";
type Mark = "right" | "wrong" | "missed" | "rest" | "waiting" | undefined;

type Props = {
  q: TakeQuestion;
  number: number;
  reveal?: Reveal;
  /** The answer on its way to the server. */
  checking?: Response;
  draft?: Response;
  /** Practice, with "Show answers" on. */
  shownKey?: { answer: AnswerKey; explanation: string | null };
  onDraft: (id: string, r: Response) => void;
  onGive: (q: TakeQuestion, r: Response) => void;
};

export default memo(function QuestionCard({ q, number, reveal, checking, draft, shownKey, onDraft, onGive }: Props) {
  const key = reveal?.key ?? shownKey?.answer;
  const why = reveal ? reveal.explanation : shownKey?.explanation;
  const partly = !!reveal && !reveal.right && reveal.points > 0;
  const choice = q.qtype === "multiple_choice" || q.qtype === "true_false";
  return (
    <li data-question={q.id} tabIndex={-1} className="quiz-question" aria-labelledby={`q-${q.id}`}>
      <p className="text-[0.9375rem] font-medium text-ink-soft">
        <span className="font-semibold text-primary">Question {number}</span> · {qtypeLabel(q.qtype)}{Number(q.points) !== 1 && `, ${q.points} points`}
      </p>
      <h2 id={`q-${q.id}`} className="mt-1.5 whitespace-pre-line text-[1.25rem] font-semibold leading-snug [overflow-wrap:anywhere] sm:text-[1.375rem]">{q.prompt}</h2>
      <div className="mt-4">
        {choice ? <Choices q={q} given={reveal?.response ?? checking} answer={key} waiting={!!checking} onGive={onGive} /> : <Written q={q} reveal={reveal} checking={checking} draft={draft} onDraft={onDraft} onGive={onGive} />}
      </div>
      <div aria-live="polite">
        {(reveal || key) && (
          <div className="fade-in">
            {reveal && <p className="sr-only">{reveal.right ? "Right." : partly ? "Partly right." : "Wrong."}</p>}
            {key && (!choice && (!reveal || !reveal.right)) && (
              <p className="mt-3 whitespace-pre-line [overflow-wrap:anywhere]"><span className="text-ink-soft">{isOpenQuestion(q.qtype) ? "Model answer:" : "Right answer:"}</span> <strong className="font-semibold">{showKey(q.qtype, q.choices, key)}</strong></p>
            )}
            {why && <p className="mt-3 text-ink-soft"><span className="font-semibold text-ink">Why:</span> {why}</p>}
            {reveal && !reveal.right && !reveal.final && <p className="hint mt-2">Meant the same thing? Typed answers get a second look when you finish.</p>}
          </div>
        )}
      </div>
    </li>
  );
});

function Choices({ q, given, answer, waiting, onGive }: { q: TakeQuestion; given?: Response | null; answer?: AnswerKey; waiting: boolean; onGive: Props["onGive"] }) {
  const tf = q.qtype === "true_false";
  const options = tf ? ["True", "False"] : (q.choices?.options ?? []);
  const picked = !given ? -1 : "index" in given ? (given.index ?? -1) : "value" in given ? (given.value ? 0 : 1) : -1;
  const right = !answer ? -1 : "index" in answer ? answer.index : "value" in answer ? (answer.value ? 0 : 1) : -1;
  const locked = given != null || waiting;
  const mark = (k: number): Mark => {
    if (waiting) return k === picked ? "waiting" : undefined;
    if (right < 0) return undefined;
    if (k === right) return picked >= 0 && picked !== right ? "missed" : "right";
    return k === picked ? "wrong" : "rest";
  };
  const sideBySide = tf || options.every((o) => o.length <= 26);
  return (
    <div className={`grid gap-2.5 ${tf ? "grid-cols-2" : sideBySide ? "sm:grid-cols-2" : ""}`} role="group" aria-label="Choices">
      {options.map((o, k) => {
        const m = mark(k);
        const note = m === "wrong" ? "Your answer" : m === "missed" ? "Right answer" : m === "right" ? (picked === k ? "Correct" : "Right answer") : null;
        return (
          <button key={k} type="button" data-sfx="none" data-mark={m} aria-pressed={k === picked} disabled={locked} onClick={() => onGive(q, tf ? { value: k === 0 } : { index: k })} className="quiz-option">
            <span className="quiz-letter" aria-hidden>
              {m === "wrong" ? <XIcon size={18} weight="bold" className="pop" /> : m === "right" || m === "missed" ? <CheckIcon size={18} weight="bold" className="pop" /> : tf ? "TF"[k] : LETTERS[k]}
            </span>
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{o}</span>
            {note && <span className={`quiz-note ${sideBySide ? "max-lg:sr-only" : "max-sm:sr-only"}`}>{note}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Every question that is typed or put together, then checked with a button (or Enter). */
function Written({ q, reveal, checking, draft, onDraft, onGive }: Pick<Props, "q" | "reveal" | "checking" | "draft" | "onDraft" | "onGive">) {
  const open = isOpenQuestion(q.qtype);
  const value = reveal?.response ?? checking ?? draft;
  if (reveal)
    return (
      <p className="quiz-given" data-mark={reveal.right ? "right" : reveal.points > 0 ? "partly" : "wrong"}>
        <span className="quiz-letter" aria-hidden>{reveal.right ? <CheckIcon size={18} weight="bold" className="pop" /> : <XIcon size={18} weight="bold" className="pop" />}</span>
        <span className="min-w-0 flex-1 whitespace-pre-line [overflow-wrap:anywhere]">{showResponse(q.qtype, q.choices, reveal.response as Resp)}</span>
        <span className="quiz-note max-sm:sr-only">{reveal.right ? "Correct" : reveal.points > 0 ? `${reveal.points} of ${q.points}` : "Your answer"}</span>
      </p>
    );
  const button = !open && (
    <button className="btn btn-soft shrink-0" disabled={!hasAnswer(value) || !!checking}>Check</button>
  );
  const single = q.qtype === "identification" || q.qtype === "fill_blank";
  return (
    <form
      className={single ? "flex items-center gap-2.5" : "grid gap-4"}
      onSubmit={(e) => {
        e.preventDefault();
        if (!open && value && !checking) onGive(q, value);
      }}
    >
      <Fields q={q} value={value ?? undefined} onChange={(r) => onDraft(q.id, r)} />
      {button && (single ? button : <div>{button}</div>)}
    </form>
  );
}

function Fields({ q, value, onChange }: { q: TakeQuestion; value: Response | undefined; onChange: (r: Response) => void }) {
  const text = value && "text" in value ? value.text : "";
  switch (q.qtype) {
    case "identification":
    case "fill_blank":
      return <input className="input min-w-0 flex-1 !bg-surface text-lg" placeholder="Type your answer" value={text} maxLength={500} onChange={(e) => onChange({ text: e.target.value })} aria-labelledby={`q-${q.id}`} autoComplete="off" />;
    case "enumeration": {
      const n = q.choices?.count ?? 3;
      const items = value && "items" in value ? value.items : [];
      return (
        <ol className="grid gap-2.5">
          {Array.from({ length: n }).map((_, k) => (
            <li key={k} className="flex items-center gap-3">
              <span className="quiz-letter" aria-hidden>{k + 1}</span>
              <input
                className="input !bg-surface"
                value={items[k] ?? ""}
                maxLength={300}
                aria-label={`Item ${k + 1}`}
                autoComplete="off"
                onChange={(e) => onChange({ items: Array.from({ length: n }, (_, j) => (j === k ? e.target.value : (items[j] ?? ""))) })}
              />
            </li>
          ))}
        </ol>
      );
    }
    case "matching": {
      const left = q.choices?.left ?? [];
      const right = q.choices?.right ?? [];
      const pairs = value && "pairs" in value ? value.pairs : [];
      return (
        <div className="grid gap-4">
          <ul className="grid gap-1.5 rounded-2xl bg-sun-tint p-4 font-semibold">
            {right.map((r, k) => <li key={k} className="flex gap-2"><span className="font-bold text-primary-deep">{LETTERS[k]}.</span> {r}</li>)}
          </ul>
          {left.map((l, k) => (
            <div key={k} className="flex items-center gap-3 rounded-[1.625rem] bg-surface p-2 pl-5">
              <span className="min-w-0 flex-1 font-semibold">{l}</span>
              <Select
                label={`Match for ${l}`}
                className="!w-24 shrink-0 font-bold"
                align="end"
                placeholder="Pick"
                value={pairs[k] == null ? "" : String(pairs[k])}
                onChange={(pick) => onChange({ pairs: Array.from({ length: left.length }, (_, j) => (j === k ? (pick === "" ? null : Number(pick)) : (pairs[j] ?? null))) })}
                options={[...(pairs[k] == null ? [] : [{ value: "", label: "Clear" }]), ...right.map((_, j) => ({ value: String(j), label: LETTERS[j]! }))]}
              />
            </div>
          ))}
        </div>
      );
    }
    default:
      return (
        <div>
          <textarea className="input min-h-44 !bg-surface leading-relaxed" placeholder="Write your answer" value={text} onChange={(e) => onChange({ text: e.target.value })} maxLength={6000} aria-labelledby={`q-${q.id}`} />
          <p className="hint mt-2">Graded by AI when you finish. Partial credit is possible.</p>
        </div>
      );
  }
}
