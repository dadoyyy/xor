import { Fragment, ViewTransition } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CaretDownIcon, PawPrintIcon } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/ui/Mascot";
import { Avatar } from "@/components/ui/Avatars";
import InView from "@/components/ui/InView";
import KeyForm from "@/components/landing/KeyForm";
import CardArt, { type CardArtName } from "@/features/marketing/components/CardArt";
import HeroDemo from "@/features/marketing/components/HeroDemo";
import PeekingCorgi from "@/features/marketing/components/PeekingCorgi";
import QuestionTypes from "@/features/marketing/components/QuestionTypes";
import Tour from "@/features/marketing/components/Tour";
import { createClient } from "@/lib/supabase/server";

const WRAP = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const NAV = [["How it works", "#how"], ["For your group", "#group"], ["Questions", "#questions"]] as const;
const KEY = "XOR-7K2M-P4QD";
const JOINED = ["Carl", "Paolo", "Jess", "Bea", "Nico"];
const DEADLINES = [
  { date: 13, day: "Wed", what: "Heart lab practical", subject: "Anatomy", tone: "bg-sun" },
  { date: 15, day: "Fri", what: "Midterm quiz", subject: "Calculus", tone: "bg-[#ffb9a8]" },
  { date: 18, day: "Mon", what: "Reaction paper", subject: "Literature", tone: "bg-[#c9b6ff]" },
];
const DAYS = [..."MTWTFSS"];
/** Paw prints walking down the side of the questions, toward the end of the page. */
const TRAIL = [[8, 4], [34, 14], [16, 29], [44, 39], [28, 54], [56, 64], [42, 80], [70, 88]];
const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

const TOSSED: [art: CardArtName, place: string][] = [
  ["book", "-bottom-6 left-[3%] rotate-[-14deg] bg-surface"], ["apart", "-bottom-16 left-[14%] rotate-[9deg] bg-[#ffb9a8]"],
  ["slope", "-bottom-16 right-[14%] rotate-[-8deg] bg-sun-tint"], ["place", "-bottom-6 right-[3%] rotate-[13deg] bg-[#c9b6ff]"],
];

const FAQ = [
  ["Is xor free?", "Yes. Making an account, making subjects and joining your classmates are all free."],
  ["What files can I use?", "PDFs up to 50 MB each, including slides with pictures. You can also paste questions you already have and turn them into cards or a quiz."],
  ["Who can see what I upload?", "Only people in that subject. They need the key to get in, and the owner can replace the key, pause joining or remove someone at any time."],
  ["Can I use it without a group?", "Yes. A subject with only you in it works the same way, and you can invite people later."],
  ["Do I need to install anything?", "No. xor runs in the browser on your laptop and phone. If you like, you can add it to your home screen."],
] as const;

