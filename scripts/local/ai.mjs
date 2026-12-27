/**
 * Stand-in for the Gemini API. It reads "**Term**: definition" lines out of the
 * notes in the prompt and builds real questions from them, so generating
 * and grading work offline without spending the free AI quota.
 */
const PDF_NOTES = `# Notes from the uploaded PDF

The local backend does not read the file. These sample notes stand in for it.

## Key terms (p. 1)
- **Hypothesis**: A testable statement about how two variables relate.
- **Independent variable**: The factor the researcher changes on purpose.
- **Dependent variable**: The outcome that is measured in the experiment.
- **Control group**: The group that does not receive the treatment.
- **Sample size**: The number of participants or observations in a study.
- **Validity**: How well a test measures what it is supposed to measure.
- **Reliability**: How consistent the results are when a test is repeated.
`;

function terms(prompt) {
  const notes = prompt.split("STUDY NOTES:").pop();
  const avoid = prompt.split("Already written")[1]?.split("STUDY NOTES:")[0] ?? "";
  const all = [...notes.matchAll(/\*\*(.+?)\*\*\s*[:\u2013-]\s*(.+)/g)].map((m) => ({ term: m[1].trim(), def: m[2].trim() }));
  const list = all.length
    ? all
    : notes.split(/(?<=[.?!])\s+/).filter((s) => s.length > 30).map((s, i) => ({ term: `Key idea ${i + 1}`, def: s.trim() }));
  return { list, avoid };
}

function question(type, t, list, i) {
  const others = list.filter((o) => o.term !== t.term);
  const explanation = `${t.term}: ${t.def}`;
  const low = t.def.replace(/\.$/, "");
  switch (type) {
    case "multiple_choice": {
      const wrong = [1, 2, 3].map((k) => others[(i + k) % Math.max(1, others.length)]?.term ?? `None of these (${k})`);
      const at = i % 4;
      const options = [...wrong.slice(0, at), t.term, ...wrong.slice(at)];
      return { type, prompt: `Which term matches this description: ${low}?`, options, correct_option: at, explanation };
    }
    case "true_false": {
      const truth = i % 2 === 0;
      const def = truth ? low : (others[i % Math.max(1, others.length)]?.def ?? low).replace(/\.$/, "");
      return { type, prompt: `${t.term} means: ${def}.`, correct_bool: truth, explanation };
    }
    case "fill_blank":
      return { type, prompt: `_____ is described as: ${low}.`, answer_text: t.term, accepted_answers: [], explanation };
    case "enumeration":
      return { type, prompt: `List 3 terms from this lesson, starting with ${t.term}.`, items: [t.term, ...others.slice(i, i + 2).map((o) => o.term)], explanation };
    case "matching":
      return { type, prompt: `Match each term to its description (set ${i + 1}).`, pairs: [t, ...others.slice(i, i + 3)].map((p) => ({ left: p.term, right: p.def })), explanation };
    case "scenario":
    case "essay":
      return { type, prompt: `Explain ${t.term} and give one example from class.`, model_answer: explanation, rubric: "Defines the term and gives a fitting example.", explanation };
    default:
      return { type: "identification", prompt: `Name the term: ${low}.`, answer_text: t.term, accepted_answers: [], explanation };
  }
}

const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim();

/** How many letters differ, so a small spelling mistake still counts, as it does with the real AI. */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const close = (a, b) => !!a && !!b && distance(a, b) <= Math.floor(b.length / 6);

function grade(type, max, body) {
  const said = body.match(/^Student answer: ([\s\S]*)$/m)?.[1] ?? "";
  if (type === "identification" || type === "fill_blank") {
    const [, main = "", more = ""] = body.match(/^Correct answer: (.*) \(also accept: (.*)\)$/m) ?? [];
    const right = [main, ...more.split(" | ")].some((a) => close(plain(said), plain(a)));
    return right ? { points: max, feedback: `Correct. Check the spelling: ${main}.` } : { points: 0, feedback: `Not this time. The answer is ${main}.` };
  }
  if (type === "enumeration") {
    const left = (body.match(/1 point each\): (.*)$/m)?.[1] ?? "").split(" | ");
    let points = 0;
    for (const line of said.split("\n").map((l) => plain(l.replace(/^\d+\.\s*/, "")))) {
      const at = left.findIndex((item) => close(line, plain(item)));
      if (at >= 0) points += left.splice(at, 1).length;
    }
    return { points: Math.min(max, points), feedback: left.length ? `Still missing: ${left.join(", ")}.` : "You named them all." };
  }
  return { points: Math.round(max * 0.6), feedback: "Right idea. Add the exact definition from the notes to get full marks." };
}

export function answer(request) {
  const parts = request.contents?.flatMap((c) => c.parts ?? []) ?? [];
  const prompt = parts.map((p) => p.text ?? "").join("\n");
  const schema = request.generationConfig?.responseJsonSchema ?? request.generationConfig?.responseSchema;
  if (!schema) return PDF_NOTES;
  const props = schema.properties ?? {};

  if (props.limits_content) return JSON.stringify({ limits_content: false, keep: [], reason: "Style only." });

  if (props.results) {
    const blocks = [...prompt.matchAll(/### id=([0-9a-f-]{36})\s+type=(\w+)\s+max_points=([\d.]+)([\s\S]*?)(?=\n### id=|$)/g)];
    return JSON.stringify({ results: blocks.map(([, id, type, max, body]) => ({ id, ...grade(type, Number(max), body) })) });
  }

  const { list, avoid } = terms(prompt);
  const n = Number(prompt.match(/exactly (\d+)/)?.[1] ?? 5);
  if (props.cards) {
    const fresh = list.filter((t) => !avoid.includes(t.term));
    const cards = fresh.slice(0, n).map((t) => ({ front: t.term, back: t.def }));
    for (let i = 0; cards.length < n && i < fresh.length; i++) cards.push({ front: `Which term means: ${fresh[i].def}`, back: fresh[i].term });
    return JSON.stringify({ cards });
  }

  const mix = [...(prompt.match(/mix of types: (.+)\.$/m)?.[1] ?? "").matchAll(/(\d+) (\w+)/g)].flatMap((m) => Array(Number(m[1])).fill(m[2]));
  const start = (avoid.match(/^- /gm) ?? []).length;
  return JSON.stringify({ questions: mix.map((type, i) => question(type, list[(start + i) % list.length], list, start + i)) });
}
