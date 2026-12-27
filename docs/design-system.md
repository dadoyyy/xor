# Design System & Mascot System Specification

## 1. No Emoji Policy
- **Strict Rule**: No emojis or pictographic Unicode symbols in UI copy, button labels, greetings, empty states, or badges.
- **Replacement**: Use Lucide SVG icons (`lucide-react`) or `<Mascot />` expressions.
- **Enforcement**: Run `node scripts/check-no-emoji.mjs`.

## 2. Mascot Backdrop System
All standalone corgi expressions appearing within cards, dialogs, empty states, and results use the reusable `<Mascot />` component (`apps/web/src/components/ui/Mascot.tsx`).

### Props & Features
- `name` / `mood`: Expression key matching `CORGI_ASSETS` (`"sleepy"`, `"proud"`, `"thinking"`, `"happy"`, `"excited"`, etc.).
- `size`: Preset (`"sm"` 46px/62px, `"md"` 64px/86px, `"lg"` 84px/114px) or number in pixels.
- `surface`: Optional explicit surface override (`"lilac" | "neutral" | "cream" | "yellow" | "white" | "white-alt" | "gradient"`). Defaults to contextual CSS variable `--current-mascot-bg`.
- `shape`: `"circle"` (default) or `"blob"`.
- Circular decorative backdrop: Aspect ratio 1, sized at 1.35x image width, optical alignment (`translate-y-[2px]`), borderless, shadowless.

### Surface-Aware Complementary Color Tokens
- `--mascot-bg-on-lilac`: `#FED770` (on `#EFE9FF` and `#F7F5FF`) — contrast ratio $\ge 1.15:1$ against surface, $\ge 10:1$ against corgi outline.
- `--mascot-bg-on-neutral`: `#FED770` (on `#F7F5FF`)
- `--mascot-bg-on-cream`: `#E4D9FF` (on `#FFFBF0`)
- `--mascot-bg-on-yellow`: `#E4D9FF` (on `#FFF1C2`)
- `--mascot-bg-on-white`: `#FED770` (on `#FFFFFF`)
- `--mascot-bg-on-white-alt`: `#EFE9FF`
- `--mascot-bg-on-gradient`: `rgba(255, 255, 255, 0.7)`

### Kept Exceptions (No Backdrop)
- Full-scene banner artwork, and the full-body corgi poses in `public/mascot/poses/`
- App Logo in sidebar / topbar (`logo-icon`)
- Auth Hero mascot on login/signup (`hero-squad`, `signup-main`)
- Achievement medal badges (`streak-7`, `first-room`, etc.)

## 3. Look
- Light only. Flat violet, yellow and ink on white. No gradients in the interface.
- A muted `bg-canvas` frame holds the sidebar and top bar; the page sits on one large white sheet.
- Artwork is shaded raster (WebP), never flat icons or SVG drawings of the corgi. Originals are in `assets-src/gemini/`.

### Home banner
- One flat colour and one flat circle behind one corgi. Only the colours change with the time of day (`BANNER` in `HomeClient.tsx`): yellow, lilac, violet. No scenery behind text.

### Side navigation
- A violet panel on the lilac frame, in the style of the Home banner: one flat colour, one flat circle, the same corners as the white page. A white pill slides to the page you are on.
- 224px wide from 1280px up, with the label beside the icon. Below that it is 92px, with the label under the icon. Phones use the bottom tab bar.
- `#content` is `position: relative`. Without it, hidden `sr-only` parts stretch the whole page.

### Login, sign up, reset, username and invite pages
- Professional but friendly: the product is the picture, and the corgi is one small detail.
- All use `AuthShell`: one card on a tinted page, `AuthPreview` behind one calm curve, and the form beside it (below it on tall screens). Violet for coming back, yellow for joining.
- `AuthPreview` is real markup, not an image. It shows files turning into a quiz, or the group ranking and the week. Sizes are in em so it scales as one piece. Phones show one panel.
- These pages never scroll. A Log in / Sign up switch sits on top, Google comes first, then email. A phone held sideways puts the two buttons in one row.
- A field's error goes under that field, and the cursor moves there.

### Pictures and motion
- One main picture per screen. Everything else is type, numbers and small thumbnails.
- Never move, stretch or "breathe" a whole picture. To animate one, cut it into parts on the same canvas (`scripts/rig-corgi.py`) and move only those parts. See `components/mascot/WavingCorgi.tsx`.
- A picture moves for a reason: it greets once, or answers a tap. Blinking is the only loop.
- Animate `transform` and `opacity`. Intros play once per visit, not on every return to Home.

### Type
- Gabarito for headings, numbers and buttons. Onest for reading text.

### Buttons and fields
- Flat pills (`--radius-pill`) for buttons, one-line fields, switches and chips. No raised edge, no boxy or underlined field. Long text boxes use a 20px radius.
- Every button changes color on hover. Page links on the welcome page (`btn-nav`) get a yellow pill that wipes in.

### Dropdowns, pickers and pop-ups
- Never use a browser `<select>`, date or time input. Use `Select`, `DateField` and `TimeField` from `components/ui`. They open in `Popup`, which stays inside the screen.
- Every pop-up uses `Dialog`: a lilac header, a round close button and a `dialog-actions` row. It is a card on wide screens and a sheet from the bottom on phones.

