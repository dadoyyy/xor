/**
 * Sample data for the local backend: one block of college students sharing
 * five subjects. Dates are relative to today so the calendar is never empty.
 *
 * Sign in locally with DEMO.email and DEMO.password. They exist only in memory.
 */
export const DEMO = { email: "mika@xor.test", password: "study-group-26" };

const TZ = "Asia/Manila";
const PEOPLE = ["mika_reyes", "paolo_dg", "janine_s", "enzo_tan", "aira_mendoza", "kobe_v", "trisha_lim", "migs_ocampo"];

const NOTES = {
  stacks: `## Linear structures (p. 2)
- **Stack**: A list where the last item added is the first one removed.
- **Queue**: A list where the first item added is the first one removed.
- **Linked list**: A chain of nodes where each node points to the next one.
- **Deque**: A queue that allows adding and removing at both ends.

## Cost of operations (p. 9)
- **Push**: Adds an item to the top of a stack in constant time.
- **Enqueue**: Adds an item to the back of a queue in constant time.
- **Big O notation**: A way to describe how running time grows with input size.
- **Underflow**: The error raised when removing from an empty structure.`,
  trees: `## Trees (p. 1)
- **Binary search tree**: A tree where left children are smaller and right children are larger than the parent.
- **Root**: The only node in a tree that has no parent.
- **Leaf**: A node that has no children.
- **Height**: The number of edges on the longest path from the root to a leaf.
- **In-order traversal**: Visits left subtree, node, then right subtree, giving sorted order.
- **Balanced tree**: A tree whose subtrees differ in height by at most one.`,
  heart: `## Heart structure (p. 3)
- **Left ventricle**: The chamber that pumps oxygen-rich blood to the whole body.
- **Right atrium**: The chamber that receives oxygen-poor blood from the body.
- **Mitral valve**: The valve between the left atrium and the left ventricle.
- **Aorta**: The largest artery, carrying blood away from the left ventricle.
- **Sinoatrial node**: The natural pacemaker that starts each heartbeat.
- **Diastole**: The phase when the heart muscle relaxes and fills with blood.
- **Systole**: The phase when the heart muscle contracts and pumps blood out.`,
  bones: `## Skeletal system (p. 1)
- **Axial skeleton**: The skull, spine and rib cage, made of 80 bones.
- **Appendicular skeleton**: The limbs and the girdles that attach them.
- **Osteoblast**: A cell that builds new bone tissue.
- **Osteoclast**: A cell that breaks down bone tissue.
- **Periosteum**: The tough membrane covering the outside of a bone.`,
  stats: `## Describing data (p. 4)
- **Mean**: The sum of all values divided by how many there are.
- **Median**: The middle value when data is arranged in order.
- **Standard deviation**: The typical distance of values from the mean.
- **Z-score**: How many standard deviations a value is from the mean.
- **Normal distribution**: A symmetric bell-shaped distribution around the mean.
- **P-value**: The chance of seeing results this extreme if the null hypothesis is true.`,
  history: `## Reform and revolution (p. 11)
- **Propaganda Movement**: A campaign by Filipinos in Europe that asked Spain for reforms.
- **La Solidaridad**: The newspaper of the Propaganda Movement, first published in 1889.
- **Katipunan**: The secret society founded in 1892 to win independence from Spain.
- **Noli Me Tangere**: Rizal's first novel, published in Berlin in 1887.
- **Pact of Biak-na-Bato**: The 1897 truce between Spanish forces and the revolutionaries.`,
  psych: `## Learning and memory (p. 6)
- **Classical conditioning**: Learning to link a neutral signal with something that already triggers a response.
- **Operant conditioning**: Learning from rewards and punishments.
- **Working memory**: The small amount of information held in mind while using it.
- **Spacing effect**: The finding that study spread over days is remembered longer than cramming.
- **Retrieval practice**: Strengthening memory by recalling it instead of rereading it.`,
};

const SUBJECTS = [
  { name: "Data Structures and Algorithms", desc: "CS 201, Section B. Midterm covers stacks to trees.", owner: 0, cover: "corgi-coding", pinned: true, members: [[1, "editor"], [2, "editor"], [3, "viewer"], [4, "viewer"], [5, "viewer"], [6, "viewer"], [7, "viewer"]], files: [["Lecture 4 - Stacks and Queues", "stacks", 18, 0], ["Lecture 6 - Binary Search Trees", "trees", 24, 1]] },
  { name: "Anatomy and Physiology", desc: "Lab practical every other Friday.", owner: 2, role: "editor", cover: "corgi-science", pinned: true, members: [[4, "editor"], [6, "viewer"], [7, "viewer"]], files: [["Module 3 - The Heart", "heart", 31, 2], ["Module 1 - Skeletal System", "bones", 27, 4]] },
  { name: "Probability and Statistics", desc: null, owner: 0, cover: "corgi-math", members: [[3, "editor"], [5, "viewer"]], files: [["Week 5 - Describing Data", "stats", 12, 0]] },
  { name: "Readings in Philippine History", desc: "Reaction papers and long quizzes.", owner: 1, role: "viewer", cover: "corgi-history", members: [[2, "viewer"], [6, "editor"], [7, "viewer"]], files: [["Unit 2 - Reform and Revolution", "history", 22, 6]] },
  { name: "General Psychology", desc: "Group report in Week 14.", owner: 4, role: "viewer", cover: "corgi-team", members: [[1, "viewer"], [3, "viewer"]], files: [["Chapter 7 - Learning and Memory", "psych", 40, 4]] },
];

