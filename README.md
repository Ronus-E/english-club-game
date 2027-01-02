# English Club Quiz

Offline CEFR quiz (A1–B1) for American Corner English Clubs: 10 progressive stages per level, 5 skills, 210 hand-written exercises.

- **Status:** stable local build (v4.1) — not published to GitHub Pages.
- **Privacy:** no account, no tracker, no network request at runtime; progress stays in `localStorage`.
- **Stack:** plain HTML/CSS/JavaScript (ES modules), procedural Canvas/Web Audio, no dependency, no build step.

Each stage mixes vocabulary, grammar, reading, writing, and American culture. Two offline modes are available: **Exam** keeps answers neutral until the final dashboard, while **Lesson** adds instant correction, 5 daily hearts and a Duolingo-like visual path with a streak and daily XP goal.

---

## Quick start

```bash
cd english-club-game
node tools/serve.mjs --port 8080
# open http://127.0.0.1:8080/
```

A static server is required: ES modules and the service worker do not work from `file://`. Any static server works, for example `python3 -m http.server 8080`.

**Requirements:** a modern browser with JavaScript enabled. Node.js 18+ only for the local server and tests. No installation, no build step, no internet after the first load.

---

## Visual identity

Bright, rounded, game-like light theme in the spirit of modern language-learning apps: white cards, thick rounded borders, 3D push buttons, green `#58CC02` / blue `#1CB0F6` / red `#FF4B4B` / yellow `#FFC800` / purple `#CE82FF` / orange `#FF9600` accents, and dark-grey ink `#3C3C3C`.

- **Typography:** Quicksand (SIL Open Font License 1.1) is bundled locally in `assets/fonts/` (`Quicksand-Regular.ttf`, `Quicksand-Bold.ttf`) and loaded through `@font-face`; no font is fetched from the network.
- **Original mascot:** a small fox drawn in code (SVG symbol and Canvas) — no third-party character or copied asset. The ambient pastel dots, splash badge, results badge and share card are also procedural.
- **Game feel:** CSS transitions and keyframes only — HUD pop on change, pulsing current path node, animated feedback panel, heart-loss shake, canvas confetti on results (skipped for reduced motion and `reducedGraphics`). Everything honours `prefers-reduced-motion`.
- **Not copied:** no Duolingo logo, owl, illustration, wording or sound is reused; the app keeps its own name, *English Club Quiz*.

Green remains reserved for correct answers and red for corrections, so feedback stays unambiguous.

---

## What is in the quiz

Version 4.1. The former campus game was replaced by one focused quiz.

### One quiz

Choose A1, A2 or B1. Each level has 10 progressive stages. Stage sizes are 5, 5, 6, 6, 7, 7, 7, 8, 8, 9 questions — difficulty rises across stages. Questions interleave five skills (vocabulary, grammar, reading, writing, culture) so the same skill never appears twice in a row within a stage.

| Skill | Per stage | What it checks |
|---|---|---|
| Vocabulary | 1–2 | Words, meanings and everyday use |
| Grammar | 1–2 | Tenses, structures and accuracy |
| Reading | 1–2 | Short texts, notices and details |
| Writing | 1–2 | Build or complete a sentence |
| American culture | 1–2 | Verified cultural facts |

Clearing a stage (60 % or more) unlocks the next one. Finished stages show their best score and can be replayed at any time.

Four exercise types are used: multiple choice, word ↔ picture matching, word order, and short written answers. Multiple-choice options use a deterministic order seeded by the item id — memorising “A” never works.

In **Exam** mode, answers stay neutral: no green tick, no red cross, no explanation is shown while questions remain. The correct answer, your choice and a short explanation are revealed together in the **final dashboard** after the last question. An exam is locked until it is finished — you cannot leave part-way through without an explicit abandon control. In **Lesson** mode, each answer receives immediate correction and explanation, a wrong answer costs one of the 5 daily hearts, and the lesson can be left at any time (the interrupted run is not saved).

### Support and progress

