"use client";

const MAX = 600;
const EXAMPLES = ["Leave out the Tools section", "Only cover chapters 2 and 3", "Focus on definitions and key terms"];

/** "Tell the AI what to include or leave out" box with tap-to-add examples. */
export default function InstructionsField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const add = (text: string) => {
    const next = value.trim() ? `${value.trim().replace(/[.]?$/, ".")} ${text}.` : `${text}.`;
    onChange(next.slice(0, MAX));
  };

  return (
    <div>
      <label className="label" htmlFor="instructions">What to include or skip <span className="font-medium text-ink-soft">(optional)</span></label>
      <textarea id="instructions" className="input min-h-28" maxLength={MAX} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Skip the history intro. Use real-life cases." aria-describedby="instructions-help" />
      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => <button key={ex} type="button" className="btn btn-soft btn-sm" onClick={() => add(ex)}>{ex}</button>)}
      </div>
      <p id="instructions-help" className="hint mt-2">Your files are checked first, and only the parts you allow are used. {value.length > MAX - 100 && `${MAX - value.length} characters left.`}</p>
    </div>
  );
}