### Icons (Home, menu and top bar so far)
- Phosphor. Solid for navigation and tiles, bold outline for small actions. Sizes 16, 20 and 24 only.

### Fresh data
- Visited screens are kept for five minutes (`staleTimes`) and the four tabs load ahead, so switching is instant.
- After every save call `router.refresh()`, or `go(href, { refresh: true })`. If a refresh would disturb the student, call `noteChange()` and the other screens update when next opened.
- `FreshOnReturn` updates a copy older than 15 seconds behind the scenes. It also covers Back and tabs left open.

### Phones
- Below 768px the main nav is a floating bar with four items. It hides while typing and while a quiz is open, where Back and Next take its place.
- Subject tabs are five equal icon and label columns below 1024px. A single quiz, deck or form hides the subject header.
- Toasts appear at the top on phones and at the bottom from 768px.

## 4. Welcome page
`/` shows the product with real markup, never screenshots, so nothing goes stale when a screen changes. The pieces live in `src/features/marketing/components/`.
- `HeroDemo`: a file drops into the folder and study cards come out. Visitors can pick another file and flip the cards.
- `Tour`: the big moment. A 3D laptop opens as you scroll, then the same four tiles are files, cards, choices on the phone, and bars of the ranking. Everything is placed in em, so it scales as one picture. The devices are real markup, not screenshots.
- `QuestionTypes`: one sample for each of the eight question kinds.
- `CardArt`: small drawings about the subject on the cards.
- `PeekingCorgi`: hides behind an edge, looks at the pointer and blinks. `shy` shows only cap and eyes. Used behind the question papers and once with its paws over the end panel.
- Paw prints are the quiet corgi hint: the streak stamps and the trail beside the questions.
- The yellow hero panel morphs into the yellow side of the sign-up page (`welcome-panel`).
- Animations play once when their block scrolls in. Only the blink loops.

### App icons
The logo is the corgi face on a violet tile, `public/mascot/logo-icon.png`. The tab, nav bars, sign-in pages, sidebar and phone icons all use it. If the logo changes, remake `src/app/favicon.ico`, `icon.png`, `apple-icon.png` and `public/icons/*.png` together.

## Subject cards (Subjects page)

One flat colour per card (`violet`, `sun`, `lilac`, `ink`), the name, the person's role, and one icon on a circle, as on the side panel. No pictures and no gradients.

- `features/subjects/cardLook.ts` picks the look: the colour comes from the chosen cover, the icon from the subject's name first ("Calculus" gets a calculator), then from the cover.
- The subject's own page has the same colour, circle and icon across the top (`.subject-head`), so a card grows into it. The cover pictures are only used in the rows on Home and in the cover picker.
- Add new covers to `BY_COVER` there. A test checks that none is missing.
- The styles are `.subject-card*` in `globals.css`.

## Import from text

New deck and New quiz have a switch: "Your files" or "Pasted text" (`features/imports`). The student copies our prompt into any AI, pastes the answer back, checks what was found, and saves.

- The prompts (`studyPrompts.ts`) and the reader (`textImportParser.ts`) sit side by side in `packages/shared-utils`. Change the format in both.
- Question types: `[MCQ]`, `[ID]`, `[TF]` and `[BLANK]`. The prompt only mentions the types that were picked.
- The pasted text is not stored: everyone in a subject can open its files, and a pasted quiz has its answers in it.

## Quizzes

- **Quiz page** (`QuizIntro`): a `.subject-head` banner in the subject's colour with the facts and Start quiz, then what's inside and the ranking.
- **Taking a quiz** (`QuizTaker`, `QuizBar`, `QuestionCard`): all questions scroll under a bar that stays at the top. The bar has the progress, right and wrong counts, time, filters (All, Mistakes, each type), search, Shuffle and Finish. On phones search and Shuffle open from one button.
- **Instant answers**: tapping a choice (or Check for typed answers) saves it with `POST /api/attempts/[id]/check` and shows right or wrong with the reason. Green with a check is right, coral with an X is wrong, and there is always a word next to the colour. Essays and scenarios are graded at the end.
- **No loading**: practice has the answers in the page, so it reveals at once and saves in the background. A ranked try asks the server, so the tapped choice turns violet right away and the result follows. Never put a spinner there.
- **Ranked tries**: the first answer is final. Keys of unanswered questions never reach the browser, and submitting uses the saved answers. Show answers and Start over are for practice only.
- **Mistakes** (`useMistakeReview`, `MistakeReview`): what was missed is asked again with the old answers hidden, in rounds, until everything is cleared. It works while taking a quiz and on the results page, stays on the device, and never changes the score.
- **Finishing** (`/api/attempts/[id]/submit`): checked answers already have their points, so it saves what is left, asks the AI only about essays, scenarios and typed misses, and adds up. Answers are saved before the AI is asked. If the AI is busy, typed answers keep their result and only a ranked essay has to wait. `GradingWatch` on the results page picks up a grading that was cut off. Blank questions are "not answered", not mistakes.
- All grading without AI is in `utils/gradeAnswer.ts`. A typed answer that isn't an exact match gets a second look by the AI on submit, so its score can only go up.