- **Exam and lesson modes:** **START A QUIZ** opens the stage path in Exam mode (silent, locked until the report). **START A LESSON** or the Exam/Lesson switch on the stage screen opens the same stages with instant feedback, explanations after each answer and **5 hearts per day**. A wrong answer in Lesson mode costs one heart; at 0 hearts the lesson ends early and shows the report. Hearts refill automatically each day or immediately from the menu HUD (free, offline — no waiting, no payment). Exam mode is the default when opening **START A QUIZ** and for the daily challenge; **Next stage** and replay keep the mode of the just-finished run.
- **Offline Duolingo-like HUD and path:** the menu displays the daily streak, the daily XP goal bar (configurable 10–200 XP in Settings) and remaining hearts. Stages are shown as a winding visual path with cleared, current and locked nodes. Finishing a quiz or lesson updates the streak (once per day, resets after a missed day) and the daily XP counter.
- **Practice mode:** 14 exercises per skill per level, no clock. Practice still gives immediate explanations (only the scored quiz is silent). Revision by topic filters the bank by tag.
- **Placement check:** six mixed questions suggest A1, A2 or B1; the learner can override it.
- **Daily challenge:** one stable seed per calendar day per stage — the same questions for everyone playing that stage that day, no account or leaderboard.
- **Levels and stages:** A1 (Beginner), A2 (Elementary), B1 (Intermediate) — 3 levels × 10 stages. The 210 authored exercises are split into disjoint stage pools: each level uses 68 distinct questions, no question repeats across its ten stages, and stage 1 draws the easiest authored items while stage 10 draws the hardest, so difficulty rises inside the chosen CEFR level.
- **Stage flow:** a welcome panel names the level, the stage and the question count before every run. Clearing a stage with 60 % or more unlocks the next one and shows a **Next stage** button that opens the following stage directly. Closing all ten stages plays a longer level-complete fanfare.
- **Fast start and comeback:** **START A QUIZ** (Exam) or **START A LESSON** opens the visual stage path for your current level. Picking a stage shows a welcome panel with **CONTINUE → STAGE X** and, when relevant, **RESTART FROM STAGE 1**. A new player sees stage 1 with no restart choice. The menu shows a **Comeback queue** of up to three saved mistakes; clearing it removes those items from the book.
- **Share:** the menu **SHARE** button opens the device share sheet when available and copies the page link otherwise.
- **Result card:** the report can save a 1080×1350 PNG card locally — score, grade, skill bars and the no-ads/offline promise — with no upload and no external asset.
- **Report:** a compact summary (score out of the stage maximum, grade, correct/wrong, per-skill breakdown and next actions). Corrections, explanations, recommendations and badges sit behind two collapsed sections, so the screen stays short until the learner asks for details.
- **Audio:** an upbeat, fully synthesised 112 BPM loop (hook, bass, soft percussion and pad) that gains layers with stage and quiz progress, a short reward melody after each cleared stage, and a longer fanfare per CEFR level; no audio file is downloaded and no answer is revealed by the music.
- **Progress:** XP, club levels, best scores per CEFR level, skill totals, 10 achievements, a mistake book, session history, a configurable weekly goal, daily streak, daily XP goal and hearts, saved in `localStorage` (key `ec.profile.v3`).
- **Mistake review:** replay up to ten failed items; a mistake is cleared only when that item is answered correctly.
- **Data portability:** export and import the whole local profile as JSON, with an app marker, size limit and sanitised values.
- **Accessibility:** optional dark theme, reduced graphics, reduced motion, high contrast, large text, large targets, keyboard navigation and screen-reader labels.
- **Language:** the interface is 100 % English. There are no French hints and no forced touch-control setting. The document is locked with `lang="en"`, `translate="no"`, `dir="ltr"`, `<meta name="google" content="notranslate">` and `Content-Language: en`, so browser and phone translators are asked not to translate the game.

### Scoring

- 10 points per correct answer; stage max varies 50–90 (5–9 questions).
- Grade: **S ≥ 90 %**, **A ≥ 75 %**, **B ≥ 60 %**, **C ≥ 40 %**, **D < 40 %**.
- XP = 3 × correct answers. Speed, stations and exploration add nothing.
- The weakest skills receive two concrete suggestions for the next practice session.

---

## Controls

