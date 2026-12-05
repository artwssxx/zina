# Zina — engineering brief (read fully before writing code)

Zina is a UNIVERSAL self-study platform (history, literature, law, economics, philosophy, AI prompting, languages,
math, science, programming). The learner uploads material; AI builds a staircase of concepts and tasks that force
THINKING. Zina NEVER gives the ready answer: only questions, hints, similar examples.

## Hard rules
- Three UI languages from day one: ru (default), uz (Uzbek, LATIN script only), en. **No hardcoded UI text**: every
  string goes through next-intl (`useTranslations("<namespace>")`). Write all three languages for every key you add.
- Never fake AI output, users, reviews, stats, courses. If an AI call fails, show `<AiErrorNote code={err.code} onRetry/>`
  (components/ui/misc.tsx). Empty states must be honest and pretty (`<EmptyState/>`).
- No code-specific UI/wording outside `type=code` tasks. The product is not about programming.
- Design: primary `bg-primary` (#0E7C66), accent `bg-accent` (#FFC83D — completed steps, XP, rewards), error `text-error`.
  Use the Tailwind theme tokens from app/globals.css: `bg-bg bg-bg-soft bg-bg-sunk bg-card text-fg text-fg-muted
  text-fg-faint border-line border-line-strong bg-primary-soft bg-accent-soft bg-error-soft bg-info-soft shadow-soft
  shadow-lift rounded-xl (14px) rounded-2xl`. Dark theme is automatic via these tokens — never hardcode colors that break
  in dark mode. Buttons ≥ 44px (`<Button size="md">`). Lots of air. No purple gradients, no emoji icons (use lucide-react).
  Mobile-first responsive. Animations short; `animate-fade-up`, `animate-pop`, `animate-step-in` exist and respect
  prefers-reduced-motion. Friendly mentor tone: "Почти! Посмотри ещё раз…" not "Неверно".
- Visual metaphor: a STAIRCASE. Concept progress = 3 steps; course path = a staircase of concepts bottom-up; user
  levels = "floors" (every 200 XP). See components/stairs.tsx (`StepMeter`, `HintStairs`, `FloorGlyph`) and the logo.

## Stack / conventions
- Next.js 16 App Router (this version has breaking changes; docs in node_modules/next/dist/docs). In client pages
  read route params with `useParams()` from `next/navigation`. All pages under `app/app/**` are client components
  (`"use client"`) that read the local store. The `/app` layout already renders the shell (sidebar, header, mobile
  bottom nav, celebrations) and waits for store hydration — your page just renders content.
- TypeScript strict. Check your work ONLY with `npx tsc --noEmit -p .` (do NOT run `next build` / `next dev` — other
  agents work in the same folder). Fix all type errors in files you own.
- Data is LOCAL-FIRST (guest mode): `lib/store.ts` (zustand + localStorage) holds profile, courses, attempts, mastery,
  notes, xpEvents, badges, quests, dialogs, calibration, counters, explainCache, classes. Read with
  `useZina((s) => s.x)`. Do NOT edit lib/store.ts, lib/game.ts, lib/types.ts, components/ui/*, components/app/*,
  app/layout.tsx, app/globals.css. If you need helpers, put them in your own module.
- Gamification helpers in `lib/game.ts`: `award(kind, amount, label?)` (XP + floors + streak + celebrations),
  `XP` constants, `progressQuest(key)`, `checkBadges()`, `onReview(conceptId, courseId, success)`, `isDue(date)`,
  `ensureQuests()`, `floorOf`, `floorProgress`, `BADGES`, `QUEST_POOL`. Store counters can be bumped with
  `useZina.getState().bump("socraticDone")`.
- AI: call internal routes with `api<T>(path, body)` from `lib/api.ts` (throws `ApiError` with `.code`). Pass the
  concept as `conceptCtx(concept)`, material as `course.source_text`, `locale` = `useLocale()` from next-intl.
- Types: `lib/types.ts` (Course, Concept, Task, Attempt, Mastery, DialogSession, CheckResult, …). Subjects' icons and
  tints: `lib/subjects.ts` (`SUBJECT_META[subject].icon/tint/ink/darkTint`). Subject names: `common.subjects.<key>`.
- UI kit: `components/ui/button.tsx` (Button variants primary/accent/secondary/outline/ghost/danger/link; sizes sm/md/lg/icon),
  `components/ui/card.tsx`, `components/ui/input.tsx` (Input, Textarea, Label), `components/ui/misc.tsx`
  (Chip, Progress, Skeleton, Spinner, AiErrorNote, EmptyState, Segmented). Markdown with KaTeX/Mermaid:
  `components/markdown.tsx` (`<Markdown>{text}</Markdown>`) — never render AI HTML directly.
- i18n: messages live in `messages/{ru,uz,en}/<namespace>.json` (namespaces listed in i18n/config.ts). Only edit the
  namespaces assigned to you. Merge-update JSON (read, add keys, write) so you don't drop existing keys.
  Uzbek must be Latin script (o', g', sh, ch).

## AI routes (all POST JSON; errors → `{error: code, message}` with non-2xx)
- `/api/build/outline` `{text|fileBase64, sourceLanguage, locale, sampleId?}` → outline (used by lib/build-course.ts).
- `/api/build/tasks` → `{tasks}` (internal).
- `/api/check` `{task, answer, concept, material, locale, priorAi?, evidence?}` → CheckResult
  (`correct, score, rubric_scores?{accuracy,reasoning,evidence,own_words,depth 0-2}, total, max, strongest_part,
  one_question_to_go_deeper, where_to_look, own_words_violation, extra`).
- `/api/explanation` `{text, concept, locale, context?, material?}` → `{ok, covered_points[ids], misconception, feedback, own_words_violation?, overlap}`.
- `/api/hint` `{task, level, shownKinds, lastAnswer?, misconception?, concept, material, locale, another?}` → Hint.
- `/api/explain` `{concept, mode, material, locale}` → `{content (markdown), check_question}`.
- `/api/dialog`:
  - `{action:"turn", kind:"newbie", level:"kid"|"classmate"|"skeptic", concept, material, messages, locale}` →
    `{reply, covered_indices[], done, passed, why}` (finishes by itself after 4 learner turns).
  - `{action:"turn", kind:"socratic", phase?: "conclude", concept, material, messages, locale}` →
    `{question, ask_for_conclusion, conclusion_feedback, covered_indices}` (only questions, 5–7 turns).
  - `{action:"turn", kind:"debate", claim, concept, material, messages, locale}` → `{reply}`.
  - `{action:"steelman", claim, opening, restatement, concept, locale}` → `{signature 0-100, missing, fair}`.
  - `{action:"verdict", claim, messages, concept, locale}` → `{reasoning, evidence, responsiveness (0-2 each), strongest_argument, weakest_spot, one_question_to_go_deeper}`.
  `messages` = `{role:"user"|"assistant", content}[]`.
- `/api/prompt-lab` `{goal, criteria[], prompt, previous?, locale}` → `{output, grade:{goal,context,format,constraints,examples (0-2), goal_reached, strongest_part, improve_question}, total (0-10), improved}`.
- `/api/judge` `{kind:"reverse_question", answer, question, concept, locale}` → `{level:"recall"|"understanding"|"deep", fits, feedback, push}`;
  `{kind:"reflection", firstGuess, now, concept, locale}` → `{shift, still_open}`.
- `/api/health` GET → `{provider, ai_configured, storage, sealing}`.
- Shared storage (server only): `lib/blob.ts` → `getJSON(path)`, `putJSON(path, data)`, `listPaths(prefix)`, `removePath(path)` (private Vercel Blob).

## XP rules (spec)
solved self +30; 1 hint +20; 2 hints +15; 3 hints/walkthrough +10; own-words explanation accepted +5; each rubric
criterion at 2/2 +10; newbie understood +25; Socratic to the end +15; debate with reasoning ≥ 2 +20; prompt improved
in prompt_lab +15; scheduled review +10. Hints never cost XP. Floors every 200 XP. Leaderboard ONLY inside a class,
opt-in, weekly, by XP from independent work. No global ranking.

## Zustand gotcha (v5)
Never select a NEW object/array in `useZina(...)` (e.g. `useZina((s) => ({a: s.a, b: s.b}))` or `.map/.filter` inside the
selector) — it causes an infinite render loop. Select primitives/existing references separately, or wrap with
`useShallow` from `zustand/react/shallow`, or compute derived arrays with `useMemo` outside the selector.