const termsOf = (notes) => [...notes.matchAll(/- \*\*(.+?)\*\*: (.+)/g)].map((m) => ({ term: m[1], def: m[2] }));

// Small seeded generator, so every start produces the same data.
let state = 7;
const rand = () => ((state = (state * 1103515245 + 12345) % 2147483648) / 2147483648);
const daysAgo = (n, hour = 11) => {
  const d = new Date(Date.now() - n * 86400000);
  d.setUTCHours(hour, Math.floor(rand() * 59), 0, 0);
  return new Date(Math.min(d.getTime(), Date.now() - 60000)).toISOString();
};
const localDate = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(Date.now() + n * 86400000));

function buildQuestions(terms) {
  return terms.map((t, i) => {
    const others = terms.filter((o) => o !== t);
    const low = t.def.replace(/\.$/, "");
    const explanation = `${t.term}: ${t.def}`;
    if (i % 4 === 1) return { qtype: "true_false", prompt: `${t.term} is described as: ${low}.`, choices: null, answer: { value: true }, explanation };
    if (i % 4 === 2) return { qtype: "identification", prompt: `Name the term: ${low}.`, choices: null, answer: { text: t.term, accepted: [t.term] }, explanation };
    const at = (i * 3) % 4;
    const wrong = others.slice(0, 3).map((o) => o.term);
    return { qtype: "multiple_choice", prompt: `Which term fits this description: ${low}?`, choices: { options: [...wrong.slice(0, at), t.term, ...wrong.slice(at)] }, answer: { index: at }, explanation };
  });
}

