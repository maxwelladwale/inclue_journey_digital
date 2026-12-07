# Port plan

## Target structure
```
src/
  content/   steps.ts, scenario.json, conditions.json, identity.json, lineups.ts
  assets/    cards/*.webp, gift-card.pdf
  engine/    types.ts, reducer.ts (goStep + tick), selectors.ts, fakes.ts
  api/       SessionApi.ts, mockSessionApi.ts
  video/     VideoAdapter.ts, SimulatedAdapter.tsx
  steps/     one component per kind (Participant + Console views)
  ui/        Face, Circle, Faces, Mini, CardImg, TextCard, Timeline, Countdown
  shell/     TopBar, StepBar, JourneyNav, ConsoleLayout, ParticipantLayout
  styles/    global.css (prototype CSS verbatim)
scripts/extract.mjs   parses the prototype HTML into content + assets
```

## Phases
- **Phase 1 (4-6 days)**: scaffold, extraction, global CSS, shell + UI primitives; engine (reducer, selectors, seeded fakes); simple kinds first, then lineup, choose3/round, swipe/sort, duo rooms, gallery/missing, post/end. Acceptance: solo mode with real-time and 10x speed behaves like the prototype.
- **Phase 1b (1 day, parallel)**: video provider spike (see CLAUDE.md checklist).
- **Phase 2 (3-4 days)**: `Face` becomes a camera tile via `VideoAdapter`; facilitator-driven room switch for duo steps.
- **Phase 3**: Odoo addon `inclue_kickoff_digital` implementing `SessionApi`.

## Interfaces (to be drafted in src/api and src/video)
- `SessionApi`: createSession, join(code) -> token, getState, dispatch(action), subscribe, submitTallies.
- `VideoAdapter`: connect(token), participants, tile(id), moveToRoom(ids, room), returnToMain, broadcast(msg), onMessage.
