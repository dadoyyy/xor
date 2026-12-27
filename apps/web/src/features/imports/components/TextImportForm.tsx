"use client";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { CheckCircleIcon, CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { flashcardPrompt, parseStructuredImportText, quizPrompt, type PromptLevel, type PromptQuestion, type TextImportParseResult } from "@xor/shared-utils";
import { CheckRow, ChipGroup } from "@/components/ui/MaterialPicker";
import { useNav } from "@/hooks/useNav";
import { importText } from "../services/importService";

type Kind = "flashcards" | "quiz";
const LEVELS: { id: PromptLevel; label: string }[] = [{ id: "easy", label: "Easy" }, { id: "medium", label: "Medium" }, { id: "hard", label: "Hard" }];
const TYPES: { id: PromptQuestion; label: string }[] = [{ id: "multiple_choice", label: "Multiple choice" }, { id: "identification", label: "Identification" }, { id: "true_false", label: "True or false" }];
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Copy our prompt into any AI, paste its answer back, check it, save it. */
export default function TextImportForm({ kind, subjectId }: { kind: Kind; subjectId: string }) {
  const { go, pending } = useNav();
  const isQuiz = kind === "quiz";
  const thing = isQuiz ? "question" : "card";

  const [amount, setAmount] = useState(isQuiz ? 15 : 20);
  const [level, setLevel] = useState<PromptLevel>("medium");
  const [types, setTypes] = useState(TYPES.map((t) => t.id));
  // At least one type stays on, so the prompt always makes sense.
  const toggleType = (id: PromptQuestion) => setTypes(types.includes(id) ? (types.length > 1 ? types.filter((t) => t !== id) : types) : [...types, id]);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const promptBox = useRef<HTMLPreElement>(null);

  const [text, setText] = useState("");
  const [name, setName] = useState<string | null>(null);
  const [timed, setTimed] = useState(false);
  const [minutes, setMinutes] = useState(20);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prompt = isQuiz ? quizPrompt({ count: amount, level, types }) : flashcardPrompt({ count: amount, level });
  const later = useDeferredValue(text);
  const result = useMemo(() => (later.trim() ? parseStructuredImportText(later, { target: kind }) : null), [later, kind]);
  const found = result?.items.length ?? 0;
  const busy = saving || pending;

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Copying is blocked: open the prompt and select it, ready for Ctrl+C.
      setOpen(true);
      requestAnimationFrame(() => promptBox.current && window.getSelection()?.selectAllChildren(promptBox.current));
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { id } = await importText(subjectId, {
        target: kind,
        text,
        title: (name ?? result?.title ?? "").trim() || undefined,
        difficulty: level,
        timeLimitMinutes: isQuiz && timed ? minutes : null,
        skipErrors: true,
      });
      go(`/subjects/${subjectId}/${isQuiz ? "quizzes" : "flashcards"}/${id}`, { refresh: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "It couldn't be saved. Try again.");
    }
    setSaving(false);
  }

  return (
    <form onSubmit={save} className="mt-7">
      <div className="grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-2">
        <section className="min-w-0" aria-labelledby={`${kind}-step-1`}>
          <Step n={1} id={`${kind}-step-1`} title="Copy our prompt">Paste it into ChatGPT, Gemini, Claude or any AI, then add your notes or file.</Step>
          <div className="mt-6 grid gap-6">
            {isQuiz && (
              <fieldset>
                <legend className="label">Question types</legend>
                <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  {TYPES.map((t) => <CheckRow key={t.id} on={types.includes(t.id)} onClick={() => toggleType(t.id)} compact>{t.label}</CheckRow>)}
                </div>
              </fieldset>
            )}
            <div>
              <label className="label" htmlFor={`${kind}-amount`}>How many {thing}s</label>
              <div className="flex items-center gap-4">
                <input id={`${kind}-amount`} type="range" min={5} max={50} step={5} value={amount} onChange={(e) => setAmount(+e.target.value)} className="h-11 min-w-0 flex-1 accent-[var(--primary)]" />
                <output htmlFor={`${kind}-amount`} className="tnum w-12 text-right font-display text-3xl font-bold">{amount}</output>
              </div>
            </div>
            <ChipGroup label="Level" value={level} onChange={setLevel} options={isQuiz ? [...LEVELS, { id: "mixed", label: "Mixed" }] : LEVELS} />
            <div className="prompt-box" data-open={open || undefined}>
              <pre ref={promptBox} id={`${kind}-prompt`} tabIndex={open ? 0 : -1} aria-label="The prompt">{prompt}</pre>
              <button type="button" className="btn btn-soft btn-sm" aria-expanded={open} aria-controls={`${kind}-prompt`} onClick={() => setOpen(!open)}>{open ? "Show less" : "Read the whole prompt"}</button>
            </div>
            <button type="button" onClick={copy} className={`btn btn-lg w-full ${found ? "btn-soft" : "btn-primary"}`}>
              {copied ? <CheckIcon size={20} weight="bold" className="pop" aria-hidden /> : <CopyIcon size={20} weight="bold" aria-hidden />}
              <span aria-live="polite">{copied ? "Copied" : "Copy prompt"}</span>
            </button>
          </div>
        </section>

        <section className="min-w-0" aria-labelledby={`${kind}-step-2`}>
          <Step n={2} id={`${kind}-step-2`} title="Paste the answer">Copy everything the AI wrote and paste it here. You&apos;ll see each {thing} before you save.</Step>
          <div className="mt-6 grid gap-6">
            <div>
              <label className="label" htmlFor={`${kind}-text`}>Text from the AI</label>
              <textarea
                id={`${kind}-text`}
                className={`input resize-y font-mono !text-[0.9375rem] leading-relaxed ${found ? "min-h-40" : "min-h-72"}`}
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={isQuiz ? "[MCQ] Which organelle makes most ATP?\nA) Ribosome\nB) Mitochondrion\nANSWER: B\n\n[ID] It splits glucose into pyruvate.\nANSWER: Glycolysis\n\n[TF] ATP carries energy.\nANSWER: True" : "Q: Where does glycolysis happen?\nA: In the cytosol.\n\nQ: What does ATP do?\nA: It carries energy."}
                aria-describedby={`${kind}-text-help`}
              />
              <p id={`${kind}-text-help`} className="hint mt-2">Wrote your own? Use the same format. Up to 100 {thing}s.</p>
            </div>
            <div aria-live="polite" className="grid gap-5 empty:hidden">{result && <Found result={result} thing={thing} />}</div>
            {found > 0 && (
              <div className="fade-in grid gap-5">
                <div>
                  <label className="label" htmlFor={`${kind}-name`}>{isQuiz ? "Quiz" : "Deck"} name</label>
                  <input id={`${kind}-name`} className="input" maxLength={80} value={name ?? result?.title ?? ""} onChange={(e) => setName(e.target.value)} placeholder={isQuiz ? "Midterm review" : "Chapter 4 terms"} />
                </div>
                {isQuiz && (
                  <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
                    <label className="flex min-h-11 items-center gap-3 font-semibold">
                      <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} className="size-5 accent-[var(--primary)]" /> Set a time limit
                    </label>
                    {timed && (
                      <span className="fade-in flex items-center gap-2.5">
                        <input type="number" min={1} max={240} className="input tnum !w-24" value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(240, +e.target.value || 1)))} aria-label="Minutes" /> minutes
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {error && <p role="alert" className="notice notice-error mt-6">{error}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button className="btn btn-primary btn-lg max-sm:w-full" disabled={!found || busy || later !== text}>
          {busy && <span className="spinner" aria-hidden />} {found ? `Save ${count(found, thing)}` : `Save ${isQuiz ? "quiz" : "deck"}`}
        </button>
        {!found && <p className="text-ink-soft">Paste the text first.</p>}
      </div>
    </form>
  );
}

function Step({ n, id, title, children }: { n: number; id: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3.5">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-sun font-display text-lg font-bold">{n}</span>
      <div className="min-w-0">
        <h3 id={id} className="text-xl leading-10">{title}</h3>
        <p className="text-ink-soft">{children}</p>
      </div>
    </div>
  );
}

function Found({ result, thing }: { result: TextImportParseResult; thing: string }) {
  const { items, errors, ignored, summary } = result;
  const tooBig = errors.length === 1 && !items.length && !errors[0]!.snippet;
  if (!items.length)
    return (
      <div className="notice notice-warn block">
        <p className="font-semibold">No {thing}s found in this text</p>
        <p className="mt-0.5">{tooBig ? errors[0]!.message : "If these are your notes, copy the prompt and paste both into an AI. Then paste its answer here."}</p>
        {!tooBig && errors[0] && <p className="mt-2">Line {errors[0].line}: {errors[0].message}</p>}
      </div>
    );
  const kinds = [[summary.mcqCount, "multiple choice"], [summary.identificationCount, "identification"], [summary.trueFalseCount, "true or false"], [summary.fillBlankCount, "fill in the blank"]] as const;
  return (
    <>
      <div className="fade-in">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-1 flex items-center gap-2 text-lg font-semibold"><CheckCircleIcon size={24} weight="fill" className="text-primary" aria-hidden /> {count(items.length, thing)} ready</p>
          {kinds.filter(([n]) => n > 0).map(([n, label]) => <span key={label} className="chip chip-primary">{n} {label}</span>)}
        </div>
        <ol className="import-list" tabIndex={0} aria-label={`${count(items.length, thing)} found`}>
          {items.map((item) => (
            <li key={item.lineNumber}>
              <p className="font-semibold">{item.kind === "flashcard" ? item.front : item.prompt}</p>
              {item.kind === "quiz_question" && item.choices && "options" in item.choices ? (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {item.choices.options.map((o, i) => {
                    const right = "index" in item.answerKey && item.answerKey.index === i;
                    return <li key={i} className={`chip ${right ? "chip-sun" : ""}`}>{right && <CheckIcon size={14} weight="bold" aria-label="Right answer:" />}{o}</li>;
                  })}
                </ul>
              ) : (
                <p className="mt-0.5 whitespace-pre-line text-ink-soft">{item.kind === "flashcard" ? item.back : item.displayAnswerText}</p>
              )}
            </li>
          ))}
        </ol>
      </div>
      {errors.length > 0 && (
        <div className="notice notice-warn block">
          <p className="font-semibold">{errors.length === 1 ? "1 part needs a fix" : `${errors.length} parts need a fix`}</p>
          <p className="mt-0.5">Change {errors.length === 1 ? "it" : "them"} in the box above, or save without {errors.length === 1 ? "it" : "them"}.</p>
          <ul className="mt-2 grid gap-1.5">
            {errors.slice(0, 5).map((e, i) => <li key={i} className="[overflow-wrap:anywhere]"><strong className="font-semibold">Line {e.line}:</strong> {e.message}{e.snippet && <span className="block opacity-80">{e.snippet}</span>}</li>)}
          </ul>
          {errors.length > 5 && <p className="mt-2">And {errors.length - 5} more.</p>}
        </div>
      )}
      {ignored.length > 0 && <p className="hint -mt-2">Left out {count(ignored.length, "line")} that {ignored.length === 1 ? `isn't a ${thing}` : `aren't ${thing}s`}, like &ldquo;{ignored[0]!.text.slice(0, 60)}&rdquo;.</p>}
    </>
  );
}