| Action | Desktop / touch |
|---|---|
| Answer | Click or tap an option, a word/picture pair, or a word chip |
| Confirm a sentence | Click **Check sentence** |
| Confirm a short answer | Press **Enter** or click **Check answer** |
| Continue | Click **Continue ▸** — in Exam mode no correction is shown until the end; in Lesson mode the correction is shown immediately |
| Close an overlay | `Esc` or the close button |
| Leave practice | Close button (practice is not locked) |
| Leave a lesson | Close button (lesson is not locked; an interrupted run is not saved) |
| Leave an exam | Not available while answering: finish all questions in the current stage, or use the developer `abandon()` control (an abandoned run is not saved) |

Text fields accept typing without triggering shortcuts. There are no movement keys, joystick or collision.

---

## Tests

```bash
# Pure-logic checks: schema, content, stage builder, scoring, achievements,
# storage sanitizers, stage unlocks, mistake book, weekly goal, daily streak,
# daily XP goal, hearts, lesson/exam quiz modes, profile import/export, SVG icons
node --test tests/unit.test.mjs

# Real-browser checks: boot, navigation, stage grid and unlocks, welcome
# message before each stage, Next stage button, all exercise types, silent quiz
# with no leaked corrections, final dashboard, replay, stage progress, practice,
# topic revision, placement, progress, daily challenge, settings, achievements,
# responsive layout, offline reload, English-only interface with translation
# blocked, and absence of campus elements.
node tools/serve.mjs --port 8080   # in another terminal
node tests/e2e.mjs                 # or: node tests/e2e.mjs http://127.0.0.1:8080/
```

A quick boot-only check is also available: `node tools/smoke.mjs`.

The browser tests use a small built-in CDP client (`tools/cdp.mjs`) and headless Chromium. Reports and screenshots go to `/tmp/opencode/ec-shots/e2e-report.json` and `/tmp/opencode/ec-shots/e2e/`.

Latest verified run (2027-01-01): **72/72 unit**, **28/28 browser e2e**, 0 console errors, 0 exceptions, 0 warnings.

---

## Project layout

```
index.html                 DOM for the nine screens and six overlays
manifest.webmanifest       PWA metadata
sw.js                      offline-first service worker (29 precache entries: root + 28 files)
assets/icons/              generated PNG icons (192, 512, maskable)
assets/fonts/              bundled Quicksand Regular/Bold + OFL licence text
src/main.js                boot, navigation and wiring
src/content/               210 exercises, quiz builder, placement, schema
src/core/                  scoring, achievements, storage, audio, utilities
src/game/quiz.js           stage-aware quiz controller
src/ui/                    screens, exercises, icons, Canvas decoration, confetti effects
src/styles/                design system and screen styles
tools/                     static server, icon generator, CDP client, smoke check
tests/                     unit tests and Chromium end-to-end test
docs/                      exhibition guide and presentation script
```

See `ARCHITECTURE.md` for data flow and design decisions.

---

## Deployment

`.github/workflows/pages.yml` builds a clean `_site/` folder and deploys it to GitHub Pages on a push to `main`. It verifies that every precached file exists before upload.

> **Publication status:** not published. No push and no GitHub authentication were available in the development environment. Intended address (unverified): `https://ronus-e.github.io/english-club-game/`.

---

## Known limitations

- `localStorage` can be disabled or cleared by the browser; the quiz then runs without saved progress and says so in the UI.
- Visual rendering was verified programmatically (DOM geometry, overflow and tap targets at seven viewports); a human visual review of the screenshots is still recommended.
- There is deliberately no audio-dependent exercise, no listening or speaking task, no account, no server, no analytics and no network request at runtime.
- The interface is English-only by design: no French translation layer remains in the content or the UI.
- Only one course is bundled today: English A1–B1. The lesson/hearts/streak layer is offline and local; multi-language course packs are not implemented yet.

---

## Credits

Original work by Ronus Eldo: design, code, exercises, procedural artwork, generated icons, and documentation. The only third-party asset is the **Quicksand** typeface (SIL Open Font License 1.1, licence text in `assets/fonts/Quicksand-OFL.txt`); no library, no icon pack and no image is bundled.
