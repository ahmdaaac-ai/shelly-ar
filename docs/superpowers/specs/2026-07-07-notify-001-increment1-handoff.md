# NOTIFY-001 Increment 1 — handoff

**Branch**: `claude/work-handoff-2qb1xd` (mirrored to `cc/phase0-fs-exec`, kept in lockstep — every commit pushed to both). Working tree clean as of this handoff. Latest commit: `docs(deferred): NOTIFY-001 Increment 1 design decided, implementation deferred to next session` (`5a1b9bd0`).

## Where things stand

All 5 Phase 1 L1/L2 capability-catalog primitives (`docs/superpowers/specs/2026-07-01-l1-l2-capability-catalog.md`) are landed, dormant/flag-gated, reviewed, CI-green: EVENT-001, MEMORY-001, MODEL-001, signed-approval, boot-autostart. Boot-autostart's real bug (CI's `expo prebuild` silently wiping hand-edited `AndroidManifest.xml` components with no config plugin) is fixed and device-verified (static registration confirmed via `dumpsys package`'s Receiver Resolver Table).

Phase 2 work has started: `lib/capability-envelope.ts`'s `classifyEgress` (the CAP-001 §4.3 structural rule every capability-broker HTTP call passes through) had a gap closed — tainted input + a live secret against its own correctly-bound, allowlisted host previously auto-allowed; now requires approval (`tainted-secret-spend` signal). This landed dormant/inert (no caller sets `tainted=true` yet) ahead of NOTIFY-001 actually existing, per user request.

**NOTIFY-001 Increment 0** (notification-listener plumbing, fully dormant) is landed: `ShellyNotificationListener.kt` (NotificationListenerService subclass, SharedPreferences flag defaulting `false`, gates all content-reading behind it exactly like `BootCompletedReceiver`), registered via `plugins/with-terminal-service.js` (NOT a manifest hand-edit — see the prebuild-wipe lesson below), plus `hasNotificationListenerAccess`/`requestNotificationListenerAccess` L1-permission helpers in `TerminalEmulatorModule.kt`. Nothing downstream consumes captured content yet.

## What's next: NOTIFY-001 Increment 1

**Design already decided with the user** (do not re-litigate unless something concrete changes their mind):
- **Trigger model**: a notification from an allowlisted app fires an immediate, one-shot ephemeral agent run (same shape as an existing "Once" run) — NOT a persistent inbox/queue. The user explicitly rejected a stored-notifications directory ("フォルダが汚れる" — don't want another accumulating data directory). See memory `feedback_avoid_new_persistent_dirs` for this standing preference.
- **Taint granularity**: coarse — the WHOLE triggered run is `tainted=true`, not per-value tracking.
- **Scope**: an app allowlist gates which packages can trigger a run at all (not open to every app).
- **Explicitly out of scope for Increment 1**: RemoteInput reply, DM-pairing for unknown senders — both are separate future increments.

**Scope already found (verify it's still accurate before coding — file:line references may have drifted)**:
1. `Agent` type (`store/types.ts`, `schedule: string | null` as of the last check) has no notion of "fire on notification from package X" — needs a new trigger field/type.
2. Native: `ShellyNotificationListener.onNotificationPosted` needs new logic to look up which agent(s) are configured to trigger on the notifying package, then fire the SAME entry point `AgentAlarmScheduler` already uses for cron fires: `TerminalSessionService`'s `ACTION_RUN_AGENT` intent (see `TerminalSessionService.kt` around the `ACTION_RUN_AGENT` handler and `runAgentInBackground`).
3. A `tainted` bit needs to thread through that whole intent → run path, mirroring how the existing `unattended` boolean already flows through the identical path — this existing precedent is the thing to copy, not invent a new plumbing mechanism.

## Standing rules for this work (explicitly requested by the user)

- **Delegate all code-writing to a subagent**, selecting an appropriate model for the task's complexity. Do not write implementation code directly in the main thread.
- **Get a subagent review before every push**, especially for anything touching native Android code, permissions, or security-relevant logic (this has caught real bugs every single time it's been used tonight — a self-DoS bug in signed-approval, the actual root cause of the boot-autostart failure, and confirmed the taint-gate fix and NOTIFY-001 Increment 0 were correct).
- Before writing any Increment 1 code, re-verify the scope above is still accurate (an Explore or Plan subagent should re-read `store/types.ts`, `TerminalSessionService.kt`'s `ACTION_RUN_AGENT` handler, and `AgentAlarmScheduler.kt`'s `unattended` threading before implementation starts) — don't build on a memory of file:line locations from a prior session without checking.
- Any native manifest component (new receiver/service/permission) MUST go through a config plugin (`plugins/*.js`, `withAndroidManifest`) — never a direct hand-edit to `android/app/src/main/AndroidManifest.xml` alone. See `plugins/with-terminal-service.js` for the pattern (3 existing examples: `TerminalSessionService`, `AgentAlarmReceiver`, `BootCompletedReceiver`, `ShellyNotificationListener`).
- Every landed increment should get a DEFERRED.md history entry (see the existing entries from 2026-07-04 for the exact level of detail/style expected — this file is the project's single source of truth for "what's deferred/in-progress and why").
- Commit and push to BOTH `claude/work-handoff-2qb1xd` and `cc/phase0-fs-exec` for every change (they're kept in lockstep this whole effort).
