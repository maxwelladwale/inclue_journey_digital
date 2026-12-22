# iN-Clue Digital Kick-off

Port of a single-file HTML prototype ("prototype 8", EN for EU package) of the iN-Clue Kick-off session into a real product.

## Goal and order of work
1. **Phase 1**: React port, all content hardcoded, simulated participants (this repo, now).
2. **Phase 1b** (parallel, 1 day): video provider spike (RealtimeKit vs LiveKit vs Daily).
3. **Phase 2**: real video tiles + duo breakouts behind `VideoAdapter`. The client wants this demo first.
4. **Phase 3**: Odoo 18 addon `inclue_kickoff_digital` behind `SessionApi`.

## Stack decisions
- Vite + React + TypeScript (not Next.js). One step engine rendered by step `kind`, not a page per chapter.
- Reuse the prototype CSS as one global file first; CSS Modules later. MUI only later for admin/console inside existing MUI dashboards.
- Two seams, mocked now: `SessionApi` (mock -> Odoo) and `VideoAdapter` (simulated -> provider).
- Provider adapter keeps LiveKit as fallback; build demo on Cloudflare RealtimeKit first.
- No recording by default. Identity-card picks stay client-side in `MY` and are never sent to a server (the "dissolve my choices" step promises this). Only tallies may be stored.

## Prototype architecture (what is being ported)
- `STEPS`: flat array of ~45 steps `{id, ch, kind, say, f, img, texts, ...}`. Chapters: L (welcome), 1-6, C (closure).
- `SH`: shared session state (step index `i`, phase flags, sub-state `round`, `duo`, `poll`, `com`, `gal`, `ifr`). Mutated via `setSH(fn)`, bumps `seq`.
- `goStep(i)`: resets and initialises per-step sub-state.
- `MY`: participant private data (`cond`, `ident`, `votes`, `thumb`, `pick`, per-step flags `f`).
- `ownerLogic()`: timer-driven reducer that auto-advances phases. Moves server-side later; today it runs in the host's browser.
- `participant()` / `facilitator()`: were pure HTML renderers; now React (`steps/Participant.tsx`, `shell/Console.tsx`).
- `fakeDone(id,key,lo,hi,base)`: seeded simulated colleague progress. Goes away with real participants.
- Live-test sync used `ROOM.presence` (host publishes `SH`, everyone publishes `MY`). Replaced by `SessionApi` + `VideoAdapter` data channel.
- Timers: real time or 10x speed toggle. Console + screen / Participant screen view toggle.

## Step kinds
- Card/text: welcome, card, takeaway, brieftext, back, follow, gift
- Gates: survey, noscreens, row, torow, card with ready/commit
- Row: lineup, greet
- Conditions: choose3, round
- Duo rooms: duo3, common (same, then diff), ifduo
- Identity: swipe, sort, gallery, missing, post
- Polls/closure: poll, thumbs, reflect, end

## Content
`DATA`: 51 scenario cards F01-F51 (roles: lobby, chapter_opening, instruction, line_up, take_away, prompt, question_recto, question, poll_questions, closure; `shown_to_participants:false` = facilitator-only), 9 conversation cards C1-C9, 69 identity cards I01-I69 (colours red/yellow/green), 6 gift lines G1-G6. `IMG`: base64 webp artwork. `GIFTPDF`: base64 PDF. Extracted by `scripts/extract.mjs` into `src/content` and `src/assets`.

## Odoo conventions (Phase 3, from the iN-Clue addons CLAUDE.md)
Odoo 18; repos `inclue_consolidated_approach` (models/views/email/crons) and `inclue_api` (REST controllers only); branch `odoo18-migration`, feature branches `OIJ-<short-description>`. Template pattern: `gender_walk` module (portal users never internal, `auth='public'` + own role check, `invite_code` then bearer token for participants, translate=True with EN/FR-BE/NL-BE .po, audit logger, HttpCase tests with `--workers=0`). Journey kick-off = `event.event` with `session_type='kickoff'` (scope by `parent_kickoff_id`, not `cohort`). Secrets in system parameters.

## Decisions
- Digital vs physical is **either/or** per kick-off (digital is used whenever the physical cards are not).