export default async function Landing() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="overflow-x-clip bg-surface">
      <header className="sticky top-0 z-30 bg-surface">
        <div className={`${WRAP} flex h-16 items-center justify-between gap-4`}>
          <Link href="/" aria-label="xor home" className="rounded-xl"><Logo size={36} priority /></Link>
          <nav aria-label="Main" className="flex gap-1 max-md:hidden">
            {NAV.map(([label, href]) => <a key={href} href={href} className="btn btn-nav">{label}</a>)}
          </nav>
          <div className="flex items-center gap-1">
            <Link href="/login" className="btn btn-nav">Log in</Link>
            <Link href="/signup" className="btn btn-primary">Sign up</Link>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative isolate mx-2 sm:mx-3">
        {/* This panel grows into the yellow side of the sign-up page. */}
        <ViewTransition name="welcome-panel" share="morph" default="none"><div className="hero-panel absolute inset-0 -z-10 bg-sun" /></ViewTransition>
        <div className={`over-panel ${WRAP} grid items-center gap-x-10 gap-y-8 pb-16 pt-10 sm:pb-20 lg:min-h-[min(44rem,calc(100dvh-5rem))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-8`}>
          <div>
            <h1 className="words text-[2.625rem] leading-[1.04] tracking-[-0.03em] sm:text-6xl xl:text-[4.25rem]">
              {["Class", "files", "in."].map((w, i) => <Fragment key={w}><span style={{ "--i": i } as React.CSSProperties}>{w}</span> </Fragment>)}
              <span className="marker">{["Flashcards", "and", "quizzes"].map((w, i) => <Fragment key={w}>{i > 0 && " "}<span style={{ "--i": i + 3 } as React.CSSProperties}>{w}</span></Fragment>)}</span>{" "}
              <span style={{ "--i": 6 } as React.CSSProperties}>out.</span>
            </h1>
            <p className="mt-5 max-w-[40ch] text-lg sm:text-xl">Upload the PDF once. Your whole group studies from it, and sees who scored highest.</p>
            <div className="mt-7 flex flex-wrap items-start gap-3">
              <Link href="/signup" className="btn btn-ink btn-lg max-sm:w-full">Start a subject</Link>
              <KeyForm className="max-sm:w-full" />
            </div>
          </div>
          <HeroDemo />
        </div>
      </section>

      {/* ---------- Laptop, then phone ---------- */}
      <Tour />

      {/* ---------- The group ---------- */}
      <section id="group" className="mx-2 mt-2 scroll-mt-20 rounded-sheet bg-sun sm:mx-3 sm:mt-3">
        <div className={`${WRAP} grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16`}>
          <div>
            <h2 className="text-4xl sm:text-5xl">Send one key. Everyone&apos;s in.</h2>
            <p className="mt-4 max-w-[40ch] text-lg">Classmates who join get every file, deck and quiz. You can replace the key, pause joining or remove someone whenever you need to.</p>
          </div>
          <InView>
            <div className="ticket text-ink">
              <div className="p-6 sm:p-9">
                <p className="text-lg">Key for Cell Biology</p>
                <p className="key-text key-flip mt-2 text-[clamp(1.5rem,6.6vw,2.75rem)] leading-tight" aria-label={KEY}>{[...KEY].map((c, i) => <span key={i} aria-hidden style={{ "--i": i } as React.CSSProperties}>{c}</span>)}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t-2 border-dashed border-canvas-deep p-6 sm:px-9 sm:py-7">
                <div className="seats flex gap-2 max-[374px]:gap-0 max-[374px]:-space-x-2 sm:gap-3" aria-hidden>
                  {JOINED.map((n, i) => <span key={n} style={{ "--i": i } as React.CSSProperties}><Avatar name={n} size={48} /></span>)}
                </div>
                <p className="font-display text-lg font-semibold"><span className="sr-only">5</span><span aria-hidden className="count seats-count" style={{ "--to": 5 } as React.CSSProperties} /> classmates joined</p>
              </div>
            </div>
          </InView>
        </div>
      </section>

      {/* ---------- Kinds of questions ---------- */}
      <section className={`${WRAP} pt-20 sm:pt-28`}>
        <QuestionTypes>
          <h2 className="max-w-[16ch] text-4xl sm:text-5xl">Eight kinds of questions</h2>
          <p className="mt-4 max-w-[42ch] text-lg text-ink-soft">Pick the ones your teacher likes to give. Written answers get feedback and partial points.</p>
        </QuestionTypes>
      </section>

      {/* ---------- Habit and deadlines ---------- */}
      <section className={`${WRAP} grid gap-4 pt-20 sm:pt-28 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]`}>
        {/* The evening comes, ten minutes go by, and today gets its paw print. */}
        <InView>
          <div className="night relative flex h-full flex-col overflow-hidden rounded-sheet p-6 sm:p-10">
            <div aria-hidden className="night-sky">
              {[[97, 5], [58, 57], [93, 61], [74, 53], [84, 68], [43, 60]].map(([x, y], i) => <i key={i} style={{ ...order(i), left: `${x}%`, top: `${y}%` }} />)}
            </div>
            <div aria-hidden className="moon">
              <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="55" pathLength="100" /></svg>
              <p><span className="count" style={{ "--to": 10 } as React.CSSProperties} />min</p>
            </div>
            <h2 className="relative max-w-[11ch] text-3xl sm:max-w-[15ch] sm:text-4xl">Ten minutes tonight still counts</h2>
            <p className="relative mt-3 max-w-[34ch] text-lg sm:max-w-[24ch] xl:max-w-[27ch]">Finish a quiz or review a few cards and the day is yours. Miss one and the count starts over.</p>
            <div className="relative mt-auto flex flex-wrap items-end justify-between gap-6 pt-14" aria-hidden>
              <p className="flex items-end gap-3 font-display font-semibold"><span className="roll text-8xl"><span><b>6</b><b>7</b></span></span><span className="text-lg leading-tight">days<br />in a row</span></p>
              <ul className="paws grid w-full max-w-72 grid-cols-7 gap-1.5 sm:w-auto sm:max-w-none sm:gap-2">
                {DAYS.map((d, i) => <li key={i} style={order(i)} className="grid justify-items-center gap-1.5"><span className="grid aspect-square w-full place-items-center rounded-full sm:w-12"><PawPrintIcon weight="fill" className="size-[58%]" /></span>{d}</li>)}
              </ul>
            </div>
          </div>
        </InView>
        <InView>
          <div className="flex h-full flex-col rounded-sheet bg-canvas p-6 sm:p-10">
            <h2 className="text-3xl sm:text-4xl">Every deadline, one calendar</h2>
            <div aria-hidden className="cal mt-8 grid grid-cols-7 gap-1 rounded-card bg-surface p-3 text-center font-display font-semibold">
              {DAYS.map((d, i) => <span key={i} className="pb-1 text-sm text-ink-soft">{d}</span>)}
              {Array.from({ length: 14 }, (_, i) => {
                const at = DEADLINES.findIndex((d) => d.date === 11 + i);
                return <span key={i} className="relative grid aspect-square place-items-center">{at >= 0 && <i style={order(at)} className={`absolute inset-0 rounded-xl ${DEADLINES[at].tone}`} />}<span className="relative">{11 + i}</span></span>;
              })}
            </div>
            <ul className="deal mt-auto grid gap-2 pt-4">
              {DEADLINES.map(({ day, what, subject, tone }, i) => (
                <li key={what} style={order(i)} className="flex items-center gap-3 rounded-control bg-surface p-2">
                  <span className={`grid h-11 w-14 shrink-0 place-items-center rounded-xl font-display font-semibold ${tone}`}>{day}</span>
                  <span className="min-w-0 leading-tight"><span className="block font-semibold">{what}</span><span className="text-ink-soft">{subject}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </InView>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="questions" className={`${WRAP} grid scroll-mt-16 gap-8 pt-20 sm:pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16`}>
        <div className="flex flex-col">
          <h2 className="max-w-[12ch] text-4xl sm:text-5xl">Before you start</h2>
          <InView className="mt-8 grow max-lg:hidden">
            <div aria-hidden className="relative h-full">
              {TRAIL.map(([x, y], i) => <span key={i} className="trail" style={{ ...order(i), left: `${x}%`, top: `${y}%` }}><PawPrintIcon weight="fill" /></span>)}
            </div>
          </InView>
        </div>
        <div className="border-t border-line">
          {FAQ.map(([q, a], i) => (
            <details key={q} name="faq" open={i === 0} className="faq group border-b border-line">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-control py-4 font-display text-xl font-semibold transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">{q}<CaretDownIcon size={20} weight="bold" className="shrink-0 transition-[transform,background-color] duration-300 group-open:rotate-180" /></summary>
              <p className="max-w-[60ch] pb-6 text-lg text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Last call and footer ---------- */}
      <div className="mt-20 p-2 sm:mt-28 sm:p-3">
        <section className="relative rounded-sheet bg-primary px-5 pb-56 pt-16 text-center text-white sm:pb-64 sm:pt-24">
          <InView className="absolute inset-0 overflow-hidden rounded-sheet max-lg:hidden">
            <div aria-hidden>{TOSSED.map(([art, place], i) => <span key={art} className={`toss ${place}`} style={{ "--i": i } as React.CSSProperties}><CardArt name={art} /></span>)}</div>
          </InView>
          <h2 className="relative mx-auto max-w-[16ch] text-4xl sm:text-6xl">Be ready before the next exam</h2>
          <Link href="/signup" className="btn btn-sun btn-lg relative mt-8 text-ink">Start a subject</Link>
          <InView className="absolute inset-x-0 bottom-0 h-px"><PeekingCorgi className="left-1/2 -ml-20 w-40 sm:-ml-24 sm:w-48" /></InView>
        </section>
        <footer className={`${WRAP} flex flex-wrap items-center justify-between gap-x-10 gap-y-4 pb-6 pt-14`}>
          <p><span className="font-display text-2xl font-bold">xor</span> <span className="ml-2 text-ink-soft">Study with your classmates</span></p>
          <nav aria-label="Footer" className="-mx-3 flex flex-wrap">
            {[...NAV, ["Log in", "/login"], ["Sign up", "/signup"]].map(([label, href]) => <Link key={href} href={href} className="btn btn-nav !px-3">{label}</Link>)}
          </nav>
        </footer>
      </div>
    </div>
  );
}
