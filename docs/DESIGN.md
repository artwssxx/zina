# Zina visual identity — «Ступени» (read fully before touching UI)

Goal: Zina must look like a real, opinionated product with its OWN identity — not like a generic AI-generated
template ("AI slop"). Everything below is already wired into tokens in app/globals.css and the UI kit.

## The identity
- **Paper & ink.** Warm paper background (`bg-bg`, #F4F0E6), warm white cards (`bg-card`), deep ink text (`text-fg`).
  A subtle paper grain overlay is global. Dark mode = ink background with paper text (automatic via tokens).
- **Colors with meaning.** Emerald `primary` (#0F6E57) = action/progress; saffron `accent` (#FFC23D) = completed steps,
  XP, highlights, the "you are here" mark; lapis `info` (#2E5BBA) = links/secondary info (Samarkand tiles);
  terracotta `error` (#D4512A) = mistakes/danger. Never introduce other hues. No gradients.
- **Type.** Display face **Unbounded** (`font-display`, already applied to all h1/h2) for headlines, big numbers,
  stats, the wordmark. Body **Onest** (`font-sans`). **JetBrains Mono** (`font-mono`) for small meta labels
  ("ШАГ 02", "09/10", counters) and code. Headlines are short and punchy; set them large on marketing pages.
- **Shapes.** Blocky: small radii (`rounded-lg`=8, `rounded-xl`=10, `rounded-2xl`=14). Borders are visible:
  `border-[1.5px] border-line-strong` for quiet containers, ink borders `border-[1.5px] border-fg` for things that matter.
- **The step (signature).** Important interactive things stand on a hard ink offset shadow and press down on click:
  use the class `step-card` on links/buttons/cards (lift on hover, press on active) or the shadow tokens
  `shadow-[3px_3px_0_0_var(--step)]` / `shadow-lift` (4px) / `shadow-[6px_6px_0_0_var(--step)]`.
  `<Button>` already does this. Do NOT use blurry drop shadows; `shadow-soft` is now almost flat on purpose.
- **Ornament.** `tile-pattern` (8-point star lattice from Samarkand tiles) for hero corners, CTA bands, empty states —
  sparingly. `step-underline` highlights a key word with a saffron bar. The staircase itself (rising blocks) is the
  core motif: progress bars become segmented steps, levels are floors, sections can rise like steps.
- **Motion.** Snappy, purposeful: `ease-[cubic-bezier(.2,.8,.2,1)]`, 150–600 ms. Available: `animate-fade-up`,
  `animate-rise`, `animate-pop`, `animate-step-in`, `<Reveal>` from components/motion.tsx (scroll-in, with `delay`),
  `page-enter` class, `marquee` keyframes (use `animate-[marquee_30s_linear_infinite]`). Stagger lists with delays.
  Hover: lift + stronger step shadow. All motion must respect prefers-reduced-motion (globals.css handles CSS).

## Kill list — remove these "AI slop" tells wherever you see them
- Pill badges above a hero headline ("• Something · Something"); eyebrow labels with a leading dash line ("—— LABEL").
- Icon-in-a-tinted-rounded-square on every card; 6–12 identical icon cards in a grid as the main content pattern.
- Sparkles icons as decoration (replace with a domain icon or nothing), emoji, gradient text, glassmorphism,
  blurry glows, purple anything.
- Everything centered; same-size sections stacked forever. Prefer asymmetric, editorial layouts, varied rhythm,
  big numerals, real product UI pieces (mini replicas of the actual app: the staircase, the hint ladder, the rubric).
- Generic marketing copy ("Unlock", "Seamless", "Revolutionize", "Elevate", "Empower"). Write concrete, human copy:
  short sentences, real examples from real subjects. Use em dashes rarely (max one per paragraph).
- Fake numbers, testimonials, logos. Never.

## Practical
- Use tokens/classes only (dark mode must keep working). Mobile-first, buttons ≥ 44px, accessible contrast.
- i18n: every string in messages/{ru,uz,en}/<ns>.json, Uzbek in Latin script. Merge-update JSON files.
- Check with `npx tsc --noEmit -p .` only (no next build/dev).