## TODO (deferred)
- Odoo: add `delivery_mode` (physical/digital) to the kick-off `event.event`, plus a one-to-one `kickoff.digital.session` (join code, state, tallies). Skipped for now; verify against the real `event.event` extension first.
- Open: which repo the "Survey Fetcher" manifest belongs to (possibly `inclue_api`).
- Risk: `ownerLogic` depends on the host browser staying open; needs server-side or video-provider-side authority eventually.
- Video spike checklist: custom tile grid, duo breakout + return, hand-raise broadcast, token from an Odoo controller, steps advancing without the facilitator's browser, breakouts without host client, EU data residency.

- Identity picks (decision pending with client): today `G.MY.ident` is broadcast to everyone in the main room (`engine/sync.ts`), not only the partner. Options: (1) keep and reword the promise; (2) send only the needed cards, only to the partner, cleared at step end; (3) server-side matching (Odoo phase). Leaning: 2 now, 3 later. Idea being considered for Odoo: store picks transiently in Odoo so the server can match and a refresh doesn't lose them, hard-deleted on "dissolve", at session close and by a TTL cron (never in permanent tables, not in audit logs/chatter, backups caveat). This reverses the "picks never sent to a server" rule above, so it needs client sign-off and new promise wording ("deleted from our systems", not "never stored").

## Port status
- Stage 1 (done): prototype script lifted into `app/src/legacy/prototype.ts` (`@ts-nocheck`), mounted by React `App.tsx` with the original DOM skeleton; content in `src/content/data.json`, card images as real files in `src/assets/cards`. Start screen verified in headless Chrome.
- Stage 2 (done, partly): engine extracted to `src/engine/` — `state.ts` (shared `G` container, people, clock, fakes, selectors, `hooks.publish`), `steps.ts` (STEPS, SAY, LINEUPS, CHNAME, TONE), `logic.ts` (goStep, onStepChanged, ownerLogic, pick/vote/swipe helpers, rowOrder). Legacy reads/writes state as `G.SH`, `G.MY`, etc. Engine files are still `@ts-nocheck`; still to do: real types for `G`/sub-states and a subscribable store replacing the render-polling loop. `scripts/smoke.mjs` walks all 43 steps in solo mode with 0 page errors.
- Stage 3: migrate renderers to React components kind by kind under `src/steps`, deleting the matching code from legacy; remove `@ts-nocheck` when empty.
- Reference copies: `proto/prototype.html` (original), `proto/logic.js` (script without base64).

- Types (done): `src/engine/types.ts` defines Step, SessionState (SH and sub-states), MyState, Person, card types and `GState` (typed `G`). `steps.ts` is type-checked; `state.ts`/`logic.ts`/legacy remain `@ts-nocheck` until migrated. Next: store + React shell, then card/takeaway components.

