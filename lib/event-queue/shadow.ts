// EVENT-001 event.queue — Increment 0 shadow-producer seam (dormant, flag-OFF).
//
// Called from agent-manager's schedule-registration call sites, all behind
// EVENT_QUEUE_ENABLED. While the flag is false (today, always) this whole
// module is unreachable — agent-manager only calls shadowEnqueueScheduledFire
// inside `if (EVENT_QUEUE_ENABLED)` — so live behavior stays byte-identical to
// today's native-alarm-only dispatch.
//
// This is NOT a comparator against a live TS-side baseline the way
// lib/memory/shadow.ts's shadowMemoryRecall is: there is no live "schedule
// fire" event in JS to diff against (the real fire is 100% native — see
// wiring.ts). Instead this producer, at SCHEDULE-REGISTRATION time (agent
// create/edit, still in TS), enqueues the buildScheduledFireEnqueue()-shaped
// record into a durable JSON-file-backed queue IN PARALLEL with the real
// native alarm being armed, purely to exercise enqueue/dedup/persistence
// mechanics against a real device filesystem. Nothing ever consumes this
// queue (no lease loop exists yet — that is Increment 1, native consumer,
// deferred per docs/superpowers/DEFERRED.md), so the record just sits there
// until the flag-ON cutover designs its consumer. The real native alarm
// dispatch path (AgentAlarmScheduler.kt, TerminalSessionService.kt) is never
// touched by this module. Strangler convention: additive, reversible,
// "実装されるが有効化はされない."

import { logInfo, logWarn } from '@/lib/debug-logger';
import { getHomePath } from '@/lib/home-path';
import { EventQueue } from './event-queue';
import { JsonFileQueueStorage } from './storage-json';
import { createExpoFsPort, systemClock } from './fs-expo';
import { Clock, IdGen, QueueStorageAdapter } from './types';
import { buildScheduledFireEnqueue, EVENT_QUEUE_ENABLED } from './wiring';

const LOG_MODULE = 'EventQueueShadow';

// NEW dir — the shadow queue must never touch any existing native alarm
// state (AlarmManager's own store) or any other on-disk agent state.
function shadowRootDir(): string {
  return `${getHomePath()}/.shelly/agents/event-queue-v1`;
}

// Wraps generateId() (Date.now/Math.random under the hood) in the queue's
// injected IdGen port — mirrors systemClock's wrap of Date.now in fs-expo.ts.
// The pure core (event-queue.ts) still never calls Math.random/Date.now
// directly; only this device-wiring edge does, exactly once per call.
function systemIdGen(): IdGen {
  return { next: () => `evq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` };
}

export interface ShadowDeps {
  adapter: QueueStorageAdapter;
  queue: EventQueue;
}

// Lazy singleton: the expo FsPort + queue are only constructed the first time
// a flag-ON shadow pass actually runs, so the dormant (flag-OFF) app pays zero
// cost and host tests never construct the expo port.
let sharedDeps: ShadowDeps | null = null;

function getShadowDeps(): ShadowDeps {
  if (!sharedDeps) {
    const adapter = new JsonFileQueueStorage(createExpoFsPort(), shadowRootDir());
    sharedDeps = {
      adapter,
      queue: new EventQueue({ adapter, clock: systemClock, idGen: systemIdGen() }),
    };
  }
  return sharedDeps;
}

// Reset the lazy singleton — test-only escape hatch (mirrors the fact that
// lib/memory/shadow.ts's module-level singleton is likewise never reset in
// production; exported here only so a host test could exercise re-construction
// if ever needed. Not called from any production path.)
export function __resetShadowDepsForTests(): void {
  sharedDeps = null;
}

let loadedOnce = false;

/**
 * Enqueue a shadow "scheduled fire" record for an agent's schedule, in
 * parallel with the real native alarm being armed. No-op while
 * EVENT_QUEUE_ENABLED is false. Never throws and never affects the real
 * schedule-registration flow — a shadow failure is logged and swallowed
 * (belt-and-braces: agent-manager ALSO wraps this call in `.catch(() => {})`
 * at the call site, matching MEMORY-001's exact pattern).
 */
export async function shadowEnqueueScheduledFire(
  agent: { id: string },
  schedule: { intervalMs: number; cron: string | null },
  deps: ShadowDeps = getShadowDeps()
): Promise<void> {
  // Master dormancy gate (wiring.ts). Everything below is dead code until the
  // separate, device-verified "enable" decision flips the flag.
  if (!EVENT_QUEUE_ENABLED) return;
  try {
    if (!loadedOnce) {
      // load() is idempotent and cheap on repeat (sweeps expired leases), but
      // there is never a consumer to lease from this queue, so this really
      // only needs to run once per process to rehydrate `records` from disk.
      await deps.queue.load();
      loadedOnce = true;
    }
    const input = buildScheduledFireEnqueue(agent.id, schedule.intervalMs, schedule.cron);
    const result = await deps.queue.enqueue(input);
    logInfo(
      LOG_MODULE,
      `shadow enqueue for agent ${agent.id}: id=${result.id} deduped=${result.deduped}`
    );
  } catch (error) {
    logWarn(
      LOG_MODULE,
      'shadow enqueue failed (live schedule registration unaffected)',
      error instanceof Error ? error.message : String(error)
    );
  }
}