export async function seed(db, { hashPassword }) {
  const one = async (sql, args) => (await db.query(sql, args)).rows[0];

  const ids = [];
  for (const [i, name] of PEOPLE.entries()) {
    const email = i === 0 ? DEMO.email : `${name}@xor.test`;
    const u = await one("insert into auth.users (email, password_hash) values ($1, $2) returning id", [email, hashPassword(DEMO.password)]);
    await db.query("update public.profiles set username = $2, timezone = $3 where id = $1", [u.id, name, TZ]);
    ids.push(u.id);
  }

  const activity = new Map(); // `${person}:${daysAgo}` -> counters
  const bump = (person, ago, key, n = 1) => {
    const k = `${person}:${ago}`;
    const row = activity.get(k) ?? { quizzes: 0, cards: 0, files: 0 };
    row[key] += n;
    activity.set(k, row);
  };

  const subjectIds = [];
  for (const [si, s] of SUBJECTS.entries()) {
    const key = `XOR-${["DSA7", "HRT3", "PRB5", "RPH2", "PSY9"][si]}-${["K4MB", "9WQX", "T6NC", "E8JV", "D2RL"][si]}`;
    const { id } = await one(
      "insert into public.subjects (name, description, owner_id, share_key, cover, created_at) values ($1,$2,$3,$4,$5,$6) returning id",
      [s.name, s.desc, ids[s.owner], key, s.cover, daysAgo(80 - si * 6)],
    );
    subjectIds.push(id);
    const people = [[s.owner, "owner"], ...(s.owner === 0 ? [] : [[0, s.role]]), ...s.members];
    for (const [j, [p, role]] of people.entries()) {
      await db.query("insert into public.library_entries (subject_id, user_id, role, pinned, added_at) values ($1,$2,$3,$4,$5)", [id, ids[p], role, p === 0 && !!s.pinned, daysAgo(78 - si * 6 - j)]);
    }

    for (const [fi, [title, noteKey, pages, by]] of s.files.entries()) {
      const ago = 30 - si * 4 - fi * 9;
      const mat = await one(
        "insert into public.materials (subject_id, uploaded_by, title, status, content, page_count, file_size, created_at) values ($1,$2,$3,'ready',$4,$5,$6,$7) returning id",
        [id, ids[by], title, `# ${title}\n\n${NOTES[noteKey]}`, pages, pages * 91000, daysAgo(ago)],
      );
      bump(by, ago, "files");
      const terms = termsOf(NOTES[noteKey]);

      const deck = await one(
        "insert into public.decks (subject_id, created_by, title, difficulty, material_ids, created_at) values ($1,$2,$3,$4,$5,$6) returning id",
        [id, ids[by], `${title.split(" - ")[1]} terms`, fi ? "medium" : "easy", [mat.id], daysAgo(ago - 1)],
      );
      for (const [i, t] of terms.entries()) {
        await db.query("insert into public.cards (deck_id, position, front, back) values ($1,$2,$3,$4)", [deck.id, i, t.term, t.def]);
      }

      const questions = buildQuestions(terms);
      const quiz = await one(
        "insert into public.quizzes (subject_id, created_by, title, material_ids, question_types, difficulty, question_count, time_limit_minutes, max_score, created_at) values ($1,$2,$3,$4,$5,$6,$7::int,$8,$7::int,$9) returning id",
        [id, ids[by], `${title.split(" - ")[1]} practice`, [mat.id], ["multiple_choice", "true_false", "identification"], fi ? "medium" : "mixed", questions.length, fi ? 15 : null, daysAgo(ago - 1)],
      );
      const qids = [];
      for (const [i, q] of questions.entries()) {
        const row = await one("insert into public.quiz_questions (quiz_id, position, qtype, prompt, choices) values ($1,$2,$3,$4,$5) returning id", [quiz.id, i, q.qtype, q.prompt, q.choices]);
        await db.query("insert into public.quiz_answer_keys values ($1,$2,$3)", [row.id, q.answer, q.explanation]);
        qids.push(row.id);
      }

      // The demo student leaves two quizzes untaken, so "Start" states are visible.
      const skip = (si === 0 && fi === 1) || si === 4;
      for (const [p] of people) {
        if (p === 0 && skip) continue;
        const when = Math.max(0, ago - 2 - Math.floor(rand() * 9));
        const right = questions.map(() => rand() < 0.62 + ((p * 5) % 7) / 20);
        const score = right.filter(Boolean).length;
        const at = await one(
          "insert into public.attempts (quiz_id, subject_id, user_id, epoch, counts, status, started_at, submitted_at, score, max_score) values ($1,$2,$3,1,true,'graded',$4,$4,$5,$6) returning id",
          [quiz.id, id, ids[p], daysAgo(when), score, questions.length],
        );
        for (const [i, ok] of right.entries()) {
          const a = questions[i].answer;
          const response = "index" in a ? { index: ok ? a.index : (a.index + 1) % 4 } : "value" in a ? { value: ok ? a.value : !a.value } : { text: ok ? a.text : "not sure" };
          await db.query("insert into public.attempt_answers values ($1,$2,$3,$4,$5,$6)", [at.id, qids[i], response, ok, ok ? 1 : 0, questions[i].explanation]);
        }
        bump(p, when, "quizzes");
      }
    }
  }

  // Card reviews: a nine-day run for the demo student, uneven history for everyone.
  for (let ago = 1; ago < 120; ago++) {
    if (ago <= 9 || rand() < 0.5) bump(0, ago, "cards", 5 + Math.floor(rand() * 22));
    for (let p = 1; p < PEOPLE.length; p++) if (rand() < 0.28) bump(p, ago, "cards", 5 + Math.floor(rand() * 15));
  }
  for (const [k, v] of activity) {
    const [p, ago] = k.split(":").map(Number);
    await db.query(
      "insert into public.activity_days (user_id, activity_date, quizzes_completed, cards_reviewed, materials_added, points_earned) values ($1,$2,$3,$4,$5,$6)",
      [ids[p], localDate(-ago), v.quizzes, v.cards, v.files, v.quizzes * 6],
    );
  }
  for (const id of ids) await db.query("select public.recompute_user_streak($1)", [id]);

  const events = [
    [0, "Programming exercise 5", "assignment", "high", 1, "23:59", "todo", "Implement a queue using two stacks."],
    [1, "Heart lab practical", "exam", "high", 3, "09:30", "todo", "Room 304. Bring the lab gown."],
    [2, "Problem set 4", "assignment", "medium", 5, "17:00", "in_progress", null],
    [4, "Psychology group report", "project", "medium", 9, "13:00", "in_progress", "Slides 6 to 10 are mine."],
    [3, "Reaction paper on Noli Me Tangere", "assignment", "low", 12, null, "todo", null],
    [0, "Midterm exam", "exam", "high", 16, "10:00", "todo", "Stacks, queues, linked lists and trees."],
    [2, "Quiz on z-scores", "exam", "medium", -4, "08:00", "done", null],
    [1, "Label the skull diagram", "assignment", "low", -2, null, "done", null],
    [3, "Read Chapter 4", "backlog", "low", null, null, "todo", null],
    [null, "Return library books", "backlog", "low", null, null, "todo", null],
  ];
  for (const [s, title, type, priority, inDays, time, status, desc] of events) {
    await db.query(
      "insert into public.calendar_events (user_id, subject_id, title, event_type, priority, due_date, due_time, status, description, completed_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
      [ids[0], s === null ? null : subjectIds[s], title, type, priority, inDays === null ? null : localDate(inDays), time, status, desc, status === "done" ? daysAgo(1) : null],
    );
  }
}