- Store + shell (done): `engine/store.ts` (notify/useStore, `ui.VIEW`), `engine/session.ts` (startSession), `engine/actions.ts` (facilitator actions, readiness gates). React owns the page: `App.tsx`, `shell/Chrome.tsx` (TopBar, JourneyNav, StepBar), `shell/StartScreen.tsx`. Legacy now only fills `<main id="main">` via innerHTML and calls `notify()` after each render. The claude.ai live-room sync was removed; host/guest modes are disabled until SessionApi/VideoAdapter exist. Gift/one-pager downloads use a normal browser download.
- Next: migrate card/takeaway screens (and the rest) to React under `src/steps`; when a kind is React-rendered, `App.tsx` renders it instead of `<main id="main">`.
- Card screens (done): `src/steps/Participant.tsx` renders welcome, noscreens, card, brieftext, takeaway, back, follow, gift (`MIGRATED` set); shared pieces in `src/steps/parts.tsx`; images in `src/content/images.ts`. `App.tsx` renders `<main key="react">` for migrated kinds and `<main key="legacy"><div id="lg"/></main>` otherwise (keys are required: same-type divs otherwise leak legacy DOM). Legacy only fills `#con` (facilitator console) for migrated kinds; a layout effect re-runs legacy `render()` after a structure switch. FLIP glide: restored in `Face` (branch `glide-faces`).
- Gotcha: `scripts/smoke.mjs` takes screenshots 1.2 s after entering the step named by `SHOTS=L.1,C.3` (name is the step *before* the click).
- Video spike (LiveKit): `spike/livekit/` (token server + test page). `cp .env.example .env`, fill LIVEKIT_URL/KEY/SECRET, `npm i`, `node --env-file=.env server.mjs`, open http://localhost:3000 in two browsers/devices. Main room = `main`; a duo breakout is a separate LiveKit room (`duo-<n>`) joined after leaving `main`. Token endpoint verified locally; real connection not testable from the sandbox. Never commit `.env`; the API secret stays server-side.
- Video (done, main room): `app/src/video/` = `VideoAdapter` interface (types.ts), `LiveKitAdapter`, `video` singleton + `startVideo/stopVideo`. `Face` in `steps/parts.tsx` shows a `<video>` when the participant has a camera: I am my local tile; the Nth other person in the room takes over the Nth simulated colleague (real+simulated mix for demos). Token endpoint is a Vite middleware (`vite.config.ts`, dev + preview), reads `app/.env` (`LIVEKIT_URL/API_KEY/API_SECRET`, see `.env.example`); only rooms `main` and `duo-N` allowed; unauthenticated, so demo only: the Odoo side must issue tokens after checking the participant. Start screen has "Use my camera and microphone". NOT yet: duo breakout rooms (needs duo screens migrated), host/guest roles, facilitator as real video, SessionApi (shared step state between real people: today each browser runs its own session).
- Live test (done, two real people): `engine/sync.ts` sends host state (`G.SH`) and each person's participant state (`G.MY`) over the video room's data channel (topic `kickoff`, via `VideoAdapter.sendData/onData`); guest follows the host, `G.skew` aligns timers. Start screen: "I lead"/"I join" + optional session code (room `main-<code>`; token endpoint allows `main|duo-N` with optional `-code`). Offline/test: `?video=mock` uses `MockAdapter` (BroadcastChannel across tabs); `node scripts/live.mjs` runs a two-tab host/guest test (needs `vite preview` on 4173). DECISION NEEDED: `G.MY.ident` (identity picks) is sent to the partner's browser (needed for chapter 4 "common cards"); relayed by LiveKit, not stored. Host-browser authority risk unchanged. Not done: duo breakout rooms (duo screens still legacy), real facilitator tile for solo mode.
- Vercel (branch `vercel-services`, unconfirmed): `vercel.json` defines services `web` (root `app`, Vite) and `api` (root `api`, Hono, entrypoint `index.mjs`, public at `/api/*`; route `/api/token`). The browser calls `/api/token` over the public path, so no service bindings are needed. `spike/livekit` is NOT deployed (test tool only). Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` in Vercel project env. `app/vite.config.ts` still serves `/api/token` for `npm run dev`; the validation logic is duplicated in `api/index.mjs` (keep in sync). Not run on Vercel yet (`vercel dev` untested).
- Video strip (branch `video-strip`): `shell/VideoStrip.tsx` shows live tiles of everyone in the room above legacy screens (hidden on React screens, which draw live faces themselves). `LiveKitAdapter` now attaches remote audio elements and calls `startAudio()` (before this, nobody could hear anyone). Verified with the mock adapter (2 tiles on a legacy step); real camera/audio only testable by you on two devices.
- Duo rooms (branch `duo-rooms`): main LiveKit room stays connected for control + data; at `duo3`/`ifduo` steps (only when a real PEER exists) each person also joins a media-only breakout `duo-1[-code]` via `VideoAdapter.setBreakout(room|null)` (camera/mic move there, main-room audio is muted), and returns when the step ends. `engine/rooms.ts` (`breakoutWanted`, `followRoom`, triggered from the store). Control must NOT travel through the breakout room: the first attempt (switching rooms) stranded the guest because the host's "go to duo" message left with the host. (Superseded by multi-guest below.) Tested with the mock adapter (both tabs move to `duo-1` and back, 0 errors); real LiveKit only testable on two devices. `scripts/live.mjs` walks chapter 3 and prints rooms per step.
- Row screens (branch `react-rows`): row, torow, greet, lineup are React (`MIGRATED`), with live `<video>` in `Face`, the row animation in `Circle row` (module `ROWDONE` skips replay) and drag/move/opt-out as handlers. Video tiles are always muted (adapter plays audio). Legacy code for them deleted. Next: duo3, ifduo, thumbs, then choose3/round, poll, swipe/sort, common, gallery/missing, reflect, post, end.
- Duo screens (branch `react-duo`): thumbs, duo3, ifduo are React; `parts.tsx` gained `Timeline`, `Countdown`, `MiniBtn`, `PartnerConds`; `answerTo`/`incomingReq` moved to `engine/logic.ts`. `scripts/live.mjs` takes `CH=<chapter> N=<steps>`; duo steps (3.3, 5.4) show 4 playing videos in `duo-1` on both tabs and return to main. Next: choose3/round, poll, swipe/sort, common, gallery/missing, reflect, post, end, survey, brief; then delete `video/bridge.ts` and legacy.
- React port COMPLETE (branch `react-console`): participant screens in `src/steps`, facilitator console in `src/shell/Console.tsx` (helpers in `engine/console.ts`, one-pager in `lib/onepager.ts`), session clock + store wake-up in `engine/clock.ts` (replaces the old `legacy/prototype.ts`, deleted; it also sets `hooks.publish`). (Those engine files are now typed, see Types below.) Test camera without hardware: `?video=mockcam`; `scripts/live.mjs` (`CH`, `N` env) prints face/strip/playing video counts per step; `scripts/smoke.mjs` sets inputs through the native value setter (React controlled inputs ignore plain `.value=`). Use `npx tsc -b` (stricter than `--noEmit`). Known: live.mjs can't pass the 4.1 ready gate, so walk chapter 4+ with smoke.mjs.
- Multi-guest (branch `multi-guest`): any number of guests can join a leader. `G.PEER/PEERD` became `G.PEERS[]` / `G.PEERD[id]`; the leader's id is `host`, each guest gets `g-xxxxx`; every message carries `id`, so peers are added on first message and dropped after 12 s of silence (data always flows in the main room; people in a duo room are not visible from it, so room membership can't be used). Fakes fill the room up to 8 (`refillFakes`). `engine/logic.ts`: `pairs(ch)` (identical in every browser: real people sorted by id and paired, chapter 5 rotates by one so they meet someone new, an odd person gets a simulated partner), `duoRoomNo(ch)` -> breakout `duo-<n>`, `firstAsker()`. Chapter 4 still pairs with a simulated colleague (identity cards of real people are not shown to each other). Tested with `scripts/live4.mjs` (1 leader + 3 guests, `?video=mock`, `CH`, `N` env): chapter 3 rooms duo-1/duo-2 with the right partners, chapter 5 rotated partners, all return to main, 0 errors. Do not run 4 tabs with `mockcam` (headless Chrome runs out of memory). Not real-device tested.
- Facilitator tile in solo mode (branch `fac-video`): start screen, solo + camera, checkbox "I present as the facilitator" (`G.FACME`): my video fills the `fac` tile (named "<me> · facilitator") and my participant tile stays a placeholder. Others who join still replace simulated colleagues. Verified with `?video=mockcam` (single tab).

- Glide (branch `glide-faces`): `Face` in `steps/parts.tsx` records its on-screen box on unmount (module `POS`) and, when the same person mounts on the next screen within 600 ms, animates from the old box (Web Animations API, 500 ms; skipped for prefers-reduced-motion). Works for live `<video>` and placeholders. Checked by counting running face animations after each step in the smoke walk (8-9 on circle screens, 0 errors). `smoke.mjs` takes `SHOTDELAY` ms for early screenshots. Next: type the remaining `@ts-nocheck` engine files.

- Types complete (branch `engine-types`): no `@ts-nocheck` left in `src/`. `state.ts`, `logic.ts`, `console.ts`, `clock.ts`, `actions.ts`, `lib/onepager.ts` are type-checked under `npx tsc -b` (strict, noUnusedLocals). `ownerLogic` uses `s.round!`/`s.com!` inside `setSH` callbacks (the sub-state is guaranteed by the step kind). Smoke walk 43 steps 0 errors; two-tab live test 0 errors. Next: Odoo addon / `SessionApi`, or the open client decision on `G.MY.ident` sharing.
